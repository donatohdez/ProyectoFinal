import express from 'express';
import { fileURLToPath } from 'node:url';
import { usarBaseLocal } from './db/connection.js';
import { registrarDocumentacion } from './docs/routes.js';
import { buscarPacientePorNss } from './modules/pacientes/repository.js';
import { crearBusquedaPaciente } from './modules/pacientes/service.js';
import { crearRutasPacientes } from './modules/pacientes/routes.js';
import { listarMedicos } from './modules/medicos/repository.js';
import { crearRutasMedicos } from './modules/medicos/routes.js';
import { crearRepositorioReservas } from './modules/citas/repository-reservas.js';
import { crearServicioReservas } from './modules/citas/service.js';
import { crearRutasCitas } from './modules/citas/routes.js';

export function createApp({ usarBase = usarBaseLocal, ahora, repositorio = crearRepositorioReservas(usarBase) } = {}) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', fileURLToPath(new URL('./views/', import.meta.url)));
  app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url))));
  app.locals.confirmacion = null;
  app.locals.errorConfirmacion = null;
  app.get('/', (_request, response) => response.render('recepcion'));
  const reservar = crearServicioReservas({ repositorio, ahora });
  app.use('/citas', crearRutasCitas({ reservar, consultarCita: repositorio.buscarPorId }));
  const buscarPaciente = crearBusquedaPaciente((nss) => usarBase((db) => buscarPacientePorNss(db, nss)));
  app.use('/pacientes', crearRutasPacientes(buscarPaciente));
  app.use('/medicos', crearRutasMedicos(() => usarBase(listarMedicos)));
  registrarDocumentacion(app);
  return app;
}
