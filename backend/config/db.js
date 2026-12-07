import mysql from 'mysql2/promise';
import { env } from './env.js';

/**
 * Pool de conexiones MySQL compartido por toda la aplicación.
 * mysql2 crea las conexiones de forma perezosa: el servidor puede arrancar
 * aunque la base de datos aún no esté disponible.
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  connectionLimit: env.db.connectionLimit,
  waitForConnections: true,
  namedPlaceholders: false,
  dateStrings: false,
  timezone: 'Z',
});

// El driver interpreta las fechas como UTC ('Z'): la sesión de MySQL también debe estar en UTC,
// si no, los TIMESTAMP llegan con el desfase horario del servidor (Perú = UTC-5).
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

/**
 * Ejecuta una consulta parametrizada y devuelve solo las filas.
 * @param {string} sql   Consulta con placeholders `?`
 * @param {Array}  params Valores de los placeholders
 */
export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

/** Verifica la conectividad con la base de datos. */
export async function pingDatabase() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

export async function closeDatabase() {
  await pool.end();
}
