import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** 404 para rutas que no existen. Se monta después de todas las rutas. */
export function notFound(req, _res, next) {
  next(AppError.notFound(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

/** Traduce errores conocidos de librerías a AppError. */
function normalizeError(err) {
  if (err instanceof AppError) return err;

  // JSON mal formado en el body
  if (err.type === 'entity.parse.failed') {
    return AppError.badRequest('El cuerpo de la solicitud no es un JSON válido');
  }
  // jsonwebtoken
  if (err.name === 'TokenExpiredError') {
    return new AppError(401, 'La sesión expiró, inicia sesión nuevamente', { code: 'TOKEN_EXPIRED' });
  }
  if (err.name === 'JsonWebTokenError') {
    return new AppError(401, 'Token inválido', { code: 'TOKEN_INVALID' });
  }
  // mysql2
  if (err.code === 'ER_DUP_ENTRY') {
    return AppError.conflict('El registro ya existe');
  }
  if (['ER_DATA_TOO_LONG', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_CHECK_CONSTRAINT_VIOLATED', 'ER_TRUNCATED_WRONG_VALUE'].includes(err.code)) {
    return AppError.badRequest('Algún dato no tiene el formato o el tamaño permitido');
  }
  if (err.code === 'ER_LOCK_DEADLOCK') {
    return AppError.conflict('Otra operación usó los mismos datos. Inténtalo de nuevo');
  }
  if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code)) {
    return new AppError(503, 'Base de datos no disponible', { code: 'DB_UNAVAILABLE' });
  }

  return new AppError(500, 'Error interno del servidor', { code: 'INTERNAL_ERROR' });
}

/**
 * Manejador centralizado: único lugar que responde errores HTTP.
 * Formato: { ok: false, error: { code, message, details } }
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const appError = normalizeError(err);

  if (appError.statusCode >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  }

  const body = {
    ok: false,
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details ?? null,
    },
  };

  // En desarrollo se expone la causa original para depurar.
  if (!env.isProduction && appError !== err) {
    body.error.debug = { name: err.name, message: err.message, code: err.code };
  }

  res.status(appError.statusCode).json(body);
}
