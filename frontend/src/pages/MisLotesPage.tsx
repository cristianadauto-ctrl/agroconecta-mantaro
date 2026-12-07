import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { agroApi } from '../api/agro';
import { getErrorMessage } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import type { Lote } from '../types/agro';
import { Card, EstadoBadge, PrecioReferencia, Select } from '../components/agro';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import { formatFecha, formatKg, formatSoles, hoyISO } from '../utils/format';

export default function MisLotesPage() {
  const lotes = useAsync(agroApi.misLotes);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [qr, setQr] = useState<Lote | null>(null);

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Mis lotes</h1>
        <button
          type="button"
          onClick={() => setMostrarForm((v) => !v)}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white"
        >
          {mostrarForm ? 'Cerrar' : '+ Publicar lote'}
        </button>
      </header>

      {mostrarForm && (
        <NuevoLoteForm
          onCreado={(lote) => {
            setMostrarForm(false);
            setQr(lote);
            void lotes.reload();
          }}
        />
      )}

      <Alert message={lotes.error} />
      {lotes.loading && <Spinner />}
      {lotes.data?.length === 0 && <p className="text-slate-500">Aún no publicas lotes.</p>}

      <ul className="space-y-3">
        {lotes.data?.map((lote) => (
          <li key={lote.id}>
            <LoteItem lote={lote} onQr={() => setQr(lote)} onCambio={lotes.reload} />
          </li>
        ))}
      </ul>

      {qr && <QrModal lote={qr} onClose={() => setQr(null)} />}
    </section>
  );
}

function LoteItem({ lote, onQr, onCambio }: { lote: Lote; onQr: () => void; onCambio: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const vendido = Number(lote.cantidad_kg) - Number(lote.disponible_kg);

  async function alternar() {
    setError(null);
    try {
      await agroApi.estadoLote(lote.id, lote.estado === 'activo' ? 'pausado' : 'activo');
      onCambio();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Card className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">
            {lote.producto} {lote.variedad && <span className="font-normal text-slate-500">· {lote.variedad}</span>}
          </h2>
          <p className="text-sm text-slate-500">
            📍 {lote.zona} · Cosecha {formatFecha(lote.fecha_cosecha)} · {formatSoles(lote.precio_kg)}/kg
          </p>
        </div>
        <EstadoBadge estado={lote.estado} />
      </div>
      <PrecioReferencia precio={lote.precio_kg} referencia={lote.ref_precio_kg} />
      <div className="h-2 overflow-hidden rounded-full bg-slate-100" title="Vendido / total">
        <div className="h-full bg-brand-500" style={{ width: `${(vendido / Number(lote.cantidad_kg)) * 100}%` }} />
      </div>
      <p className="text-xs text-slate-500">
        Disponible {formatKg(lote.disponible_kg)} de {formatKg(lote.cantidad_kg)}
      </p>
      <div className="flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={onQr} className="rounded-lg border border-slate-300 px-3 py-1.5">
          Ver QR
        </button>
        <Link to={`/t/${lote.codigo_trazabilidad}`} className="rounded-lg border border-slate-300 px-3 py-1.5">
          Trazabilidad
        </Link>
        {lote.estado !== 'agotado' && (
          <button type="button" onClick={alternar} className="rounded-lg border border-slate-300 px-3 py-1.5">
            {lote.estado === 'activo' ? 'Pausar' : 'Reactivar'}
          </button>
        )}
      </div>
      <Alert message={error} />
    </Card>
  );
}

function NuevoLoteForm({ onCreado }: { onCreado: (lote: Lote) => void }) {
  const productos = useAsync(agroApi.productos);
  const zonas = useAsync(agroApi.zonas);
  const [productoId, setProductoId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const referencia = useMemo(
    () => productos.data?.find((p) => p.id === Number(productoId)),
    [productos.data, productoId],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setError(null);
    setLoading(true);
    try {
      const lote = await agroApi.crearLote({
        productoId: Number(f.get('productoId')),
        zonaId: Number(f.get('zonaId')),
        variedad: String(f.get('variedad') ?? ''),
        cantidadKg: Number(f.get('cantidadKg')),
        precioKg: Number(f.get('precioKg')),
        fechaCosecha: String(f.get('fechaCosecha')),
        descripcion: String(f.get('descripcion') ?? ''),
      });
      onCreado(lote);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
        <Select label="Producto" name="productoId" required value={productoId} onChange={setProductoId}>
          <option value="">Selecciona…</option>
          {productos.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </Select>
        <Select label="Zona de cosecha" name="zonaId" required>
          {zonas.data?.map((z) => (
            <option key={z.id} value={z.id}>
              {z.nombre} ({z.provincia})
            </option>
          ))}
        </Select>
        <FormField label="Variedad (opcional)" name="variedad" placeholder="Ej. Yungay, Huayro" />
        <FormField label="Fecha de cosecha" name="fechaCosecha" type="date" max={hoyISO()} defaultValue={hoyISO()} required />
        <FormField label="Cantidad (kg)" name="cantidadKg" type="number" min="1" step="0.5" required />
        <div>
          <FormField label="Precio por kg (S/)" name="precioKg" type="number" min="0.1" step="0.01" required />
          {referencia?.ref_precio_kg && (
            <p className="mt-1 text-xs text-slate-500">
              Referencia mayorista Lima (MIDAGRI-SISAP, {formatFecha(referencia.ref_fecha!)}):{' '}
              <strong>{formatSoles(referencia.ref_precio_kg)}/kg</strong>
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <FormField label="Descripción (opcional)" name="descripcion" maxLength={255} />
        </div>
        <div className="sm:col-span-2 space-y-2">
          <Alert message={error} />
          <Button type="submit" loading={loading}>
            Publicar lote
          </Button>
        </div>
      </form>
    </Card>
  );
}

function QrModal({ lote, onClose }: { lote: Lote; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 text-center" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-semibold">{lote.producto}</h2>
        <p className="text-sm text-slate-500">Código {lote.codigo_trazabilidad}</p>
        <img src={agroApi.qrUrl(lote.codigo_trazabilidad)} alt={`QR del lote ${lote.codigo_trazabilidad}`} className="mx-auto my-3 w-56" />
        <p className="text-xs text-slate-500">Imprímelo y pégalo en los sacos: el consumidor verá el origen al escanearlo.</p>
        <div className="mt-4 flex gap-2">
          <a
            href={agroApi.qrUrl(lote.codigo_trazabilidad)}
            download={`qr-${lote.codigo_trazabilidad}.png`}
            className="flex-1 rounded-lg border border-slate-300 py-2 text-sm"
          >
            Descargar
          </a>
          <button type="button" onClick={onClose} className="flex-1 rounded-lg bg-brand-600 py-2 text-sm text-white">
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
