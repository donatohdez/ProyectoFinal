import express from 'express';
import { zonaHorariaAgenda } from '../agenda/horario.js';

const erroresReserva = {
  DATOS_INVALIDOS: [400, 'Revisa los datos de la reserva.'],
  RECURSO_INEXISTENTE: [404, 'No se encontró el paciente, el médico o el espacio.'],
  CLAVE_REUTILIZADA: [409, 'La clave ya corresponde a otra reserva.'],
  ESPACIO_NO_DISPONIBLE: [409, 'Elige un espacio disponible de este médico.'],
  ESPACIO_OCUPADO: [409, 'Ese espacio ya está ocupado. Elige otro horario.'],
};

const fechaLocal = new Intl.DateTimeFormat('es-MX', {
  timeZone: zonaHorariaAgenda, day: '2-digit', month: '2-digit', year: 'numeric',
});
const horaLocal = new Intl.DateTimeFormat('es-MX', {
  timeZone: zonaHorariaAgenda, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function crearRutasCitas({ reservar, consultarCita }) {
  const rutas = express.Router();
  rutas.post('/', express.json(), (request, response) => {
    try {
      const resultado = reservar(request.body);
      if (resultado.citaId) {
        const confirmacionUrl = `/citas/${resultado.citaId}`;
        return response.location(confirmacionUrl)
          .status(resultado.tipo === 'CREADA' ? 201 : 200).json({ confirmacionUrl });
      }
      const [estado, mensaje] = erroresReserva[resultado.tipo];
      return response.status(estado).json({ codigo: resultado.tipo, mensaje });
    } catch {
      return response.status(503).json({ codigo: 'FALLO_DE_GUARDADO', mensaje: 'No se pudo guardar la cita. Intenta de nuevo.' });
    }
  });
  rutas.get('/:id', (request, response) => {
    response.set('Cache-Control', 'no-store');
    let cita;
    try {
      cita = consultarCita(request.params.id);
    } catch {
      return response.status(503).render('recepcion', {
        errorConfirmacion: 'No pudimos consultar la cita. Intenta de nuevo.',
      });
    }
    if (!cita) {
      return response.status(404).render('recepcion', { errorConfirmacion: 'No encontramos esa cita.' });
    }

    const inicio = cita.inicio_utc * 1000;
    return response.render('recepcion', {
      confirmacion: {
        paciente: cita.paciente_nombre,
        nss: cita.paciente_nss,
        medico: cita.medico_nombre,
        consultorio: cita.consultorio,
        fecha: fechaLocal.format(inicio),
        hora: horaLocal.format(inicio),
      },
    });
  });
  return rutas;
}
