import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { distancia } from './rutas.service.js';

/**
 * MODELO CUANTITATIVO — Comparación de canales de venta para el productor.
 *
 * Variables de entrada
 *   Q   = cantidad a vender (kg)
 *   Pd  = precio de venta directa en AgroConecta (S/ por kg)
 *   Pa  = precio que paga el acopiador en chacra (S/ por kg)
 *   PL  = precio mayorista en Lima (MIDAGRI-SISAP) por escenario (S/ por kg)
 *   T   = tarifa de flete (S/ por tonelada·km)            [supuesto editable]
 *   m   = merma en el viaje a Lima (%)                    [supuesto editable]
 *   c   = comisión / descarga en mercado mayorista (%)    [supuesto editable]
 *   dH, dL = distancia por carretera zona→Huancayo / zona→Lima (km, OSRM)
 *
 * Ingreso neto por canal
 *   Acopiador:          IA = Q·Pa                                   (el acopiador recoge en chacra)
 *   AgroConecta:        ID = Q·Pd − (Q/1000)·T·dH                   (entrega en Huancayo)
 *   Llevar a Lima:      IL = Q·(1−m)·PL·(1−c) − (Q/1000)·T·dL
 *
 * Punto de equilibrio: precio directo mínimo para igualar la mejor alternativa
 *   Pd* = (max(IA, IL) + (Q/1000)·T·dH) / Q
 *
 * Escenarios de PL (datos reales del boletín): pesimista = min(hoy, prom. 7 días),
 * base = promedio de ambos, optimista = max(hoy, prom. 7 días).
 */
export const SUPUESTOS_POR_DEFECTO = Object.freeze({
  tarifaTonKm: 0.5, // S/ por t·km — validar con transportistas de la zona
  mermaPct: 5, // pérdida por manipuleo y transporte largo
  comisionPct: 8, // comisión del comerciante mayorista / estiba
  factorAcopiador: 0.45, // Pa por defecto = 45 % del precio mayorista de Lima si el usuario no lo indica
});

const redondear = (n) => Math.round(n * 100) / 100;

function validar({ productoId, zonaId, cantidadKg, precioDirecto }) {
  const errores = {};
  if (!Number.isInteger(Number(productoId))) errores.productoId = 'Producto inválido';
  if (!Number.isInteger(Number(zonaId))) errores.zonaId = 'Zona inválida';
  if (!(Number(cantidadKg) > 0) || Number(cantidadKg) > 100000) errores.cantidadKg = 'Cantidad entre 1 y 100000 kg';
  if (!(Number(precioDirecto) > 0)) errores.precioDirecto = 'Precio directo debe ser mayor a 0';
  if (Object.keys(errores).length) throw AppError.badRequest('Datos de simulación inválidos', errores);
}

/** Calcula los tres canales para un precio de Lima dado. Función pura: fácil de probar y explicar. */
export function calcularCanales({ Q, Pd, Pa, PL, T, m, c, dH, dL }) {
  const fleteH = (Q / 1000) * T * dH;
  const fleteL = (Q / 1000) * T * dL;
  const canales = [
    { canal: 'acopiador', nombre: 'Vender al acopiador en chacra', bruto: Q * Pa, costos: 0 },
    { canal: 'agroconecta', nombre: 'Venta directa AgroConecta (Huancayo)', bruto: Q * Pd, costos: fleteH },
    {
      canal: 'lima',
      nombre: 'Llevar al mercado mayorista de Lima',
      bruto: Q * (1 - m) * PL,
      costos: fleteL + Q * (1 - m) * PL * c,
    },
  ].map((x) => ({ ...x, neto: x.bruto - x.costos }));
  return canales.map((x) => ({
    ...x,
    bruto: redondear(x.bruto),
    costos: redondear(x.costos),
    neto: redondear(x.neto),
    netoPorKg: redondear(x.neto / Q),
  }));
}

export async function simular(input) {
  validar(input);
  const Q = Number(input.cantidadKg);
  const Pd = Number(input.precioDirecto);
  const T = Number(input.tarifaTonKm ?? SUPUESTOS_POR_DEFECTO.tarifaTonKm);
  const m = Number(input.mermaPct ?? SUPUESTOS_POR_DEFECTO.mermaPct) / 100;
  const c = Number(input.comisionPct ?? SUPUESTOS_POR_DEFECTO.comisionPct) / 100;
  if (![T, m, c].every((v) => v >= 0 && v < 100)) throw AppError.badRequest('Supuestos fuera de rango');

  const [zona] = await query('SELECT id, nombre, latitud, longitud FROM zonas WHERE id = ?', [input.zonaId]);
  const [precio] = await query(
    `SELECT p.nombre, pr.precio_kg, pr.precio_kg_7d, pr.fecha, pr.fuente
       FROM productos p
       JOIN precios_referencia pr ON pr.producto_id = p.id
      WHERE p.id = ? ORDER BY pr.fecha DESC LIMIT 1`,
    [input.productoId],
  );
  if (!zona) throw AppError.notFound('Zona no encontrada');
  if (!precio) throw AppError.unprocessable('El producto no tiene precio de referencia MIDAGRI');

  const hoy = Number(precio.precio_kg);
  const prom7 = Number(precio.precio_kg_7d ?? precio.precio_kg);
  const escenariosPL = {
    pesimista: Math.min(hoy, prom7),
    base: (hoy + prom7) / 2,
    optimista: Math.max(hoy, prom7),
  };
  const Pa = Number(input.precioAcopiador) > 0 ? Number(input.precioAcopiador) : redondear(escenariosPL.base * SUPUESTOS_POR_DEFECTO.factorAcopiador);

  const [rutaH, rutaL] = await Promise.all([distancia(zona, 'huancayo'), distancia(zona, 'lima')]);
  const dH = rutaH.km;
  const dL = rutaL.km;

  const escenarios = Object.entries(escenariosPL).map(([nombre, PL]) => {
    const canales = calcularCanales({ Q, Pd, Pa, PL, T, m, c, dH, dL });
    const mejor = canales.reduce((a, b) => (b.neto > a.neto ? b : a));
    const alternativa = Math.max(...canales.filter((x) => x.canal !== 'agroconecta').map((x) => x.neto));
    const equilibrio = (alternativa + (Q / 1000) * T * dH) / Q;
    return { escenario: nombre, precioLimaKg: redondear(PL), canales, mejorCanal: mejor.canal, precioEquilibrioDirecto: redondear(equilibrio) };
  });

  const base = escenarios.find((e) => e.escenario === 'base');
  const directo = base.canales.find((x) => x.canal === 'agroconecta');
  const acopiador = base.canales.find((x) => x.canal === 'acopiador');
  const ganaEnTodos = escenarios.every((e) => e.mejorCanal === 'agroconecta');

  return {
    entrada: { producto: precio.nombre, zona: zona.nombre, cantidadKg: Q, precioDirecto: Pd, precioAcopiador: Pa },
    supuestos: { tarifaTonKm: T, mermaPct: m * 100, comisionPct: c * 100, acopiadorEstimado: !(Number(input.precioAcopiador) > 0) },
    rutas: { huancayo: rutaH, lima: rutaL },
    referencia: { precioHoyKg: hoy, precio7dKg: prom7, fecha: precio.fecha, fuente: precio.fuente },
    escenarios,
    indicadores: {
      gananciaVsAcopiador: redondear(directo.neto - acopiador.neto),
      gananciaVsAcopiadorPct: acopiador.neto > 0 ? redondear(((directo.neto - acopiador.neto) / acopiador.neto) * 100) : null,
      margenSobreReferenciaPct: redondear(((Pd - escenariosPL.base) / escenariosPL.base) * 100),
    },
    decision: ganaEnTodos
      ? `Vender por AgroConecta a S/ ${Pd.toFixed(2)}/kg es la mejor opción en los 3 escenarios de precio.`
      : `Con S/ ${Pd.toFixed(2)}/kg la venta directa no siempre gana. Precio mínimo recomendado (escenario base): S/ ${base.precioEquilibrioDirecto.toFixed(2)}/kg.`,
  };
}
