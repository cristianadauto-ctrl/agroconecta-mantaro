/**
 * Carga datos de referencia REALES y datos de demostración FICTICIOS.
 *
 *  Reales:    zonas (coordenadas Open-Meteo/GeoNames) y precios mayoristas
 *             MIDAGRI-SISAP del 04/12/2026 (ver database/data/*.json).
 *  Ficticios: usuarios y lotes de demostración (ningún dato personal real).
 *
 * Es idempotente para catálogos; los datos demo solo se crean si no existen.
 * Uso: npm run db:seed
 */
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool, closeDatabase } from '../config/db.js';

const DEMO_PASSWORD = 'Demo2026!'; // credencial de prueba, documentada en README
const readJson = async (name) =>
  JSON.parse(await readFile(new URL(`../database/data/${name}`, import.meta.url), 'utf8'));

const CATEGORIAS = {
  Papa: 'Tubérculos y raíces',
  Olluco: 'Tubérculos y raíces',
  Zanahoria: 'Tubérculos y raíces',
  Arveja: 'Legumbres',
  Haba: 'Legumbres',
  Choclo: 'Cereales',
  Maíz: 'Cereales',
};
const categoriaDe = (nombre) =>
  Object.entries(CATEGORIAS).find(([prefijo]) => nombre.startsWith(prefijo))?.[1] ?? 'Hortalizas';

/** AAAA-MM-DD en hora de Perú (la sesión de MySQL está en UTC, CURDATE() podría dar el día siguiente). */
const fechaLocalHace = (dias) =>
  new Date(Date.now() - dias * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'America/Lima' });

const codigo = () => crypto.randomBytes(8).toString('base64url').replace(/[-_]/g, 'X').slice(0, 10).toUpperCase();

async function seedCatalogos(conn) {
  const { zonas } = await readJson('zonas-mantaro.json');
  for (const z of zonas) {
    await conn.execute(
      `INSERT INTO zonas (nombre, provincia, latitud, longitud, altitud_m) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE latitud = VALUES(latitud), longitud = VALUES(longitud), altitud_m = VALUES(altitud_m)`,
      [z.nombre, z.provincia, z.latitud, z.longitud, z.altitud_m],
    );
  }

  const midagri = await readJson('midagri-gmml-2026-12-04.json');
  const fuente = `${midagri._fuente.institucion} — ${midagri._fuente.urls[0]}`;
  for (const p of midagri.precios) {
    await conn.execute(
      'INSERT INTO productos (nombre, categoria) VALUES (?, ?) ON DUPLICATE KEY UPDATE categoria = VALUES(categoria)',
      [p.producto, categoriaDe(p.producto)],
    );
    const [[{ id }]] = await conn.execute('SELECT id FROM productos WHERE nombre = ?', [p.producto]);
    const precioKg = +(p.hoy / p.equiv_kg).toFixed(2);
    const precioKg7d = +(p.prom7d / p.equiv_kg).toFixed(2);
    await conn.execute(
      `INSERT INTO precios_referencia
         (producto_id, producto_fuente, mercado, fecha, unidad_medida, equiv_kg, precio_unidad, precio_kg, precio_kg_7d, fuente)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE precio_unidad = VALUES(precio_unidad), precio_kg = VALUES(precio_kg), precio_kg_7d = VALUES(precio_kg_7d)`,
      [id, p.fuente, midagri.mercado, midagri.fecha, p.unidad, p.equiv_kg, p.hoy, precioKg, precioKg7d, fuente],
    );
  }
  console.log(`✔ ${zonas.length} zonas y ${midagri.precios.length} productos con precio MIDAGRI (${midagri.fecha})`);
}

const DEMO_USERS = [
  { nombre: 'Productor Demo Sicaya', email: 'productor@demo.pe', rol: 'productor' },
  { nombre: 'Productora Demo Jauja', email: 'productora@demo.pe', rol: 'productor' },
  { nombre: 'Comprador Demo Mercado Mayorista', email: 'comprador@demo.pe', rol: 'comprador' },
  { nombre: 'Restaurante Demo Huancayo', email: 'restaurante@demo.pe', rol: 'comprador' },
  { nombre: 'Administrador Demo', email: 'admin@demo.pe', rol: 'admin' },
];

// [email productor, producto, zona, variedad, kg, precio_kg, días desde cosecha]
const DEMO_LOTES = [
  ['productor@demo.pe', 'Papa Yungay', 'Sicaya', 'Yungay', 2000, 2.1, 3],
  ['productor@demo.pe', 'Papa Huayro', 'Sicaya', 'Huayro (nativa)', 600, 2.9, 2],
  ['productor@demo.pe', 'Haba verde serrana', 'Sicaya', null, 400, 2.2, 1],
  ['productora@demo.pe', 'Alcachofa', 'Jauja', 'Sin espinas', 900, 3.8, 2],
  ['productora@demo.pe', 'Arveja verde serrana', 'Concepción', null, 500, 2.0, 1],
  ['productora@demo.pe', 'Choclo (tipo Cusco)', 'Jauja', 'Blanco Urubamba', 1200, 3.3, 1],
];

async function seedDemo(conn) {
  const [[{ total }]] = await conn.execute('SELECT COUNT(*) AS total FROM usuarios WHERE email LIKE ?', ['%@demo.pe']);
  if (total > 0) {
    console.log('• Datos demo ya existen, se omiten');
    return;
  }
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const ids = {};
  for (const u of DEMO_USERS) {
    const [r] = await conn.execute('INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)', [
      u.nombre, u.email, hash, u.rol,
    ]);
    ids[u.email] = r.insertId;
  }

  for (const [email, producto, zona, variedad, kg, precio, dias] of DEMO_LOTES) {
    const [[p]] = await conn.execute('SELECT id FROM productos WHERE nombre = ?', [producto]);
    const [[z]] = await conn.execute('SELECT id FROM zonas WHERE nombre = ?', [zona]);
    const [r] = await conn.execute(
      `INSERT INTO lotes (codigo_trazabilidad, productor_id, producto_id, zona_id, variedad, cantidad_kg, disponible_kg, precio_kg, fecha_cosecha)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [codigo(), ids[email], p.id, z.id, variedad, kg, kg, precio, fechaLocalHace(dias)],
    );
    await conn.execute(
      'INSERT INTO eventos_trazabilidad (lote_id, tipo, descripcion, usuario_id) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        r.insertId, 'cosecha', `Cosecha registrada en ${zona}`, ids[email],
        r.insertId, 'publicado', `Lote publicado: ${kg} kg a S/ ${precio.toFixed(2)}/kg`, ids[email],
      ],
    );
  }
  console.log(`✔ ${DEMO_USERS.length} usuarios demo (contraseña: ${DEMO_PASSWORD}) y ${DEMO_LOTES.length} lotes`);
}

async function main() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await seedCatalogos(conn);
    await seedDemo(conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

main()
  .catch((err) => {
    console.error('✖ Seed fallido:', err.code ?? '', err.message);
    process.exitCode = 1;
  })
  .finally(() => closeDatabase());
