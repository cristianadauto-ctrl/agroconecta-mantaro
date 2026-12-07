import * as catalogo from '../services/catalogo.service.js';
import * as lotes from '../services/lotes.service.js';
import * as pedidos from '../services/pedidos.service.js';
import * as clima from '../services/clima.service.js';
import * as trazabilidad from '../services/trazabilidad.service.js';
import * as dashboard from '../services/dashboard.service.js';
import * as indicadores from '../services/indicadores.service.js';
import * as simulador from '../services/simulador.service.js';

const ok = (res, data, status = 200) => res.status(status).json({ ok: true, data });

// ---- Catálogos y precios de referencia (MIDAGRI) ----
export const listZonas = async (_req, res) => ok(res, await catalogo.listZonas());
export const listProductos = async (_req, res) => ok(res, await catalogo.listProductos());
export const listPrecios = async (_req, res) => ok(res, await catalogo.listPreciosReferencia());

// ---- Lotes ----
export const listLotes = async (req, res) =>
  ok(res, await lotes.listDisponibles({ productoId: req.query.productoId, zonaId: req.query.zonaId }));
export const listMisLotes = async (req, res) => ok(res, await lotes.listDeProductor(req.user.id));
export const getLote = async (req, res) => ok(res, await lotes.getById(Number(req.params.id)));
export const crearLote = async (req, res) => ok(res, await lotes.crear(req.user.id, req.body), 201);
export const cambiarEstadoLote = async (req, res) =>
  ok(res, await lotes.cambiarEstado(req.user.id, Number(req.params.id), req.body.estado));

// ---- Pedidos ----
export const listPedidos = async (req, res) => ok(res, await pedidos.listar(req.user));
export const getPedido = async (req, res) => ok(res, await pedidos.getById(Number(req.params.id), req.user));
export async function crearPedido(req, res) {
  const id = await pedidos.crear(req.user.id, req.body);
  ok(res, await pedidos.getById(id, req.user), 201);
}
export const cambiarEstadoPedido = async (req, res) =>
  ok(res, await pedidos.cambiarEstado(req.user, Number(req.params.id), req.body.estado));

// ---- Clima (Open-Meteo) ----
export const climaZona = async (req, res) => ok(res, await clima.getPronosticoZona(Number(req.params.zonaId)));

// ---- Trazabilidad pública ----
export const trazabilidadPublica = async (req, res) => ok(res, await trazabilidad.getPublico(req.params.codigo));
export async function trazabilidadQr(req, res) {
  const png = await trazabilidad.generarQrPng(req.params.codigo);
  res.type('png').set('Cache-Control', 'public, max-age=86400').send(png);
}

// ---- Simulador de canales de venta (modelo cuantitativo) ----
export const simularVenta = async (req, res) => ok(res, await simulador.simular(req.body));
export const supuestosSimulador = async (_req, res) => ok(res, simulador.SUPUESTOS_POR_DEFECTO);

// ---- Admin ----
export const resumenAdmin = async (_req, res) => ok(res, await dashboard.resumen());
export const indicadoresAdmin = async (_req, res) => ok(res, await indicadores.indicadores());
export async function reporteVentasCsv(_req, res) {
  const csv = await indicadores.reporteVentasCsv();
  const fecha = new Date().toISOString().slice(0, 10);
  res.type('text/csv; charset=utf-8').attachment(`ventas-agroconecta-${fecha}.csv`).send(csv);
}
