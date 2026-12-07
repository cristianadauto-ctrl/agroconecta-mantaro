/**
 * Crea la base de datos (si no existe) y aplica database/schema.sql.
 * Uso: npm run db:init
 */
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const schemaPath = new URL('../database/schema.sql', import.meta.url);

async function main() {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    // --reset borra la base completa (solo para desarrollo / preparar la demo)
    if (process.argv.includes('--reset')) {
      await connection.query(`DROP DATABASE IF EXISTS \`${env.db.database}\``);
      console.log(`• Base "${env.db.database}" eliminada (--reset)`);
    }
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.changeUser({ database: env.db.database });
    const schema = await readFile(schemaPath, 'utf8');
    await connection.query(schema);
    console.log(`✔ Base de datos "${env.db.database}" lista (schema.sql aplicado).`);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error(`✖ No se pudo inicializar la base de datos: ${err.code ?? ''} ${err.message}`);
  process.exit(1);
});
