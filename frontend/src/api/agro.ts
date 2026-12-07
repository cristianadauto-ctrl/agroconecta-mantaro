import { api } from './client';
import type { ApiSuccess } from '../types/auth';
import type { Clima, EstadoLote, EstadoPedido, Lote, Pedido, PrecioReferencia, Producto, TrazabilidadPublica, Zona } from '../types/agro';

const get = async <T>(url: string, params?: object) => (await api.get<ApiSuccess<T>>(url, { params })).data.data;

export const agroApi = {
  zonas: () => get<Zona[]>('/zonas'),
  productos: () => get<Producto[]>('/productos'),
  precios: () => get<PrecioReferencia[]>('/precios-referencia'),

  lotes: (filtros: { productoId?: number; zonaId?: number }) => get<Lote[]>('/lotes', filtros),
  misLotes: () => get<Lote[]>('/lotes/mios'),
  crearLote: async (body: {
    productoId: number;
    zonaId: number;
    variedad?: string;
    cantidadKg: number;
    precioKg: number;
    fechaCosecha: string;
    descripcion?: string;
  }) => (await api.post<ApiSuccess<Lote>>('/lotes', body)).data.data,
  estadoLote: async (id: number, estado: Extract<EstadoLote, 'activo' | 'pausado'>) =>
    (await api.patch<ApiSuccess<Lote>>(`/lotes/${id}/estado`, { estado })).data.data,

  pedidos: () => get<Pedido[]>('/pedidos'),
  crearPedido: async (loteId: number, cantidadKg: number, nota?: string) =>
    (await api.post<ApiSuccess<Pedido>>('/pedidos', { items: [{ loteId, cantidadKg }], nota })).data.data,
  estadoPedido: async (id: number, estado: EstadoPedido) =>
    (await api.patch<ApiSuccess<Pedido>>(`/pedidos/${id}/estado`, { estado })).data.data,

  clima: (zonaId: number) => get<Clima>(`/clima/${zonaId}`),
  trazabilidad: (codigo: string) => get<TrazabilidadPublica>(`/trazabilidad/${codigo}`),
  qrUrl: (codigo: string) => `${api.defaults.baseURL}/trazabilidad/${codigo}/qr`,
};
