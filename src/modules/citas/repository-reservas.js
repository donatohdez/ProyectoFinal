import { usarBaseLocal } from '../../db/connection.js';
import { buscarEspacio } from '../agenda/repository.js';
import { buscarMedico, listarHorarios } from '../medicos/repository.js';
import { buscarPacientePorId } from '../pacientes/repository.js';
import { buscarCita, buscarCitaPorOperacion, insertarCita } from './repository.js';

/**
 * Adapta SQLite al servicio y devuelve su resultado solo después del COMMIT.
 * Una excepción en la operación revierte la transacción activa y se propaga.
 * @param {Function} [usarBase] Ejecuta una operación síncrona con la conexión SQLite.
 * @returns {object} Operaciones buscarPorId y transaccion para la reserva.
 */
export function crearRepositorioReservas(usarBase = usarBaseLocal) {
  return {
    buscarPorId: (id) => usarBase((db) => buscarCita(db, id)),
    transaccion(operacion) {
      return usarBase((db) => {
        db.exec('BEGIN IMMEDIATE');
        try {
          const resultado = operacion({
            buscarPorOperacion: (clave) => buscarCitaPorOperacion(db, clave),
            buscarPaciente: (id) => buscarPacientePorId(db, id),
            buscarMedico: (id) => buscarMedico(db, id),
            buscarEspacio: (id) => buscarEspacio(db, id),
            listarHorarios: (id) => listarHorarios(db, id),
            guardar: (cita) => insertarCita(db, cita),
          });
          db.exec('COMMIT');
          return resultado;
        } catch (error) {
          if (db.isTransaction) db.exec('ROLLBACK');
          throw error;
        }
      });
    },
  };
}
