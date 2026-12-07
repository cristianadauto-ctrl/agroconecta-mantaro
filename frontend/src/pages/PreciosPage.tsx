import { agroApi } from '../api/agro';
import { useAsync } from '../hooks/useAsync';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { formatFecha, formatSoles } from '../utils/format';

export default function PreciosPage() {
  const precios = useAsync(agroApi.precios);
  const primero = precios.data?.[0];

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Precios de referencia</h1>
        <p className="text-sm text-slate-500">
          Precios mayoristas oficiales del {primero ? formatFecha(primero.fecha) : '…'} en el {primero?.mercado ?? 'GMML'}. Úsalos
          como referencia para fijar tu precio: el precio en chacra suele ser menor por el costo de transporte e intermediación.
        </p>
      </header>
      <Alert message={precios.error} />
      {precios.loading && <Spinner />}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2">Producto</th>
              <th className="px-3 py-2">Unidad (boletín)</th>
              <th className="px-3 py-2 text-right">S/ por kg</th>
              <th className="px-3 py-2 text-right">Prom. 7 días</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {precios.data?.map((p) => {
              const sube = p.precio_kg_7d !== null && Number(p.precio_kg) > Number(p.precio_kg_7d);
              return (
                <tr key={p.id}>
                  <td className="px-3 py-2">
                    <p className="font-medium">{p.producto}</p>
                    <p className="text-xs text-slate-400">{p.categoria}</p>
                  </td>
                  <td className="px-3 py-2 text-slate-500">
                    {formatSoles(p.precio_unidad)} / {p.unidad_medida.toLowerCase()} ({Number(p.equiv_kg)} kg)
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">
                    {formatSoles(p.precio_kg)} <span className={sube ? 'text-amber-600' : 'text-emerald-600'}>{sube ? '▲' : '▼'}</span>
                  </td>
                  <td className="px-3 py-2 text-right text-slate-500">{p.precio_kg_7d ? formatSoles(p.precio_kg_7d) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {primero && (
        <p className="text-xs text-slate-400">
          Fuente: {primero.fuente}. Fuente primaria: EMMSA. precio por kg = precio por unidad ÷ equivalencia en kg del boletín.
        </p>
      )}
    </section>
  );
}
