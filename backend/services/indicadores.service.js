import { query } from '../config/db.js';

/**
 * Indicadores agro-logísticos para la toma de decisiones (panel admin).
 * Todas las consultas parten de la vista vw_ventas o de tablas indexadas.
 */
const DIAS_VENTANA = 14;

export async function indicadores() {
  const [[kpi], [tiempos], serie, porZona, precioVsRef, cobertura] = await Promise.all([
    // Tasa de aceptación y rotación de inventario
    query(
      `SELECT
         (SELECT COUNT(*) FROM pedidos WHERE estado IN ('aceptado','despachado','entregado')) AS aceptados,
         (SELECT COUNT(*) FROM pedidos WHERE estado IN ('aceptado','despachado','entregado','rechazado')) AS respondidos,
         (SELECT COALESCE(SUM(cantidad_kg),0) FROM vw_ventas) AS kg_vendidos,
         (SELECT COALESCE(SUM(cantidad_kg),0) FROM lotes) AS kg_publicados,
         (SELECT COALESCE(SUM(subtotal),0) FROM vw_ventas) AS monto_total,
         (SELECT COUNT(DISTINCT pedido_id) FROM vw_ventas) AS pedidos_validos`,
    ),
    // Tiempo medio de respuesta del productor y de entrega (horas), desde los eventos de trazabilidad
    query(
      `SELECT
         ROUND(AVG(TIMESTAMPDIFF(MINUTE, pe.created_at, r.primera_respuesta)) / 60, 1) AS horas_respuesta,
         ROUND(AVG(TIMESTAMPDIFF(MINUTE, pe.created_at, e.entrega)) / 60, 1)          AS horas_entrega
         FROM pedidos pe
         LEFT JOIN (SELECT pedido_id, MIN(created_at) AS primera_respuesta
                      FROM eventos_trazabilidad WHERE tipo IN ('aceptado','rechazado') GROUP BY pedido_id) r
                ON r.pedido_id = pe.id
         LEFT JOIN (SELECT pedido_id, MIN(created_at) AS entrega
                      FROM eventos_trazabilidad WHERE tipo = 'entregado' GROUP BY pedido_id) e
                ON e.pedido_id = pe.id`,
    ),
    // Serie diaria (últimos 14 días)
    query(
      `SELECT DATE(fecha_pedido) AS dia, COUNT(DISTINCT pedido_id) AS pedidos,
              SUM(cantidad_kg) AS kg, SUM(subtotal) AS monto
         FROM vw_ventas
        WHERE fecha_pedido >= UTC_TIMESTAMP() - INTERVAL ${DIAS_VENTANA} DAY
        GROUP BY DATE(fecha_pedido) ORDER BY dia`,
    ),
    // Ventas por zona de origen
    query(
      `SELECT zona, provincia, SUM(cantidad_kg) AS kg, SUM(subtotal) AS monto
         FROM vw_ventas GROUP BY zona, provincia ORDER BY kg DESC`,
    ),
    // Precio pactado vs referencia mayorista MIDAGRI (ponderado por kg)
    query(
      `SELECT producto,
              ROUND(SUM(subtotal) / SUM(cantidad_kg), 2) AS precio_promedio_kg,
              MAX(ref_precio_kg) AS ref_precio_kg,
              ROUND((SUM(subtotal) / SUM(cantidad_kg) - MAX(ref_precio_kg)) / MAX(ref_precio_kg) * 100, 1) AS diferencia_pct,
              SUM(cantidad_kg) AS kg
         FROM vw_ventas GROUP BY producto ORDER BY kg DESC`,
    ),
    // Demanda diaria estimada y días de cobertura del inventario por producto
    query(
      `SELECT p.nombre AS producto,
              COALESCE(st.disponible, 0) AS disponible_kg,
              ROUND(COALESCE(v.kg, 0) / ${DIAS_VENTANA}, 1) AS demanda_diaria_kg,
              CASE WHEN COALESCE(v.kg, 0) = 0 THEN NULL
                   ELSE ROUND(COALESCE(st.disponible, 0) / (v.kg / ${DIAS_VENTANA}), 1) END AS dias_cobertura
         FROM productos p
         LEFT JOIN (SELECT producto_id, SUM(disponible_kg) AS disponible FROM lotes
                     WHERE estado = 'activo' GROUP BY producto_id) st ON st.producto_id = p.id
         LEFT JOIN (SELECT producto_id, SUM(cantidad_kg) AS kg FROM vw_ventas
                     WHERE fecha_pedido >= UTC_TIMESTAMP() - INTERVAL ${DIAS_VENTANA} DAY
                     GROUP BY producto_id) v ON v.producto_id = p.id
        WHERE st.disponible IS NOT NULL OR v.kg IS NOT NULL
        ORDER BY dias_cobertura IS NULL, dias_cobertura`,
    ),
  ]);

  const tasaAceptacion = kpi.respondidos > 0 ? (kpi.aceptados / kpi.respondidos) * 100 : null;
  const rotacion = Number(kpi.kg_publicados) > 0 ? (Number(kpi.kg_vendidos) / Number(kpi.kg_publicados)) * 100 : null;
  const ticketPromedio = kpi.pedidos_validos > 0 ? Number(kpi.monto_total) / kpi.pedidos_validos : null;

  return {
    ventanaDias: DIAS_VENTANA,
    kpi: {
      tasaAceptacionPct: tasaAceptacion === null ? null : +tasaAceptacion.toFixed(1),
      rotacionInventarioPct: rotacion === null ? null : +rotacion.toFixed(1),
      ticketPromedio: ticketPromedio === null ? null : +ticketPromedio.toFixed(2),
      horasRespuesta: tiempos.horas_respuesta === null ? null : Number(tiempos.horas_respuesta),
      horasEntrega: tiempos.horas_entrega === null ? null : Number(tiempos.horas_entrega),
      kgVendidos: Number(kpi.kg_vendidos),
      montoTotal: Number(kpi.monto_total),
    },
    serie,
    porZona,
    precioVsRef,
    cobertura,
  };
}

/** Reporte CSV de ventas (abre en Excel). Separador ';' y BOM para tildes en Excel en español. */
export async function reporteVentasCsv() {
  const rows = await query(
    `SELECT pedido_id, estado, fecha_pedido, producto, categoria, zona, provincia,
            cantidad_kg, precio_kg, subtotal, ref_precio_kg
       FROM vw_ventas ORDER BY fecha_pedido`,
  );
  const columnas = ['pedido_id', 'estado', 'fecha_pedido', 'producto', 'categoria', 'zona', 'provincia', 'cantidad_kg', 'precio_kg', 'subtotal', 'ref_precio_kg_midagri'];
  const escapar = (v) => {
    const s = v instanceof Date ? v.toISOString() : String(v ?? '');
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = rows.map((r) => [r.pedido_id, r.estado, r.fecha_pedido, r.producto, r.categoria, r.zona, r.provincia, r.cantidad_kg, r.precio_kg, r.subtotal, r.ref_precio_kg].map(escapar).join(';'));
  return `﻿${columnas.join(';')}\n${lineas.join('\n')}\n`;
}
