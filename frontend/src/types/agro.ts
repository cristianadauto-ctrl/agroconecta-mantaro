// mysql2 devuelve DECIMAL como string: usar Number() al operar.
type Decimal = string | number;

export interface Zona {
  id: number;
  nombre: string;
  provincia: string;
  altitud_m: number | null;
}

export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  ref_precio_kg: Decimal | null;
  ref_precio_kg_7d: Decimal | null;
  ref_fecha: string | null;
}

export interface PrecioReferencia {
  id: number;
  producto: string;
  categoria: string;
  producto_fuente: string;
  mercado: string;
  fecha: string;
  unidad_medida: string;
  equiv_kg: Decimal;
  precio_unidad: Decimal;
  precio_kg: Decimal;
  precio_kg_7d: Decimal | null;
  fuente: string;
}

export type EstadoLote = 'activo' | 'pausado' | 'agotado';

export interface Lote {
  id: number;
  codigo_trazabilidad: string;
  variedad: string | null;
  cantidad_kg: Decimal;
  disponible_kg: Decimal;
  precio_kg: Decimal;
  fecha_cosecha: string;
  descripcion: string | null;
  estado: EstadoLote;
  producto_id: number;
  producto: string;
  categoria: string;
  zona_id: number;
  zona: string;
  provincia: string;
  productor_id: number;
  productor: string;
  ref_precio_kg: Decimal | null;
}

export type EstadoPedido = 'pendiente' | 'aceptado' | 'rechazado' | 'cancelado' | 'despachado' | 'entregado';

export interface PedidoItem {
  lote_id: number;
  cantidad_kg: Decimal;
  precio_kg: Decimal;
  subtotal: Decimal;
  codigo_trazabilidad: string;
  producto: string;
  zona: string;
}

export interface Pedido {
  id: number;
  estado: EstadoPedido;
  total: Decimal;
  nota: string | null;
  created_at: string;
  comprador_id: number;
  comprador: string;
  productor_id: number;
  productor: string;
  items: PedidoItem[];
}

export interface DiaClima {
  fecha: string;
  min: number;
  max: number;
  lluviaMm: number;
  helada: { nivel: 'alto' | 'moderado' | 'bajo'; mensaje: string };
}

export type Clima =
  | {
      disponible: true;
      zona: { id: number; nombre: string; provincia: string; altitudM: number };
      actual: { temperatura: number; humedad: number; lluviaMm: number; hora: string };
      dias: DiaClima[];
      alerta: DiaClima;
      fuente: string;
    }
  | { disponible: false; zona: { id: number; nombre: string }; mensaje: string };

export interface TrazabilidadPublica {
  codigo_trazabilidad: string;
  variedad: string | null;
  cantidad_kg: Decimal;
  fecha_cosecha: string;
  estado: EstadoLote;
  producto: string;
  categoria: string;
  zona: string;
  provincia: string;
  altitud_m: number | null;
  latitud: Decimal;
  longitud: Decimal;
  productor: string;
  eventos: { tipo: string; descripcion: string; created_at: string }[];
}

// ---- Simulador de canales de venta ----
export interface Supuestos {
  tarifaTonKm: number;
  mermaPct: number;
  comisionPct: number;
  factorAcopiador: number;
}

export interface SimulacionInput {
  productoId: number;
  zonaId: number;
  cantidadKg: number;
  precioDirecto: number;
  precioAcopiador?: number;
  tarifaTonKm?: number;
  mermaPct?: number;
  comisionPct?: number;
}

export type CanalId = 'acopiador' | 'agroconecta' | 'lima';

export interface CanalResultado {
  canal: CanalId;
  nombre: string;
  bruto: number;
  costos: number;
  neto: number;
  netoPorKg: number;
}

export interface Ruta {
  destino: string;
  km: number;
  horas: number;
  fuente: string;
  estimada: boolean;
}

export interface Simulacion {
  entrada: { producto: string; zona: string; cantidadKg: number; precioDirecto: number; precioAcopiador: number };
  supuestos: { tarifaTonKm: number; mermaPct: number; comisionPct: number; acopiadorEstimado: boolean };
  rutas: { huancayo: Ruta; lima: Ruta };
  referencia: { precioHoyKg: number; precio7dKg: number; fecha: string; fuente: string };
  escenarios: {
    escenario: 'pesimista' | 'base' | 'optimista';
    precioLimaKg: number;
    canales: CanalResultado[];
    mejorCanal: CanalId;
    precioEquilibrioDirecto: number;
  }[];
  indicadores: { gananciaVsAcopiador: number; gananciaVsAcopiadorPct: number | null; margenSobreReferenciaPct: number };
  decision: string;
}

// ---- Indicadores del panel admin ----
type Num = string | number;
export interface Indicadores {
  ventanaDias: number;
  kpi: {
    tasaAceptacionPct: number | null;
    rotacionInventarioPct: number | null;
    ticketPromedio: number | null;
    horasRespuesta: number | null;
    horasEntrega: number | null;
    kgVendidos: number;
    montoTotal: number;
  };
  serie: { dia: string; pedidos: number; kg: Num; monto: Num }[];
  porZona: { zona: string; provincia: string; kg: Num; monto: Num }[];
  precioVsRef: { producto: string; precio_promedio_kg: Num; ref_precio_kg: Num; diferencia_pct: Num; kg: Num }[];
  cobertura: { producto: string; disponible_kg: Num; demanda_diaria_kg: Num; dias_cobertura: Num | null }[];
}
