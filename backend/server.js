import { env, validateEnv } from './config/env.js';
import { pingDatabase, closeDatabase } from './config/db.js';
import { createApp } from './app.js';

validateEnv();

const app = createApp();

const server = app.listen(env.port, async () => {
  console.log(`✔ API escuchando en http://localhost:${env.port} (${env.nodeEnv})`);
  try {
    await pingDatabase();
    console.log(`✔ MySQL conectado (${env.db.host}:${env.db.port}/${env.db.database})`);
  } catch (err) {
    // El servidor sigue arriba: /api/health reportará el estado de la BD.
    console.warn(`⚠ MySQL no disponible: ${err.code ?? err.message}. Revisa .env y ejecuta "npm run db:init".`);
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✖ El puerto ${env.port} ya está en uso.`);
    process.exit(1);
  }
  throw err;
});

async function shutdown(signal) {
  console.log(`\n${signal} recibido, cerrando servidor...`);
  server.close(async () => {
    await closeDatabase().catch(() => {});
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  console.error('Promesa rechazada sin manejar:', reason);
});
