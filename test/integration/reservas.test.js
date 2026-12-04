import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../../src/app.js';
import { abrirBase } from '../../src/db/connection.js';
import { migrar } from '../../src/db/migrate.js';
import { cargarDemo } from '../../src/db/seed-demo.js';
import { crearRepositorioReservas } from '../../src/modules/citas/repository-reservas.js';

const ahora = Date.parse('2026-11-23T16:00:00Z') / 1000;

function prepararBase(context, archivo = ':memory:') {
  const db = abrirBase(archivo);
  context.after(() => db.close());
  migrar(db);
  cargarDemo(db, ahora);
  return db;
}

async function iniciarApp(context, opciones) {
  const servidor = createApp(opciones).listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  context.after(() => new Promise((resolve) => servidor.close(resolve)));
  return `http://127.0.0.1:${servidor.address().port}`;
}

async function preparar(context, reloj = () => ahora) {
  const db = prepararBase(context);
  const baseUrl = await iniciarApp(context, { usarBase: (operar) => operar(db), ahora: reloj });
  return { db, baseUrl };
}

function elegirEspacio(db, medicoId, segundosDesdeAhora = 3600) {
  return db.prepare('SELECT id FROM espacios_agenda WHERE medico_id = ? AND inicio_utc = ?')
    .get(medicoId, ahora + segundosDesdeAhora).id;
}

function reservar(baseUrl, datos) {
  return fetch(`${baseUrl}/citas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pacienteId: 1, medicoId: 1, claveOperacion: 'reserva-01', ...datos }),
  });
}

function totalCitas(db) {
  return db.prepare('SELECT count(*) AS total FROM citas').get().total;
}

test('T07 dos solicitudes para el mismo espacio devuelven 201 y 409 y guardan una cita', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const espacioId = elegirEspacio(db, 1);
  const respuestas = await Promise.all([
    reservar(baseUrl, { espacioId }),
    reservar(baseUrl, { espacioId, claveOperacion: 'reserva-02' }),
  ]);
  assert.deepEqual(respuestas.map(({ status }) => status).sort(), [201, 409]);
  const conflicto = respuestas.find(({ status }) => status === 409);
  assert.equal((await conflicto.json()).codigo, 'ESPACIO_OCUPADO');
  assert.equal(totalCitas(db), 1);
});

test('RCM-25 un médico puede reservar dos espacios consecutivos', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const primero = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1, 1800) });
  const segundo = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1), claveOperacion: 'reserva-02' });
  assert.deepEqual([primero.status, segundo.status], [201, 201]);
  assert.equal(totalCitas(db), 2);
});

test('T09 dos médicos pueden reservar espacios que comienzan a la misma hora', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const primero = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1) });
  const segundo = await reservar(baseUrl, { medicoId: 2, espacioId: elegirEspacio(db, 2), claveOperacion: 'reserva-02' });
  assert.deepEqual([primero.status, segundo.status], [201, 201]);
  assert.equal(totalCitas(db), 2);
});

test('T08 un reintento idéntico recupera la URL original incluso después del inicio del espacio', async (context) => {
  let reloj = ahora;
  const { db, baseUrl } = await preparar(context, () => reloj);
  const datos = { espacioId: elegirEspacio(db, 1) };
  const original = await reservar(baseUrl, datos);
  reloj += 7200;
  const repetida = await reservar(baseUrl, datos);
  assert.deepEqual([original.status, repetida.status], [201, 200]);
  const primeraCita = await original.json();
  const segundaCita = await repetida.json();
  assert.match(primeraCita.confirmacionUrl, /^\/citas\/[^/]+$/);
  assert.equal(segundaCita.confirmacionUrl, primeraCita.confirmacionUrl);
  assert.equal(totalCitas(db), 1);
});

test('T13 reutilizar la clave con otro espacio devuelve conflicto y conserva la primera cita', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const espacioId = elegirEspacio(db, 1);
  const original = await reservar(baseUrl, { espacioId });
  const conflicto = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1, 1800) });
  assert.deepEqual([original.status, conflicto.status], [201, 409]);
  assert.equal((await conflicto.json()).codigo, 'CLAVE_REUTILIZADA');
  assert.equal(db.prepare('SELECT espacio_id FROM citas').get().espacio_id, espacioId);
  assert.equal(totalCitas(db), 1);
});

test('T06 se rechaza un espacio de otro médico', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const respuesta = await reservar(baseUrl, { espacioId: elegirEspacio(db, 2) });
  assert.equal(respuesta.status, 409);
  assert.equal((await respuesta.json()).codigo, 'ESPACIO_NO_DISPONIBLE');
  assert.equal(totalCitas(db), 0);
});

test('T06 se rechaza un espacio que ya empezó o cuya franja dejó de existir', async (context) => {
  const { db, baseUrl } = await preparar(context, () => ahora + 1800);
  const vencida = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1, 1800) });
  db.exec('DELETE FROM horarios_consulta WHERE medico_id = 1 AND dia_semana = 1');
  const fueraDeFranja = await reservar(baseUrl, { espacioId: elegirEspacio(db, 1) });
  assert.deepEqual([vencida.status, fueraDeFranja.status], [409, 409]);
  assert.equal((await vencida.json()).codigo, 'ESPACIO_NO_DISPONIBLE');
  assert.equal((await fueraDeFranja.json()).codigo, 'ESPACIO_NO_DISPONIBLE');
  assert.equal(totalCitas(db), 0);
});

test('POST /citas diferencia datos inválidos de un paciente inexistente', async (context) => {
  const { db, baseUrl } = await preparar(context);
  const espacioId = elegirEspacio(db, 1);
  const invalida = await reservar(baseUrl, { espacioId, pacienteId: '1' });
  const inexistente = await reservar(baseUrl, { espacioId, pacienteId: 999 });
  assert.deepEqual([invalida.status, inexistente.status], [400, 404]);
  assert.equal(totalCitas(db), 0);
});

test('T10 la confirmación usa los datos guardados tras reabrir el archivo SQLite', async (context) => {
  const directorio = mkdtempSync(join(tmpdir(), 'rcm-confirmacion-'));
  context.after(() => rmSync(directorio, { recursive: true, force: true }));
  const archivo = join(directorio, 'recepcion.sqlite');
  const usarBase = (operar) => {
    const db = abrirBase(archivo);
    try {
      return operar(db);
    } finally {
      db.close();
    }
  };
  const espacioId = usarBase((db) => {
    migrar(db);
    cargarDemo(db, ahora);
    return elegirEspacio(db, 1);
  });
  const baseUrl = await iniciarApp(context, { usarBase, ahora: () => ahora });
  const reserva = await reservar(baseUrl, { espacioId });
  assert.equal(reserva.status, 201);
  const { confirmacionUrl } = await reserva.json();
  assert.equal(reserva.headers.get('location'), confirmacionUrl);

  usarBase((db) => {
    db.exec("UPDATE pacientes SET nombre_completo = 'Nombre actualizado' WHERE id = 1");
    db.exec("UPDATE medicos SET consultorio = 'Z-99' WHERE id = 1");
  });
  const nuevaBaseUrl = await iniciarApp(context, { usarBase });
  const confirmada = await fetch(nuevaBaseUrl + confirmacionUrl);
  assert.equal(confirmada.status, 200);
  assert.match(confirmada.headers.get('content-type'), /text\/html/);
  assert.equal(confirmada.headers.get('cache-control'), 'no-store');
  const html = await confirmada.text();
  const panel = html.match(/<aside[^>]*id="panel-derecho"[^>]*>[\s\S]*?<\/aside>/)?.[0] ?? '';
  for (const texto of ['Cita confirmada', 'Paciente de prueba Uno', '00000000001', 'Dra. Demo Luna', 'A-01', '23/11/2026', '10:00']) {
    assert.ok(panel.includes(texto), `La confirmación debe mostrar ${texto}`);
  }
  assert.doesNotMatch(panel, /Nombre actualizado|Z-99/);
});

test('T11 un fallo antes del commit revierte la cita; el reintento sí permite confirmarla', async (context) => {
  const db = prepararBase(context);
  const repoSQLite = crearRepositorioReservas((operar) => operar(db));
  let idFallido;
  const repositorio = {
    ...repoSQLite,
    transaccion(operar) {
      return repoSQLite.transaccion((datos) => operar({
        ...datos,
        guardar(cita) {
          datos.guardar(cita);
          if (!idFallido) {
            idFallido = cita.id;
            throw new Error('Fallo simulado antes de confirmar SQLite');
          }
        },
      }));
    },
  };
  const baseUrl = await iniciarApp(context, { repositorio, ahora: () => ahora });
  const datos = { espacioId: elegirEspacio(db, 1) };
  const fallo = await reservar(baseUrl, datos);
  assert.equal(fallo.status, 503);
  assert.equal(fallo.headers.get('location'), null);
  const error = await fallo.json();
  assert.equal(error.codigo, 'FALLO_DE_GUARDADO');
  assert.match(error.mensaje, /Intenta de nuevo/);
  assert.equal(error.confirmacionUrl, undefined);
  assert.equal(totalCitas(db), 0);
  const fallida = await fetch(`${baseUrl}/citas/${idFallido}`);
  assert.equal(fallida.status, 404);

  const reintento = await reservar(baseUrl, datos);
  assert.equal(reintento.status, 201);
  assert.equal(totalCitas(db), 1);
  const confirmada = await fetch(baseUrl + (await reintento.json()).confirmacionUrl);
  assert.equal(confirmada.status, 200);
  assert.match(await confirmada.text(), /Cita confirmada/);
});

test('una URL de confirmación sin cita registrada muestra un 404 que permite volver a recepción', async (context) => {
  const { baseUrl } = await preparar(context);
  const resultado = await fetch(`${baseUrl}/citas/00000000-0000-4000-8000-000000000000`);
  assert.equal(resultado.status, 404);
  const html = await resultado.text();
  assert.match(html, /No encontramos esa cita/);
  assert.match(html, /href="\/">Volver a recepción/);
  assert.doesNotMatch(html, /Cita confirmada/);
});
