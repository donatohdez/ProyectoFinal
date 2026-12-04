import express from 'express';
import { buscarMedico, listarHorarios, listarMedicos } from './repository.js';
import { listarEspaciosLibres } from '../agenda/repository.js';
import { franjaAdmiteEspacio, horaLocal } from '../agenda/horario.js';

function diaEnHermosillo(fecha) {
  if (typeof fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const medianocheUtc = new Date(`${fecha}T00:00:00Z`);
  if (!Number.isFinite(medianocheUtc.getTime()) || medianocheUtc.toISOString().slice(0, 10) !== fecha) return null;
  // La agenda local usa UTC−07:00 durante todo el año.
  const desde = medianocheUtc.getTime() / 1000 + 7 * 3600;
  return { desde, hasta: desde + 24 * 3600 };
}

export function crearRutasMedicos({ usarBase, ahora = () => Math.floor(Date.now() / 1000) }) {
  const rutas = express.Router();

  function consultar(operar) {
    return (request, response) => {
      response.set('Cache-Control', 'no-store');
      try {
        return usarBase((db) => operar(request, response, db));
      } catch {
        return response.status(503).json({
          codigo: 'FALLO_DE_CONSULTA', mensaje: 'No se pudo consultar la información médica. Intenta de nuevo.',
        });
      }
    };
  }

  rutas.param('id', (request, response, siguiente, id) => {
    const numero = Number(id);
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(numero)) {
      return response.status(400).json({ codigo: 'MEDICO_INVALIDO', mensaje: 'Selecciona un médico válido.' });
    }
    request.medicoId = numero;
    return siguiente();
  });

  function medicoOError(db, id, response) {
    const medico = buscarMedico(db, id);
    if (!medico) response.status(404).json({ codigo: 'MEDICO_INEXISTENTE', mensaje: 'No se encontró ese médico.' });
    return medico;
  }

  rutas.get('/', consultar((_request, response, db) =>
    response.json(listarMedicos(db).map(({ id, nombre_completo }) => ({ id, nombre: nombre_completo })))));

  rutas.get('/:id', consultar((request, response, db) => {
    const medico = medicoOError(db, request.medicoId, response);
    if (!medico) return;
    const horarios = listarHorarios(db, medico.id).map(({ dia_semana, inicio_minuto, fin_minuto }) => ({
      dia: dia_semana, inicioMinuto: inicio_minuto, finMinuto: fin_minuto,
    }));
    response.json({
      id: medico.id, nombre: medico.nombre_completo, especialidad: medico.especialidad,
      consultorio: medico.consultorio, horarios,
    });
  }));

  rutas.get('/:id/espacios', consultar((request, response, db) => {
    const intervalo = diaEnHermosillo(request.query.fecha);
    if (!intervalo) {
      return response.status(400).json({ codigo: 'FECHA_INVALIDA', mensaje: 'Elige una fecha válida.' });
    }
    const medico = medicoOError(db, request.medicoId, response);
    if (!medico) return;
    const franjas = listarHorarios(db, medico.id);
    const espacios = listarEspaciosLibres(db, { medicoId: medico.id, ...intervalo, ahora: ahora() });
    response.json(espacios
      .filter(({ inicio_utc, fin_utc }) => franjas.some((franja) =>
        franjaAdmiteEspacio(franja, horaLocal(inicio_utc), (fin_utc - inicio_utc) / 60)))
      .map(({ id, inicio_utc, fin_utc }) => ({
        id, inicio: new Date(inicio_utc * 1000).toISOString(), fin: new Date(fin_utc * 1000).toISOString(),
      })));
  }));

  return rutas;
}
