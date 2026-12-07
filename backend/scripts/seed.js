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
// Publicados hace ~16 días para que el historial simulado de pedidos (14 días) sea coherente.
const DEMO_LOTES = [
  ['productor@demo.pe', 'Papa Yungay', 'Sicaya', 'Yungay', 4000, 2.1, 17],
  ['productor@demo.pe', 'Papa Huayro', 'Sicaya', 'Huayro (nativa)', 1200, 2.9, 17],
  ['productor@demo.pe', 'Haba verde serrana', 'Sicaya', null, 800, 2.2, 16],
  ['productor@demo.pe', 'Papa amarilla (Tumbay)', 'Huayucachi', 'Tumbay', 1000, 4.0, 16],
  ['productora@demo.pe', 'Alcachofa', 'Jauja', 'Sin espinas', 1500, 3.8, 17],
  ['productora@demo.pe', 'Arveja verde serrana', 'Concepción', null, 900, 2.0, 16],
  ['productora@demo.pe', 'Choclo (tipo Cusco)', 'Jauja', 'Blanco Urubamba', 2000, 3.3, 16],
  ['productora@demo.pe', 'Maíz morado', 'Matahuasi', null, 600, 5.2, 18],
];

const HORA = 3_600_000;
const DIA = 24 * HORA;

/** Generador pseudoaleatorio determinista: el seed produce siempre el mismo historial. */
function prng(semilla) {
  let s = semilla;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/**
 * Historial SIMULADO de 14 días de pedidos (datos ficticios) para que los indicadores
 * del panel tengan datos que analizar. Respeta la máquina de estados y descuenta stock.
 */
async function seedHistorial(conn, ids, lotes) {
  const rnd = prng(2026);
  const compradores = [ids['comprador@demo.pe'], ids['restaurante@demo.pe']];
  const ahora = Date.now();
  let creados = 0;

  for (let i = 0; i < 38; i++) {
    const t0 = ahora - (14 - (i * 14) / 38) * DIA + rnd() * 6 * HORA;
    if (t0 > ahora - HORA) continue;
    const lote = lotes[Math.floor(rnd() * lotes.length)];
    const kg = Math.round((20 + rnd() * 140) / 5) * 5;
    if (kg > lote.disponible) continue;

    const r = rnd();
    const pasos = []; // [estado, instante]
    if (r < 0.06) pasos.push(['rechazado', t0 + (1 + rnd() * 6) * HORA]);
    else if (r < 0.1) pasos.push(['cancelado', t0 + (0.5 + rnd() * 3) * HORA]);
    else {
      const aceptado = t0 + (0.5 + rnd() * 8) * HORA;
      const despachado = aceptado + (8 + rnd() * 24) * HORA;
      const entregado = despachado + (3 + rnd() * 6) * HORA;
      for (const [estado, t] of [['aceptado', aceptado], ['despachado', despachado], ['entregado', entregado]]) {
        if (t < ahora) pasos.push([estado, t]);
      }
    }
    const estadoFinal = pasos.at(-1)?.[0] ?? 'pendiente';
    const fechaFinal = new Date(pasos.at(-1)?.[1] ?? t0);
    const comprador = compradores[Math.floor(rnd() * compradores.length)];
    const total = +(kg * lote.precio).toFixed(2);

    const [pe] = await conn.execute(
      'INSERT INTO pedidos (comprador_id, productor_id, estado, total, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [comprador, lote.productorId, estadoFinal, total, new Date(t0), fechaFinal],
    );
    await conn.execute(
      'INSERT INTO pedido_detalle (pedido_id, lote_id, cantidad_kg, precio_kg, subtotal) VALUES (?, ?, ?, ?, ?)',
      [pe.insertId, lote.id, kg, lote.precio, total],
    );
    await conn.execute(
      'INSERT INTO eventos_trazabilidad (lote_id, pedido_id, tipo, descripcion, usuario_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [lote.id, pe.insertId, 'pedido', `Pedido #${pe.insertId}: ${kg} kg reservados`, comprador, new Date(t0)],
    );
    for (const [estado, t] of pasos) {
      const actor = ['cancelado', 'entregado'].includes(estado) ? comprador : lote.productorId;
      await conn.execute(
        'INSERT INTO eventos_trazabilidad (lote_id, pedido_id, tipo, descripcion, usuario_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [lote.id, pe.insertId, estado, `Pedido #${pe.insertId} ${estado}`, actor, new Date(t)],
      );
    }
    if (!['rechazado', 'cancelado'].includes(estadoFinal)) {
      lote.disponible -= kg;
      await conn.execute('UPDATE lotes SET disponible_kg = ? WHERE id = ?', [lote.disponible, lote.id]);
    }
    creados++;
  }
  console.log(`✔ ${creados} pedidos de historial simulado (14 días, datos ficticios)`);
}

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

  const lotes = [];
  for (const [email, producto, zona, variedad, kg, precio, dias] of DEMO_LOTES) {
    const [[p]] = await conn.execute('SELECT id FROM productos WHERE nombre = ?', [producto]);
    const [[z]] = await conn.execute('SELECT id FROM zonas WHERE nombre = ?', [zona]);
    const publicado = new Date(Date.now() - (dias - 1) * DIA);
    const [r] = await conn.execute(
      `INSERT INTO lotes (codigo_trazabilidad, productor_id, producto_id, zona_id, variedad, cantidad_kg, disponible_kg, precio_kg, fecha_cosecha, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [codigo(), ids[email], p.id, z.id, variedad, kg, kg, precio, fechaLocalHace(dias), publicado],
    );
    await conn.execute(
      'INSERT INTO eventos_trazabilidad (lote_id, tipo, descripcion, usuario_id, created_at) VALUES (?, ?, ?, ?, ?), (?, ?, ?, ?, ?)',
      [
        r.insertId, 'cosecha', `Cosecha registrada en ${zona}`, ids[email], new Date(Date.now() - dias * DIA),
        r.insertId, 'publicado', `Lote publicado: ${kg} kg a S/ ${precio.toFixed(2)}/kg`, ids[email], publicado,
      ],
    );
    lotes.push({ id: r.insertId, productorId: ids[email], precio, disponible: kg });
  }
  console.log(`✔ ${DEMO_USERS.length} usuarios demo (contraseña: ${DEMO_PASSWORD}) y ${DEMO_LOTES.length} lotes`);
  await seedHistorial(conn, ids, lotes);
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
