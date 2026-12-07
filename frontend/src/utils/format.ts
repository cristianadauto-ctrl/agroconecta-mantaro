const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const kg = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 1 });

export const formatSoles = (value: string | number | null | undefined) => soles.format(Number(value ?? 0));
export const formatKg = (value: string | number) => `${kg.format(Number(value))} kg`;

/** Fechas DATE de MySQL llegan como ISO en UTC: se muestran sin desfase de zona horaria. */
export function formatFecha(value: string, withTime = false) {
  const date = new Date(value);
  return withTime
    ? date.toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
    : date.toLocaleDateString('es-PE', { dateStyle: 'medium', timeZone: 'UTC' });
}

export const hoyISO = () => new Date().toLocaleDateString('en-CA'); // AAAA-MM-DD en hora local

/** Diferencia porcentual del precio del productor vs. referencia mayorista MIDAGRI. */
export function compararConReferencia(precio: string | number, referencia: string | number | null) {
  if (referencia === null || referencia === undefined || Number(referencia) === 0) return null;
  return ((Number(precio) - Number(referencia)) / Number(referencia)) * 100;
}
