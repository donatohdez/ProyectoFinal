export const zonaHorariaAgenda = 'America/Hermosillo';

const diasSemana = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const relojLocal = new Intl.DateTimeFormat('en-US', {
  timeZone: zonaHorariaAgenda,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function horaLocal(instanteUtc) {
  const partes = Object.fromEntries(
    relojLocal.formatToParts(instanteUtc * 1000).map(({ type, value }) => [type, value]),
  );
  return {
    dia: diasSemana.indexOf(partes.weekday) + 1,
    minuto: Number(partes.hour) * 60 + Number(partes.minute),
  };
}

export function franjaAdmiteEspacio(franja, { dia, minuto }, duracion) {
  return franja.dia_semana === dia && minuto >= franja.inicio_minuto &&
    minuto + duracion <= franja.fin_minuto && (minuto - franja.inicio_minuto) % duracion === 0;
}
