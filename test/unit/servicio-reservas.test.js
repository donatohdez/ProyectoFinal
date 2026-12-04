import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearServicioReservas } from '../../src/modules/citas/service.js';

test('el servicio informa el conflicto sin llamar al guardado', () => {
  const ahora = Date.parse('2026-11-23T16:00:00Z') / 1000;
  let escrituras = 0;
  const reservar = crearServicioReservas({
    ahora: () => ahora,
    repositorio: {
      transaccion: (operar) => operar({
        buscarPorOperacion: () => undefined,
        buscarPaciente: () => ({ id: 1 }),
        buscarMedico: () => ({ id: 2 }),
        buscarEspacio: () => ({ id: 3, medico_id: 2, inicio_utc: ahora + 3600, fin_utc: ahora + 5400, ocupado: 1 }),
        listarHorarios: () => [{ dia_semana: 1, inicio_minuto: 540, fin_minuto: 720 }],
        guardar: () => { escrituras++; },
      }),
    },
  });

  const resultado = reservar({ pacienteId: 1, medicoId: 2, espacioId: 3, claveOperacion: 'conflicto-03' });
  assert.deepEqual(resultado, { tipo: 'ESPACIO_OCUPADO' });
  assert.equal(escrituras, 0);
});
