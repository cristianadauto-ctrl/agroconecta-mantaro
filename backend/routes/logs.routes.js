import { Router } from 'express';
import { query } from '../config/db.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

/**
 * GET /api/logs-integracion?limit=50
 * Consulta de auditoría de integraciones externas (solo rol admin).
 * Sirve como evidencia de "integración de servicios".
 */
router.get('/', authenticate, authorize('admin'), async (req, res) => {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 50, 1), 200);
  // LIMIT no admite placeholder con execute en todas las versiones; el valor ya está acotado a entero.
  const rows = await query(
    `SELECT id, servicio, metodo, endpoint, codigo_http, exito, duracion_ms, resumen_respuesta, mensaje_error, created_at
       FROM logs_integracion ORDER BY id DESC LIMIT ${limit}`,
  );
  res.json({ ok: true, data: rows });
});

export default router;
