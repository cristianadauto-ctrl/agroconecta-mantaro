import { AppError } from '../utils/AppError.js';

/**
 * Cabeceras HTTP de seguridad (equivalente mínimo de helmet, sin dependencias).
 * - nosniff: el navegador no adivina tipos MIME.
 * - DENY: la app no puede incrustarse en iframes (clickjacking).
 * - Referrer-Policy: no filtra URLs completas a otros sitios.
 * - Permissions-Policy: desactiva APIs del navegador que no se usan.
 */
export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
}

/**
 * Limitador de intentos FALLIDOS en memoria por clave (IP + email).
 * Solo cuentan las respuestas 401: un usuario que entra bien nunca se bloquea.
 * Suficiente para un solo servidor; con varios nodos habría que usar Redis.
 */
export function rateLimit({ max, windowMs, keyFn, mensaje }) {
  const fallos = new Map();

  // Limpieza periódica para que el mapa no crezca sin control.
  setInterval(() => {
    const ahora = Date.now();
    for (const [key, v] of fallos) if (v.reinicio <= ahora) fallos.delete(key);
  }, windowMs).unref();

  return (req, res, next) => {
    const key = keyFn(req);
    const ahora = Date.now();
    const entry = fallos.get(key);
    if (entry && entry.reinicio > ahora && entry.cuenta >= max) {
      res.setHeader('Retry-After', Math.ceil((entry.reinicio - ahora) / 1000));
      throw new AppError(429, mensaje, { code: 'TOO_MANY_REQUESTS' });
    }
    res.on('finish', () => {
      if (res.statusCode !== 401) return;
      const actual = fallos.get(key);
      if (!actual || actual.reinicio <= Date.now()) fallos.set(key, { cuenta: 1, reinicio: Date.now() + windowMs });
      else actual.cuenta++;
    });
    next();
  };
}

/** 5 intentos fallidos de login por IP+email cada 15 minutos (frena ataques de fuerza bruta). */
export const loginLimiter = rateLimit({
  max: 5,
  windowMs: 15 * 60 * 1000,
  keyFn: (req) => `${req.ip}|${String(req.body?.email ?? '').toLowerCase()}`,
  mensaje: 'Demasiados intentos de inicio de sesión. Espera 15 minutos.',
});
