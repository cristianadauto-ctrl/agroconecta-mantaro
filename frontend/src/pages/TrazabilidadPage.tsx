import { Link, useParams } from 'react-router-dom';
import { agroApi } from '../api/agro';
import { useAsync } from '../hooks/useAsync';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { formatFecha, formatKg } from '../utils/format';

const ICONOS: Record<string, string> = {
  cosecha: '🌱',
  publicado: '📢',
  pedido: '🛒',
  aceptado: '🤝',
  rechazado: '✖',
  cancelado: '✖',
  despachado: '🚚',
  entregado: '✅',
};

/** Página PÚBLICA (sin login) que abre el consumidor al escanear el QR. */
export default function TrazabilidadPage() {
  const { codigo = '' } = useParams();
  const traza = useAsync(() => agroApi.trazabilidad(codigo), [codigo]);
  const lote = traza.data;

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="bg-brand-700 px-4 py-5 text-white">
        <div className="mx-auto max-w-lg">
          <p className="text-xs uppercase tracking-wider text-brand-100">AgroConecta Mantaro · Trazabilidad</p>
          <h1 className="text-xl font-bold">{lote ? `${lote.producto}${lote.variedad ? ` · ${lote.variedad}` : ''}` : 'Verificar origen'}</h1>
          <p className="font-mono text-sm text-brand-100">{codigo.toUpperCase()}</p>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-4 px-4 py-5">
        {traza.loading && <Spinner />}
        <Alert message={traza.error} />

        {lote && (
          <>
            <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
              <Dato label="Productor" value={lote.productor} />
              <Dato label="Origen" value={`${lote.zona}, ${lote.provincia} — Junín`} />
              <Dato label="Altitud" value={lote.altitud_m ? `${lote.altitud_m} m s. n. m.` : '—'} />
              <Dato label="Fecha de cosecha" value={formatFecha(lote.fecha_cosecha)} />
              <Dato label="Lote" value={formatKg(lote.cantidad_kg)} />
              <Dato label="Categoría" value={lote.categoria} />
            </dl>

            <a
              href={`https://www.openstreetmap.org/?mlat=${lote.latitud}&mlon=${lote.longitud}#map=12/${lote.latitud}/${lote.longitud}`}
              target="_blank"
              rel="noreferrer"
              className="block rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-brand-700"
            >
              🗺 Ver zona de origen en OpenStreetMap
            </a>

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="mb-3 font-semibold">Recorrido del lote</h2>
              <ol className="relative space-y-4 border-l-2 border-brand-100 pl-5">
                {lote.eventos.map((e, i) => (
                  <li key={i}>
                    <span className="absolute -left-3 flex size-6 items-center justify-center rounded-full bg-white text-sm">
                      {ICONOS[e.tipo] ?? '•'}
                    </span>
                    <p className="text-sm font-medium capitalize">{e.tipo}</p>
                    <p className="text-sm text-slate-600">{e.descripcion}</p>
                    <p className="text-xs text-slate-400">{formatFecha(e.created_at, true)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}

        <p className="text-center text-xs text-slate-400">
          <Link to="/" className="underline">
            AgroConecta Mantaro
          </Link>{' '}
          — conectando productores del Valle del Mantaro con sus compradores.
        </p>
      </main>
    </div>
  );
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
