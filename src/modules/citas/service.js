import { randomUUID } from 'node:crypto';

import { franjaAdmiteEspacio, horaLocal } from '../agenda/horario.js';

function estaEnConsulta(espacio, horarios) {
  const inicioLocal = horaLocal(espacio.inicio_utc);
  const duracion = (espacio.fin_utc - espacio.inicio_utc) / 60;
  return horarios.some((franja) => franjaAdmiteEspacio(franja, inicioLocal, duracion));
}

function esIdValido(id) {
  return Number.isSafeInteger(id) && id > 0;
}

/**
 * Solicita una reserva. La clave identifica una combinación de paciente, médico y espacio.
 * @callback ReservarCita
 * @param {object} datos
 * @param {number} datos.pacienteId Identificador positivo del paciente.
 * @param {number} datos.medicoId Identificador positivo del médico.
 * @param {number} datos.espacioId Identificador positivo del espacio.
 * @param {string} datos.claveOperacion Clave de 1 a 128 caracteres que no esté formada solo por espacios en blanco.
 * @returns {{tipo: string, citaId: (string|undefined)}} Resultado de dominio. citaId se incluye solo si se creó o recuperó la cita.
 * @throws {Error} Si falla la persistencia; el enrutador traduce ese fallo a HTTP 503.
 */
/**
 * Crea la operación síncrona de reserva y reintento.
 * @param {object} dependencias Puertos de persistencia y tiempo.
 * @param {object} dependencias.repositorio Repositorio con transaccion(operacion), que confirma antes de devolver su resultado.
 * @param {Function} [dependencias.ahora] Reloj que devuelve segundos Unix UTC.
 * @returns {ReservarCita} Operación de dominio que recibe los datos de la reserva.
 * @example
 * // Una reserva creada devuelve { tipo: 'CREADA', citaId }. Un reintento
 * // con los mismos datos devuelve { tipo: 'RECUPERADA', citaId }, incluso tras el inicio del espacio.
 */
export function crearServicioReservas({ repositorio, ahora = () => Math.floor(Date.now() / 1000) }) {
  return function reservar(datos) {
    const { pacienteId, medicoId, espacioId, claveOperacion } = datos ?? {};
    if (![pacienteId, medicoId, espacioId].every(esIdValido) ||
        typeof claveOperacion !== 'string' || claveOperacion.length > 128 || !claveOperacion.trim()) {
      return { tipo: 'DATOS_INVALIDOS' };
    }

    return repositorio.transaccion((base) => {
      const previa = base.buscarPorOperacion(claveOperacion);
      if (previa) {
        const mismoEspacio = previa.espacio_id === espacioId && base.buscarEspacio(espacioId)?.medico_id === medicoId;
        return previa.paciente_id === pacienteId && mismoEspacio
          ? { tipo: 'RECUPERADA', citaId: previa.id }
          : { tipo: 'CLAVE_REUTILIZADA' };
      }

      const paciente = base.buscarPaciente(pacienteId);
      const medico = base.buscarMedico(medicoId);
      const espacio = base.buscarEspacio(espacioId);
      if (!paciente || !medico || !espacio) return { tipo: 'RECURSO_INEXISTENTE' };

      const instante = ahora();
      if (espacio.medico_id !== medicoId || espacio.inicio_utc <= instante ||
          !estaEnConsulta(espacio, base.listarHorarios(medicoId))) {
        return { tipo: 'ESPACIO_NO_DISPONIBLE' };
      }
      if (espacio.ocupado) return { tipo: 'ESPACIO_OCUPADO' };

      const citaId = randomUUID();
      base.guardar({
        id: citaId,
        pacienteId,
        espacioId,
        claveOperacion,
        registradaUtc: instante,
        pacienteNombre: paciente.nombre_completo,
        pacienteNss: paciente.nss,
        medicoNombre: medico.nombre_completo,
        consultorio: medico.consultorio,
        inicioUtc: espacio.inicio_utc,
      });
      return { tipo: 'CREADA', citaId };
    });
  };
}
