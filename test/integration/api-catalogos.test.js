import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../../src/app.js';
import { abrirBase } from '../../src/db/connection.js';
import { migrar } from '../../src/db/migrate.js';
import { cargarDemo } from '../../src/db/seed-demo.js';

async function iniciar(context, opciones = {}) {
  const ahora = Date.parse('2026-11-23T16:00:00Z') / 1000;
  const db = abrirBase(':memory:');
  migrar(db);
  cargarDemo(db, ahora);
  const server = createApp({ usarBase: (operar) => operar(db), ahora: () => ahora, ...opciones }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

function buscar(base, nss) {
  return fetch(`${base}/pacientes/buscar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nss }),
  });
}

test('T02 la API devuelve el paciente y conserva el NSS de 11 dígitos como texto', async (context) => {
  const base = await iniciar(context);
  const respuesta = await buscar(base, '00000000001');
  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await respuesta.json(), { id: 1, nombre: 'Paciente de prueba Uno', nss: '00000000001' });
});

test('T02 un NSS vacío y un NSS inválido reciben errores distintos', async (context) => {
  const base = await iniciar(context);
  for (const [nss, codigo] of [['', 'NSS_REQUERIDO'], ['123a', 'NSS_INVALIDO'], [12345678901, 'NSS_INVALIDO']]) {
    const respuesta = await buscar(base, nss);
    assert.equal(respuesta.status, 400);
    assert.equal((await respuesta.json()).codigo, codigo);
  }
});

test('T03 un NSS con formato válido sin coincidencia devuelve 404', async (context) => {
  const base = await iniciar(context);
  const respuesta = await buscar(base, '99999999999');
  assert.equal(respuesta.status, 404);
  assert.match(respuesta.headers.get('content-type'), /application\/json/);
  assert.equal((await respuesta.json()).codigo, 'PACIENTE_INEXISTENTE');
});

test('GET /medicos devuelve solamente el identificador y nombre para la selección', async (context) => {
  const base = await iniciar(context);
  const respuesta = await fetch(`${base}/medicos`);
  assert.equal(respuesta.status, 200);
  assert.deepEqual(await respuesta.json(), [
    { id: 2, nombre: 'Dr. Demo Río' },
    { id: 1, nombre: 'Dra. Demo Luna' },
  ]);
});

test('si SQLite falla, los catálogos devuelven 503 con mensajes de reintento', async (context) => {
  const base = await iniciar(context, { usarBase: () => { throw new Error('Fallo simulado de consulta'); } });
  for (const respuesta of [await buscar(base, '00000000001'), await fetch(`${base}/medicos`)]) {
    assert.equal(respuesta.status, 503);
    const error = await respuesta.json();
    assert.equal(error.codigo, 'FALLO_DE_CONSULTA');
    assert.match(error.mensaje, /Intenta de nuevo/);
  }
});

test('una falla al leer la confirmación devuelve HTML 503 sin anunciar éxito', async (context) => {
  const base = await iniciar(context, { repositorio: { buscarPorId: () => { throw new Error('Lectura fallida'); } } });
  const respuesta = await fetch(`${base}/citas/00000000-0000-4000-8000-000000000000`);
  const html = await respuesta.text();
  assert.equal(respuesta.status, 503);
  assert.match(html, /No pudimos consultar la cita/);
  assert.doesNotMatch(html, /Cita confirmada/);
});

test('OpenAPI y Swagger publican un contrato coherente con un ejercicio HTTP de reserva', async (context) => {
  const base = await iniciar(context);
  const respuestaOpenApi = await fetch(`${base}/openapi.json`);
  assert.equal(respuestaOpenApi.status, 200);
  const api = await respuestaOpenApi.json();
  const ui = await fetch(`${base}/docs/api/`);
  assert.equal(ui.status, 200);
  assert.match(await ui.text(), /swagger-ui-bundle\.js/);
  const inicioSwagger = await fetch(`${base}/docs/api/swagger-initializer.js`);
  assert.match(await inicioSwagger.text(), /url: '\/openapi\.json'/);

  const buscarApi = api.paths['/pacientes/buscar'].post;
  const paciente = await buscar(base, buscarApi.requestBody.content['application/json'].example.nss);
  assert.deepEqual(await paciente.json(), buscarApi.responses[paciente.status].content['application/json'].example);

  const crear = api.paths['/citas'].post;
  const datos = crear.requestBody.content['application/json'].example;
  const pedir = (body) => fetch(`${base}/citas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const creada = await pedir(datos);
  const recuperada = await pedir(datos);
  const conflicto = await pedir({ ...datos, claveOperacion: 'otra-operacion' });
  assert.deepEqual([creada.status, recuperada.status, conflicto.status], [201, 200, 409]);
  const { confirmacionUrl } = await creada.json();
  assert.deepEqual(await recuperada.json(), { confirmacionUrl });
  for (const respuesta of [creada, recuperada]) {
    assert.ok(crear.responses[respuesta.status].headers.Location);
    assert.equal(respuesta.headers.get('location'), confirmacionUrl);
  }
  const ejemploConflicto = crear.responses[409].content['application/json'].examples.ESPACIO_OCUPADO.value;
  assert.deepEqual(await conflicto.json(), ejemploConflicto);
  const confirmacion = await fetch(base + confirmacionUrl);
  assert.ok(api.paths['/citas/{id}'].get.responses[confirmacion.status].content['text/html']);
  assert.match(confirmacion.headers.get('content-type'), /text\/html/);
  assert.match(await confirmacion.text(), /Cita confirmada/);
});
