export function buscarPacientePorNss(db, nss) {
  return db.prepare('SELECT id, nss, nombre_completo FROM pacientes WHERE nss = ?').get(nss);
}

export function buscarPacientePorId(db, id) {
  return db.prepare('SELECT id, nss, nombre_completo FROM pacientes WHERE id = ?').get(id);
}
