import { query } from '../config/db.js';

/** Indicadores para el panel de administración. */
export async function resumen() {
  const [[totales], porEstado, porProducto, integraciones] = await Promise.all([
    // cada query devuelve un array de filas; totales tiene una sola fila
    query(
      `SELECT
         (SELECT COUNT(*) FROM usuarios WHERE rol = 'productor') AS productores,
         (SELECT COUNT(*) FROM usuarios WHERE rol = 'comprador') AS compradores,
         (SELECT COUNT(*) FROM lotes WHERE estado = 'activo')    AS lotes_activos,
         (SELECT COALESCE(SUM(disponible_kg), 0) FROM lotes WHERE estado = 'activo') AS kg_disponibles,
         (SELECT COUNT(*) FROM pedidos) AS pedidos,
         (SELECT COALESCE(SUM(total), 0) FROM pedidos WHERE estado IN ('aceptado','despachado','entregado')) AS monto_comprometido`,
    ),
    query('SELECT estado, COUNT(*) AS cantidad FROM pedidos GROUP BY estado ORDER BY cantidad DESC'),
    query(
      `SELECT p.nombre AS producto, SUM(d.cantidad_kg) AS kg, SUM(d.subtotal) AS monto
         FROM pedido_detalle d
         JOIN pedidos pe   ON pe.id = d.pedido_id AND pe.estado NOT IN ('rechazado','cancelado')
         JOIN lotes l      ON l.id = d.lote_id
         JOIN productos p  ON p.id = l.producto_id
        GROUP BY p.nombre ORDER BY kg DESC LIMIT 10`,
    ),
    query(
      `SELECT servicio, COUNT(*) AS llamadas, SUM(exito) AS exitosas, ROUND(AVG(duracion_ms)) AS ms_promedio
         FROM logs_integracion GROUP BY servicio`,
    ),
  ]);
  return { totales, porEstado, porProducto, integraciones };
}
