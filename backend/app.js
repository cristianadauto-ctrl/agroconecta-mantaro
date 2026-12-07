import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';
import { securityHeaders } from './middlewares/security.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import logsRoutes from './routes/logs.routes.js';
import agroRoutes from './routes/agro.routes.js';

const FRONTEND_DIST = fileURLToPath(new URL('../frontend/dist', import.meta.url));

/** Construye la aplicación Express. No abre puertos (ver server.js). */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback'); // req.ip correcto detrás de un proxy local (rate limit)
  app.use(securityHeaders);
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false }));

  // ---- API ----
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/logs-integracion', logsRoutes);
  app.use('/api', agroRoutes); // dominio AgroConecta Mantaro
  app.use('/api', notFound); // cualquier /api/* desconocido → 404 JSON

  // ---- Despliegue en un solo servidor: el backend sirve el frontend compilado ----
  if (env.serveFrontend && existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST, { maxAge: '1h', index: false }));
    // SPA: cualquier ruta que no sea /api devuelve index.html (React Router decide)
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile('index.html', { root: FRONTEND_DIST }));
  }

  // ---- Errores (siempre al final) ----
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
