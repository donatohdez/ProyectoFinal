import express from 'express';

export function crearRutasMedicos(listarMedicos) {
  const rutas = express.Router();
  rutas.get('/', (_request, response) => {
    try {
      return response.json(listarMedicos().map(({ id, nombre_completo }) => ({ id, nombre: nombre_completo })));
    } catch {
      return response.status(503).json({ codigo: 'FALLO_DE_CONSULTA', mensaje: 'No se pudo consultar el catálogo de médicos. Intenta de nuevo.' });
    }
  });
  return rutas;
}
