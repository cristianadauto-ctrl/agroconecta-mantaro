import { AppError } from '../utils/AppError.js';

/**
 * Valida que el body contenga los campos requeridos (no vacíos).
 * Validación mínima y sin dependencias; reemplazable por zod/joi si el proyecto crece.
 * @example router.post('/login', requireFields('email', 'password'), handler)
 */
export function requireFields(...fields) {
  return (req, _res, next) => {
    const body = req.body ?? {};
    const missing = fields.filter((field) => {
      const value = body[field];
      return value === undefined || value === null || String(value).trim() === '';
    });

    if (missing.length > 0) {
      throw AppError.badRequest('Faltan campos obligatorios', { missing });
    }
    next();
  };
}
