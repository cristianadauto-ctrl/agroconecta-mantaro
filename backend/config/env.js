import 'dotenv/config';

/**
 * Único punto de lectura de variables de entorno.
 * El resto de módulos importa `env` en lugar de usar process.env.
 */
const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: toInt(process.env.PORT, 4000),
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),

  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'hackathon_db',
    connectionLimit: toInt(process.env.DB_CONNECTION_LIMIT, 10),
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? '',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '8h',
  },
  bcryptSaltRounds: toInt(process.env.BCRYPT_SALT_ROUNDS, 10),

  // URL pública del frontend: los QR de trazabilidad apuntan a `${publicAppUrl}/t/<codigo>`
  // true → el backend sirve frontend/dist (despliegue en un solo servidor/puerto)
  serveFrontend: process.env.SERVE_FRONTEND === 'true',
  publicAppUrl: (process.env.PUBLIC_APP_URL ?? 'http://localhost:5173').replace(/\/$/, ''),

  externalApiTimeoutMs: toInt(process.env.EXTERNAL_API_TIMEOUT_MS, 10000),
  logResponseMaxLength: toInt(process.env.LOG_RESPONSE_MAX_LENGTH, 500),
});

/** Falla rápido si falta configuración crítica. */
export function validateEnv() {
  const problems = [];
  if (!env.jwt.secret || env.jwt.secret.length < 16) {
    problems.push('JWT_SECRET debe tener al menos 16 caracteres');
  }
  if (env.isProduction && env.jwt.secret.startsWith('cambia_esto')) {
    problems.push('JWT_SECRET usa el valor de ejemplo en producción');
  }
  if (problems.length > 0) {
    throw new Error(`Configuración inválida:\n - ${problems.join('\n - ')}`);
  }
}
