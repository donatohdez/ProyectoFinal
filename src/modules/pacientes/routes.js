import express from 'express';

const erroresBusqueda = {
  NSS_REQUERIDO: [400, 'Escribe el NSS del paciente.'],
  NSS_INVALIDO: [400, 'El NSS debe tener 11 dígitos, sin espacios ni guiones.'],
  PACIENTE_INEXISTENTE: [404, 'No se encontró un paciente con ese NSS.'],
};

export function crearRutasPacientes(buscarPaciente) {
  const rutas = express.Router();
  rutas.post('/buscar', express.json(), (request, response) => {
    response.set('Cache-Control', 'no-store');
    let resultado;
    try {
      resultado = buscarPaciente(request.body?.nss);
    } catch {
      return response.status(503).json({ codigo: 'FALLO_DE_CONSULTA', mensaje: 'No se pudo buscar al paciente. Intenta de nuevo.' });
    }
    if (resultado.tipo === 'ENCONTRADO') return response.json(resultado.paciente);

    const [estado, mensaje] = erroresBusqueda[resultado.tipo];
    return response.status(estado).json({ codigo: resultado.tipo, mensaje });
  });
  return rutas;
}
