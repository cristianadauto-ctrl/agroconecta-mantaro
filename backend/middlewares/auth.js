import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Firma un JWT con los datos mínimos del usuario. */
export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, rol: user.rol },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  );
}

/**
 * Exige un header `Authorization: Bearer <token>` válido.
 * Deja el usuario decodificado en `req.user` = { id, email, rol }.
 */
export function authenticate(req, _res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Falta el token de autenticación');
  }

  // jwt.verify lanza TokenExpiredError / JsonWebTokenError → errorHandler los traduce a 401
  const payload = jwt.verify(token, env.jwt.secret);
  req.user = { id: payload.sub, email: payload.email, rol: payload.rol };
  next();
}

/**
 * Restringe el acceso a uno o más roles. Usar siempre después de authenticate.
 * @example router.get('/admin', authenticate, authorize('admin'), handler)
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) throw AppError.unauthorized();
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.rol)) {
      throw AppError.forbidden();
    }
    next();
  };
}
