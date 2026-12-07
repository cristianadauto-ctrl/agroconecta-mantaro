import { Router } from 'express';
import { pingDatabase } from '../config/db.js';

const router = Router();

// GET /api/health — estado de la API y de la base de datos (no falla si la BD está caída)
router.get('/', async (_req, res) => {
  let database = 'ok';
  try {
    await pingDatabase();
  } catch (err) {
    database = `error: ${err.code ?? err.message}`;
  }

  res.json({
    ok: true,
    data: {
      status: 'up',
      database,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
