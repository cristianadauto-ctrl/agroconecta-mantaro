import { query } from '../config/db.js';

export function listZonas() {
  return query('SELECT id, nombre, provincia, latitud, longitud, altitud_m FROM zonas ORDER BY provincia, nombre');
}

/** Productos con su precio de referencia MIDAGRI más reciente. */
export function listProductos() {
  return query(
    `SELECT p.id, p.nombre, p.categoria,
            pr.precio_kg AS ref_precio_kg, pr.precio_kg_7d AS ref_precio_kg_7d, pr.fecha AS ref_fecha
       FROM productos p
       LEFT JOIN precios_referencia pr
         ON pr.id = (SELECT id FROM precios_referencia WHERE producto_id = p.id ORDER BY fecha DESC LIMIT 1)
      ORDER BY p.categoria, p.nombre`,
  );
}

/** Tabla completa de precios de referencia con su fuente oficial. */
export function listPreciosReferencia() {
  return query(
    `SELECT pr.id, p.nombre AS producto, p.categoria, pr.producto_fuente, pr.mercado, pr.fecha,
            pr.unidad_medida, pr.equiv_kg, pr.precio_unidad, pr.precio_kg, pr.precio_kg_7d, pr.fuente
       FROM precios_referencia pr
       JOIN productos p ON p.id = pr.producto_id
      ORDER BY p.categoria, p.nombre`,
  );
}
