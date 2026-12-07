import { Router } from 'express';
import * as c from '../controllers/agro.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { requireFields } from '../middlewares/validate.js';

/**
 * Rutas del dominio AgroConecta Mantaro. Matriz de permisos:
 *
 *  Público ............ GET  /trazabilidad/:codigo, GET /trazabilidad/:codigo/qr
 *  Autenticado ........ GET  /zonas, /productos, /precios-referencia, /lotes, /lotes/:id, /clima/:zonaId, /pedidos
 *  productor .......... GET  /lotes/mios · POST /lotes · PATCH /lotes/:id/estado
 *  comprador .......... POST /pedidos
 *  productor/comprador  PATCH /pedidos/:id/estado (el service valida quién puede cada transición)
 *  admin .............. GET  /admin/resumen
 */
const router = Router();
const auth = authenticate;

// Público (consumidor que escanea el QR)
router.get('/trazabilidad/:codigo', c.trazabilidadPublica);
router.get('/trazabilidad/:codigo/qr', c.trazabilidadQr);

// Catálogos
router.get('/zonas', auth, c.listZonas);
router.get('/productos', auth, c.listProductos);
router.get('/precios-referencia', auth, c.listPrecios);

// Lotes (el orden importa: /lotes/mios antes de /lotes/:id)
router.get('/lotes', auth, c.listLotes);
router.get('/lotes/mios', auth, authorize('productor'), c.listMisLotes);
router.get('/lotes/:id', auth, c.getLote);
router.post(
  '/lotes',
  auth,
  authorize('productor'),
  requireFields('productoId', 'zonaId', 'cantidadKg', 'precioKg', 'fechaCosecha'),
  c.crearLote,
);
router.patch('/lotes/:id/estado', auth, authorize('productor'), requireFields('estado'), c.cambiarEstadoLote);

// Pedidos
router.get('/pedidos', auth, c.listPedidos);
router.get('/pedidos/:id', auth, c.getPedido);
router.post('/pedidos', auth, authorize('comprador'), requireFields('items'), c.crearPedido);
router.patch('/pedidos/:id/estado', auth, authorize('productor', 'comprador'), requireFields('estado'), c.cambiarEstadoPedido);

// Clima (integración Open-Meteo)
router.get('/clima/:zonaId', auth, c.climaZona);

// Admin
router.get('/admin/resumen', auth, authorize('admin'), c.resumenAdmin);

export default router;
