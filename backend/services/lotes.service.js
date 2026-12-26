import crypto from 'node:crypto';
import { pool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const LOTE_SELECT = `
  SELECT l.id, l.codigo_trazabilidad, l.variedad, l.cantidad_kg, l.disponible_kg, l.precio_kg,
         l.fecha_cosecha, l.descripcion, l.estado, l.created_at,
         p.id AS producto_id, p.nombre AS producto, p.categoria,
         z.id AS zona_id, z.nombre AS zona, z.provincia,
         u.id AS productor_id, u.nombre AS productor,
         (SELECT pr.precio_kg FROM precios_referencia pr
           WHERE pr.producto_id = p.id ORDER BY pr.fecha DESC LIMIT 1) AS ref_precio_kg
    FROM lotes l
    JOIN productos p ON p.id = l.producto_id
    JOIN zonas z     ON z.id = l.zona_id
    JOIN usuarios u  ON u.id = l.productor_id`;

/** Código de trazabilidad de 10 caracteres, aleatorio (no adivinable). */
function nuevoCodigo() {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sin 0/O/1/I para evitar confusiones al leerlo
  return Array.from(crypto.randomBytes(10), (b) => alfabeto[b % alfabeto.length]).join('');
}

const toNumber = (value) => (value === undefined || value === null || value === '' ? NaN : Number(value));

/** Catálogo público para compradores: solo lotes activos con stock. */
export function listDisponibles({ productoId, zonaId } = {}) {
  const where = ["l.estado = 'activo'", 'l.disponible_kg > 0'];
  const params = [];
  if (productoId) {
    where.push('l.producto_id = ?');
    params.push(Number(productoId));
  }
  if (zonaId) {
    where.push('l.zona_id = ?');
    params.push(Number(zonaId));
  }
  return query(`${LOTE_SELECT} WHERE ${where.join(' AND ')} ORDER BY l.fecha_cosecha DESC, l.id DESC`, params);
}

export function listDeProductor(productorId) {
  return query(`${LOTE_SELECT} WHERE l.productor_id = ? ORDER BY l.created_at DESC`, [productorId]);
}

export async function getById(id) {
  const rows = await query(`${LOTE_SELECT} WHERE l.id = ?`, [id]);
  if (rows.length === 0) throw AppError.notFound('Lote no encontrado');
  return rows[0];
}

function validarLote({ productoId, zonaId, cantidadKg, precioKg, fechaCosecha, variedad, descripcion }) {
  const errores = {};
  if (!Number.isInteger(Number(productoId))) errores.productoId = 'Producto inválido';
  if (!Number.isInteger(Number(zonaId))) errores.zonaId = 'Zona inválida';
  if (!(toNumber(cantidadKg) > 0) || toNumber(cantidadKg) > 1_000_000) errores.cantidadKg = 'Cantidad debe ser mayor a 0';
  if (!(toNumber(precioKg) > 0) || toNumber(precioKg) > 1000) errores.precioKg = 'Precio por kg debe ser mayor a 0';
  for (const [campo, valor, max] of [['variedad', variedad, 60], ['descripcion', descripcion, 255]]) {
    if (valor != null && (typeof valor !== 'string' || valor.length > max)) errores[campo] = `Debe ser un texto de hasta ${max} caracteres`;
  }
  const fecha = new Date(`${fechaCosecha}T00:00:00`);
  if (Number.isNaN(fecha.getTime())) errores.fechaCosecha = 'Fecha de cosecha inválida';
  else if (fecha > new Date()) errores.fechaCosecha = 'La fecha de cosecha no puede ser futura';
  if (Object.keys(errores).length > 0) throw AppError.badRequest('Datos del lote inválidos', errores);
}

export async function crear(productorId, data) {
  validarLote(data);
  const { productoId, zonaId, variedad, cantidadKg, precioKg, fechaCosecha, descripcion } = data;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[producto]] = await conn.execute('SELECT id, nombre FROM productos WHERE id = ?', [productoId]);
    const [[zona]] = await conn.execute('SELECT id, nombre FROM zonas WHERE id = ?', [zonaId]);
    if (!producto || !zona) throw AppError.badRequest('Producto o zona no existen');

    const [result] = await conn.execute(
      `INSERT INTO lotes (codigo_trazabilidad, productor_id, producto_id, zona_id, variedad, cantidad_kg, disponible_kg, precio_kg, fecha_cosecha, descripcion)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nuevoCodigo(), productorId, productoId, zonaId, variedad?.trim() || null, cantidadKg, cantidadKg, precioKg, fechaCosecha, descripcion?.trim() || null],
    );
    await conn.execute(
      'INSERT INTO eventos_trazabilidad (lote_id, tipo, descripcion, usuario_id) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        result.insertId, 'cosecha', `Cosecha del ${fechaCosecha} en ${zona.nombre}`, productorId,
        result.insertId, 'publicado', `Lote publicado: ${Number(cantidadKg)} kg a S/ ${Number(precioKg).toFixed(2)}/kg`, productorId,
      ],
    );
    await conn.commit();
    return getById(result.insertId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** El productor pausa o reactiva su lote (no se puede reactivar uno sin stock). */
export async function cambiarEstado(productorId, loteId, estado) {
  if (!['activo', 'pausado'].includes(estado)) throw AppError.badRequest('Estado debe ser activo o pausado');
  const lote = await getById(loteId);
  if (lote.productor_id !== productorId) throw AppError.forbidden('Solo el productor dueño puede modificar este lote');
  if (estado === 'activo' && Number(lote.disponible_kg) <= 0) throw AppError.unprocessable('El lote no tiene stock disponible');
  await query('UPDATE lotes SET estado = ? WHERE id = ?', [estado, loteId]);
  return getById(loteId);
}
