import { useState } from 'react';
import { Link } from 'react-router-dom';
import { agroApi } from '../api/agro';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import type { EstadoPedido, Pedido } from '../types/agro';
import { Card, EstadoBadge } from '../components/agro';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { formatFecha, formatKg, formatSoles } from '../utils/format';

/** Acciones disponibles según rol y estado (espejo de la máquina de estados del backend). */
const ACCIONES: Record<'productor' | 'comprador', Partial<Record<EstadoPedido, { estado: EstadoPedido; label: string; primaria?: boolean }[]>>> = {
  productor: {
    pendiente: [
      { estado: 'aceptado', label: 'Aceptar', primaria: true },
      { estado: 'rechazado', label: 'Rechazar' },
    ],
    aceptado: [{ estado: 'despachado', label: 'Marcar despachado', primaria: true }],
  },
  comprador: {
    pendiente: [{ estado: 'cancelado', label: 'Cancelar' }],
    despachado: [{ estado: 'entregado', label: 'Confirmar recepción', primaria: true }],
  },
};

export default function PedidosPage() {
  const pedidos = useAsync(agroApi.pedidos);
  const { user } = useAuth();

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">{user?.rol === 'productor' ? 'Pedidos recibidos' : 'Mis pedidos'}</h1>
      <Alert message={pedidos.error} />
      {pedidos.loading && <Spinner />}
      {pedidos.data?.length === 0 && (
        <p className="text-slate-500">
          No hay pedidos todavía.{' '}
          {user?.rol === 'comprador' && (
            <Link to="/catalogo" className="text-brand-700 underline">
              Ver oferta
            </Link>
          )}
        </p>
      )}
      <ul className="space-y-3">
        {pedidos.data?.map((p) => (
          <li key={p.id}>
            <PedidoCard pedido={p} onCambio={pedidos.reload} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PedidoCard({ pedido, onCambio }: { pedido: Pedido; onCambio: () => void }) {
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const rol = user?.rol === 'productor' || user?.rol === 'comprador' ? user.rol : null;
  const acciones = rol ? (ACCIONES[rol][pedido.estado] ?? []) : [];

  async function cambiar(estado: EstadoPedido) {
    setError(null);
    setCargando(true);
    try {
      await agroApi.estadoPedido(pedido.id, estado);
      onCambio();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <Card className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">Pedido #{pedido.id}</p>
        <EstadoBadge estado={pedido.estado} />
      </div>
      <p className="text-sm text-slate-500">
        {rol === 'productor' ? `Comprador: ${pedido.comprador}` : `Productor: ${pedido.productor}`} ·{' '}
        {formatFecha(pedido.created_at, true)}
      </p>
      <ul className="divide-y divide-slate-100 text-sm">
        {pedido.items.map((item) => (
          <li key={item.lote_id} className="flex justify-between gap-2 py-1">
            <span>
              {item.producto} ({item.zona}) · {formatKg(item.cantidad_kg)} ×{' '}
              {formatSoles(item.precio_kg)}{' '}
              <Link to={`/t/${item.codigo_trazabilidad}`} className="text-xs text-brand-700 underline">
                {item.codigo_trazabilidad}
              </Link>
            </span>
            <span className="font-medium">{formatSoles(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      <p className="text-right font-bold">Total {formatSoles(pedido.total)}</p>
      {acciones.length > 0 && (
        <div className="flex gap-2">
          {acciones.map((a) => (
            <button
              key={a.estado}
              type="button"
              disabled={cargando}
              onClick={() => cambiar(a.estado)}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-60 ${
                a.primaria ? 'bg-brand-600 text-white' : 'border border-slate-300 text-slate-700'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      )}
      <Alert message={error} />
    </Card>
  );
}
