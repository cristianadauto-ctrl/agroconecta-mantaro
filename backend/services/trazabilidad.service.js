import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

const CODIGO_REGEX = /^[A-Z0-9]{10}$/;

function validarCodigo(codigo) {
  const normalizado = String(codigo ?? '').toUpperCase();
  if (!CODIGO_REGEX.test(normalizado)) throw AppError.badRequest('Código de trazabilidad inválido');
  return normalizado;
}

/**
 * Vista PÚBLICA de un lote (consumidor que escanea el QR).
 * Solo expone datos del producto y su origen; nunca email ni datos de contacto.
 */
export async function getPublico(codigo) {
  const cod = validarCodigo(codigo);
  const [lote] = await query(
    `SELECT l.id, l.codigo_trazabilidad, l.variedad, l.cantidad_kg, l.fecha_cosecha, l.estado, l.created_at,
            p.nombre AS producto, p.categoria,
            z.nombre AS zona, z.provincia, z.altitud_m, z.latitud, z.longitud,
            u.nombre AS productor
       FROM lotes l
       JOIN productos p ON p.id = l.producto_id
       JOIN zonas z     ON z.id = l.zona_id
       JOIN usuarios u  ON u.id = l.productor_id
      WHERE l.codigo_trazabilidad = ?`,
    [cod],
  );
  if (!lote) throw AppError.notFound('No existe un lote con ese código');

  const eventos = await query(
    `SELECT tipo, descripcion, created_at
       FROM eventos_trazabilidad
      WHERE lote_id = ?
      ORDER BY created_at, id`,
    [lote.id],
  );

  const { id: _omitId, ...publico } = lote;
  return { ...publico, eventos };
}

export function urlPublica(codigo) {
  return `${env.publicAppUrl}/t/${validarCodigo(codigo)}`;
}

/** PNG del QR que apunta a la página pública del lote. */
export async function generarQrPng(codigo) {
  const url = urlPublica(codigo);
  const [existe] = await query('SELECT id FROM lotes WHERE codigo_trazabilidad = ?', [validarCodigo(codigo)]);
  if (!existe) throw AppError.notFound('No existe un lote con ese código');
  return QRCode.toBuffer(url, { type: 'png', width: 320, margin: 2, errorCorrectionLevel: 'M' });
}
