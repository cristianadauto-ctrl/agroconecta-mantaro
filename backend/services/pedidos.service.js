import { pool, query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

/**
 * Máquina de estados del pedido.
 * actor: quién puede ejecutar la transición; devuelveStock: si repone el inventario.
 */
const TRANSICIONES = {
  aceptado: { desde: ['pendiente'], actor: 'productor', texto: 'Pedido aceptado por el productor' },
  rechazado: { desde: ['pendiente'], actor: 'productor', texto: 'Pedido rechazado por el productor', devuelveStock: true },
  cancelado: { desde: ['pendiente'], actor: 'comprador', texto: 'Pedido cancelado por el comprador', devuelveStock: true },
  despachado: { desde: ['aceptado'], actor: 'productor', texto: 'Lote despachado hacia el comprador' },
  entregado: { desde: ['despachado'], actor: 'comprador', texto: 'Recepción confirmada por el comprador' },
};

const PEDIDO_SELECT = `
  SELECT pe.id, pe.estado, pe.total, pe.nota, pe.created_at, pe.updated_at,
         pe.comprador_id, c.nombre AS comprador,
         pe.productor_id, pr.nombre AS productor
    FROM pedidos pe
    JOIN usuarios c  ON c.id = pe.comprador_id
    JOIN usuarios pr ON pr.id = pe.productor_id`;

async function adjuntarDetalle(pedidos) {
  if (pedidos.length === 0) return pedidos;
  const ids = pedidos.map((p) => p.id);
  const detalle = await query(
    `SELECT d.pedido_id, d.lote_id, d.cantidad_kg, d.precio_kg, d.subtotal,
            l.codigo_trazabilidad, pr.nombre AS producto, z.nombre AS zona
       FROM pedido_detalle d
       JOIN lotes l      ON l.id = d.lote_id
       JOIN productos pr ON pr.id = l.producto_id
       JOIN zonas z      ON z.id = l.zona_id
      WHERE d.pedido_id IN (${ids.map(() => '?').join(',')})`,
    ids,
  );
  return pedidos.map((p) => ({ ...p, items: detalle.filter((d) => d.pedido_id === p.id) }));
}

export async function listar(user) {
  let rows;
  if (user.rol === 'admin') rows = await query(`${PEDIDO_SELECT} ORDER BY pe.id DESC LIMIT 200`);
  else if (user.rol === 'productor') rows = await query(`${PEDIDO_SELECT} WHERE pe.productor_id = ? ORDER BY pe.id DESC`, [user.id]);
  else rows = await query(`${PEDIDO_SELECT} WHERE pe.comprador_id = ? ORDER BY pe.id DESC`, [user.id]);
  return adjuntarDetalle(rows);
}

export async function getById(id, user) {
  const rows = await query(`${PEDIDO_SELECT} WHERE pe.id = ?`, [id]);
  if (rows.length === 0) throw AppError.notFound('Pedido no encontrado');
  const pedido = rows[0];
  const participa = user.rol === 'admin' || pedido.comprador_id === user.id || pedido.productor_id === user.id;
  if (!participa) throw AppError.forbidden('No participas en este pedido');
  return (await adjuntarDetalle([pedido]))[0];
}

/**
 * Crea un pedido descontando stock de forma ATÓMICA.
 * El UPDATE condicional (disponible_kg >= ?) evita sobreventa aunque dos compradores pidan a la vez:
 * InnoDB bloquea la fila y solo uno de los dos UPDATE encuentra stock suficiente.
 */
export async function crear(compradorId, { items, nota }) {
  if (!Array.isArray(items) || items.length === 0) throw AppError.badRequest('El pedido debe tener al menos un ítem');
  for (const item of items) {
    const cantidad = Number(item?.cantidadKg);
    if (!Number.isInteger(Number(item?.loteId)) || !(cantidad >= 0.01 && cantidad <= 1_000_000)) {
      throw AppError.badRequest('Cada ítem necesita loteId y una cantidadKg entre 0.01 y 1 000 000');
    }
  }
  if (nota != null && (typeof nota !== 'string' || nota.length > 255)) {
    throw AppError.badRequest('La nota debe ser un texto de hasta 255 caracteres');
  }
  // Siempre en el mismo orden: dos pedidos con los mismos lotes no se bloquean entre sí
  const ordenados = items.toSorted((a, b) => a.loteId - b.loteId);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const lotes = [];
    for (const item of ordenados) {
      const [[lote]] = await conn.execute(
        `SELECT l.id, l.productor_id, l.precio_kg, l.estado, p.nombre AS producto
           FROM lotes l JOIN productos p ON p.id = l.producto_id
          WHERE l.id = ? FOR UPDATE`,
        [item.loteId],
      );
      if (!lote) throw AppError.notFound(`Lote ${item.loteId} no encontrado`);
      if (lote.estado !== 'activo') throw AppError.unprocessable(`El lote de ${lote.producto} no está disponible`);
      if (lote.productor_id === compradorId) throw AppError.unprocessable('No puedes comprar tu propio lote');
      lotes.push({ ...lote, cantidadKg: Number(item.cantidadKg) });
    }

    const productores = new Set(lotes.map((l) => l.productor_id));
    if (productores.size > 1) throw AppError.unprocessable('Un pedido solo puede incluir lotes de un mismo productor');

    for (const lote of lotes) {
      const [upd] = await conn.execute(
        `UPDATE lotes
            SET disponible_kg = disponible_kg - ?,
                estado = IF(disponible_kg = 0, 'agotado', estado)
          WHERE id = ? AND disponible_kg >= ?`,
        [lote.cantidadKg, lote.id, lote.cantidadKg],
      );
      if (upd.affectedRows === 0) {
        throw AppError.unprocessable(`Stock insuficiente de ${lote.producto}`, { loteId: lote.id });
      }
    }

    const total = lotes.reduce((acc, l) => acc + l.cantidadKg * Number(l.precio_kg), 0);
    const [res] = await conn.execute(
      'INSERT INTO pedidos (comprador_id, productor_id, total, nota) VALUES (?, ?, ?, ?)',
      [compradorId, lotes[0].productor_id, total.toFixed(2), nota?.trim() || null],
    );
    for (const lote of lotes) {
      await conn.execute(
        'INSERT INTO pedido_detalle (pedido_id, lote_id, cantidad_kg, precio_kg, subtotal) VALUES (?, ?, ?, ?, ?)',
        [res.insertId, lote.id, lote.cantidadKg, lote.precio_kg, (lote.cantidadKg * Number(lote.precio_kg)).toFixed(2)],
      );
      await conn.execute(
        'INSERT INTO eventos_trazabilidad (lote_id, pedido_id, tipo, descripcion, usuario_id) VALUES (?, ?, ?, ?, ?)',
        [lote.id, res.insertId, 'pedido', `Pedido #${res.insertId}: ${lote.cantidadKg} kg reservados`, compradorId],
      );
    }

    await conn.commit();
    return res.insertId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function cambiarEstado(user, pedidoId, nuevoEstado) {
  const regla = Object.hasOwn(TRANSICIONES, nuevoEstado) && TRANSICIONES[nuevoEstado];
  if (!regla) throw AppError.badRequest(`Estado desconocido: ${nuevoEstado}`);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[pedido]] = await conn.execute('SELECT * FROM pedidos WHERE id = ? FOR UPDATE', [pedidoId]);
    if (!pedido) throw AppError.notFound('Pedido no encontrado');

    const actorId = regla.actor === 'productor' ? pedido.productor_id : pedido.comprador_id;
    if (actorId !== user.id) throw AppError.forbidden(`Solo el ${regla.actor} del pedido puede marcarlo como ${nuevoEstado}`);
    if (!regla.desde.includes(pedido.estado)) {
      throw AppError.unprocessable(`No se puede pasar de "${pedido.estado}" a "${nuevoEstado}"`);
    }

    await conn.execute('UPDATE pedidos SET estado = ? WHERE id = ?', [nuevoEstado, pedidoId]);

    const [items] = await conn.execute('SELECT lote_id, cantidad_kg FROM pedido_detalle WHERE pedido_id = ?', [pedidoId]);
    for (const item of items) {
      if (regla.devuelveStock) {
        await conn.execute(
          `UPDATE lotes SET disponible_kg = disponible_kg + ?,
                  estado = IF(estado = 'agotado', 'activo', estado)
            WHERE id = ?`,
          [item.cantidad_kg, item.lote_id],
        );
      }
      await conn.execute(
        'INSERT INTO eventos_trazabilidad (lote_id, pedido_id, tipo, descripcion, usuario_id) VALUES (?, ?, ?, ?, ?)',
        [item.lote_id, pedidoId, nuevoEstado, `${regla.texto} (pedido #${pedidoId})`, user.id],
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return getById(pedidoId, user);
}
