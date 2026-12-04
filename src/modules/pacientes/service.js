/**
 * Prepara la búsqueda de un paciente por NSS.
 * @param {Function} buscarPorNss Consulta que recibe el NSS textual y devuelve una fila de paciente o undefined.
 * @returns {Function} Búsqueda que devuelve un resultado tipado; los fallos de almacenamiento se propagan.
 */
export function crearBusquedaPaciente(buscarPorNss) {
  return function buscarPaciente(nss) {
    if (nss == null || nss === '') return { tipo: 'NSS_REQUERIDO' };
    if (typeof nss !== 'string' || !/^[0-9]{11}$/.test(nss)) return { tipo: 'NSS_INVALIDO' };
    const paciente = buscarPorNss(nss);
    if (!paciente) return { tipo: 'PACIENTE_INEXISTENTE' };
    return { tipo: 'ENCONTRADO', paciente: { id: paciente.id, nombre: paciente.nombre_completo, nss: paciente.nss } };
  };
}
