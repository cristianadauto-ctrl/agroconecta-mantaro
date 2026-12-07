import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { agroApi } from '../api/agro';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import type { Lote } from '../types/agro';
import { Card, PrecioReferencia, Select } from '../components/agro';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Spinner from '../components/Spinner';
import { formatFecha, formatKg, formatSoles } from '../utils/format';

export default function CatalogoPage() {
  const [productoId, setProductoId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const productos = useAsync(agroApi.productos);
  const zonas = useAsync(agroApi.zonas);
  const lotes = useAsync(
    () => agroApi.lotes({ productoId: Number(productoId) || undefined, zonaId: Number(zonaId) || undefined }),
    [productoId, zonaId],
  );

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Oferta del Valle del Mantaro</h1>
        <p className="text-sm text-slate-500">Compra directo al productor. Cada lote tiene código de trazabilidad.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Producto" value={productoId} onChange={setProductoId}>
          <option value="">Todos</option>
          {productos.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </Select>
        <Select label="Zona" value={zonaId} onChange={setZonaId}>
          <option value="">Todas</option>
          {zonas.data?.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre} ({z.provincia})
            </option>
          ))}
        </Select>
      </div>

      <Alert message={lotes.error} />
      {lotes.loading && <Spinner />}
      {lotes.data?.length === 0 && <p className="text-slate-500">No hay lotes disponibles con esos filtros.</p>}

      <ul className="grid gap-3 md:grid-cols-2">
        {lotes.data?.map((lote) => (
          <li key={lote.id}>
            <LoteCard lote={lote} onPedido={lotes.reload} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LoteCard({ lote, onPedido }: { lote: Lote; onPedido: () => void }) {
  const { hasRole } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cantidad, setCantidad] = useState('');
  const total = Number(cantidad) * Number(lote.precio_kg);

  async function pedir(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const pedido = await agroApi.crearPedido(lote.id, Number(cantidad));
      setMensaje(`Pedido #${pedido.id} enviado al productor`);
      setCantidad('');
      onPedido();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">
            {lote.producto} {lote.variedad && <span className="font-normal text-slate-500">· {lote.variedad}</span>}
          </h2>
          <p className="text-sm text-slate-500">
            📍 {lote.zona}, {lote.provincia} · 👨‍🌾 {lote.productor}
          </p>
        </div>
        <p className="text-right">
          <span className="text-lg font-bold text-brand-700">{formatSoles(lote.precio_kg)}</span>
          <span className="block text-xs text-slate-400">por kg</span>
        </p>
      </div>
      <PrecioReferencia precio={lote.precio_kg} referencia={lote.ref_precio_kg} />
      <p className="text-sm">
        Disponible: <strong>{formatKg(lote.disponible_kg)}</strong> · Cosecha {formatFecha(lote.fecha_cosecha)} ·{' '}
        <Link to={`/t/${lote.codigo_trazabilidad}`} className="text-brand-700 underline">
          {lote.codigo_trazabilidad}
        </Link>
      </p>

      {hasRole('comprador') && (
        <form onSubmit={pedir} className="flex flex-wrap items-end gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-slate-500">Cantidad (kg)</span>
            <input
              type="number"
              min="1"
              step="0.5"
              max={Number(lote.disponible_kg)}
              required
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <Button type="submit" loading={loading} className="w-auto! flex-1">
            Pedir {total > 0 ? formatSoles(total) : ''}
          </Button>
        </form>
      )}
      <Alert message={error} />
      {mensaje && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{mensaje}</p>}
    </Card>
  );
}
