/**
 * Prueba manual del httpLogger: hace 2 llamadas a una API pública
 * (una exitosa y una 404) y muestra lo registrado en logs_integracion.
 * Requiere la base inicializada (npm run db:init) y acceso a internet.
 * Uso: npm run test:http-logger
 */
import { createHttpClient } from '../utils/httpLogger.js';
import { query, closeDatabase } from '../config/db.js';

const client = createHttpClient({ servicio: 'prueba-jsonplaceholder', baseURL: 'https://jsonplaceholder.typicode.com' });

async function main() {
  const ok = await client.get('/todos/1');
  console.log(`GET /todos/1 → ${ok.status}`);

  try {
    await client.get('/ruta-que-no-existe');
  } catch (err) {
    console.log(`GET /ruta-que-no-existe → ${err.response?.status ?? err.code}`);
  }

  // Los logs se escriben en segundo plano; esperamos un momento.
  await new Promise((resolve) => setTimeout(resolve, 500));

  const rows = await query(
    `SELECT id, servicio, metodo, endpoint, codigo_http, exito, duracion_ms, LEFT(resumen_respuesta, 60) AS resumen
       FROM logs_integracion ORDER BY id DESC LIMIT 2`,
  );
  console.table(rows);
}

main()
  .catch((err) => {
    console.error('✖ Prueba fallida:', err.code ?? err.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
