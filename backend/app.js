import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middlewares/errorHandler.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import logsRoutes from './routes/logs.routes.js';
import agroRoutes from './routes/agro.routes.js';

/** Construye la aplicación Express. No abre puertos (ver server.js). */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));

  // ---- Rutas ----
  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/logs-integracion', logsRoutes);
  app.use('/api', agroRoutes); // dominio AgroConecta Mantaro

  // ---- Errores (siempre al final) ----
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
