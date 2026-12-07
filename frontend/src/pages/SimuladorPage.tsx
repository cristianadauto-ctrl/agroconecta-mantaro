import { useState, type FormEvent } from 'react';
import { agroApi } from '../api/agro';
import { getErrorMessage } from '../api/client';
import { useAsync } from '../hooks/useAsync';
import type { CanalId, Simulacion } from '../types/agro';
import { Card, Select } from '../components/agro';
import Alert from '../components/Alert';
import Button from '../components/Button';
import FormField from '../components/FormField';
import { formatFecha, formatSoles } from '../utils/format';

const COLOR: Record<CanalId, string> = { acopiador: 'bg-slate-400', agroconecta: 'bg-brand-600', lima: 'bg-amber-500' };

/**
 * Simulador de canales de venta: modelo cuantitativo que compara el ingreso neto de
 * vender al acopiador, vender directo por AgroConecta o llevar la carga a Lima.
 */
export default function SimuladorPage() {
  const productos = useAsync(agroApi.productos);
  const zonas = useAsync(agroApi.zonas);
  const supuestos = useAsync(agroApi.supuestos);
  const [resultado, setResultado] = useState<Simulacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verSupuestos, setVerSupuestos] = useState(false);

  async function simular(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const num = (k: string) => (f.get(k) === null || f.get(k) === '' ? undefined : Number(f.get(k)));
    setError(null);
    setLoading(true);
    try {
      setResultado(
        await agroApi.simular({
          productoId: Number(f.get('productoId')),
          zonaId: Number(f.get('zonaId')),
          cantidadKg: Number(f.get('cantidadKg')),
          precioDirecto: Number(f.get('precioDirecto')),
          precioAcopiador: num('precioAcopiador'),
          tarifaTonKm: num('tarifaTonKm'),
          mermaPct: num('mermaPct'),
          comisionPct: num('comisionPct'),
        }),
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Simulador: ¿dónde me conviene vender?</h1>
        <p className="text-sm text-slate-500">
          Compara tu ingreso neto vendiendo al acopiador, directo por AgroConecta o llevando tu carga a Lima, con precios oficiales
          MIDAGRI y distancias reales por carretera.
        </p>
      </header>

      <Card>
        <form onSubmit={simular} className="grid gap-3 sm:grid-cols-2">
          <Select
            key={`p-${productos.data?.length ?? 0}`}
            label="Producto"
            name="productoId"
            required
            defaultValue={productos.data?.find((p) => p.nombre === 'Papa Yungay')?.id}
          >
            {productos.data
              ?.filter((p) => p.ref_precio_kg)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} (ref. {formatSoles(p.ref_precio_kg)}/kg)
                </option>
              ))}
          </Select>
          <Select
            key={`z-${zonas.data?.length ?? 0}`}
            label="Zona de cosecha"
            name="zonaId"
            required
            defaultValue={zonas.data?.find((z) => z.nombre === 'Sicaya')?.id}
          >
            {zonas.data?.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre} ({z.provincia})
              </option>
            ))}
          </Select>
          <FormField label="Cantidad a vender (kg)" name="cantidadKg" type="number" min="1" defaultValue={1000} required />
          <FormField label="Mi precio en AgroConecta (S/ por kg)" name="precioDirecto" type="number" step="0.01" min="0.1" defaultValue={2.1} required />
          <FormField
            label="Precio que ofrece el acopiador (S/ por kg, opcional)"
            name="precioAcopiador"
            type="number"
            step="0.01"
            min="0"
            placeholder="Si lo dejas vacío se estima"
          />
          <div className="flex items-end">
            <button type="button" className="text-sm text-brand-700 underline" onClick={() => setVerSupuestos((v) => !v)}>
              {verSupuestos ? 'Ocultar supuestos' : 'Ajustar supuestos (flete, merma, comisión)'}
            </button>
          </div>
          {verSupuestos && supuestos.data && (
            <div className="grid gap-3 sm:col-span-2 sm:grid-cols-3">
              <FormField label="Flete (S/ por t·km)" name="tarifaTonKm" type="number" step="0.01" min="0" defaultValue={supuestos.data.tarifaTonKm} />
              <FormField label="Merma a Lima (%)" name="mermaPct" type="number" step="0.5" min="0" max="50" defaultValue={supuestos.data.mermaPct} />
              <FormField label="Comisión mayorista (%)" name="comisionPct" type="number" step="0.5" min="0" max="50" defaultValue={supuestos.data.comisionPct} />
            </div>
          )}
          <div className="space-y-2 sm:col-span-2">
            <Alert message={error} />
            <Button type="submit" loading={loading}>
              Calcular
            </Button>
          </div>
        </form>
      </Card>

      {resultado && <Resultado r={resultado} />}
    </section>
  );
}

function Resultado({ r }: { r: Simulacion }) {
  const base = r.escenarios.find((e) => e.escenario === 'base')!;
  const max = Math.max(...r.escenarios.flatMap((e) => e.canales.map((c) => c.neto)));

  return (
    <div className="space-y-4">
      <Card className="border-brand-200 bg-brand-50">
        <p className="text-sm font-semibold text-brand-800">Recomendación</p>
        <p className="text-brand-900">{r.decision}</p>
        <p className="mt-2 text-sm text-brand-800">
          Frente al acopiador {r.indicadores.gananciaVsAcopiador >= 0 ? 'ganas' : 'pierdes'}{' '}
          <strong>{formatSoles(Math.abs(r.indicadores.gananciaVsAcopiador))}</strong>
          {r.indicadores.gananciaVsAcopiadorPct !== null && ` (${r.indicadores.gananciaVsAcopiadorPct > 0 ? '+' : ''}${r.indicadores.gananciaVsAcopiadorPct}%)`} en el
          escenario base.
        </p>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="text-sm">
          <p className="font-semibold">🚚 Distancias por carretera</p>
          <p>
            {r.entrada.zona} → {r.rutas.huancayo.destino}: <strong>{r.rutas.huancayo.km} km</strong> ({r.rutas.huancayo.horas} h)
          </p>
          <p>
            {r.entrada.zona} → {r.rutas.lima.destino}: <strong>{r.rutas.lima.km} km</strong> ({r.rutas.lima.horas} h)
          </p>
          <p className="mt-1 text-xs text-slate-400">Fuente: {r.rutas.lima.fuente}</p>
        </Card>
        <Card className="text-sm">
          <p className="font-semibold">📊 Precio mayorista Lima (MIDAGRI-SISAP)</p>
          <p>
            Hoy {formatSoles(r.referencia.precioHoyKg)}/kg · Prom. 7 días {formatSoles(r.referencia.precio7dKg)}/kg
          </p>
          <p className="mt-1 text-xs text-slate-400">Boletín del {formatFecha(r.referencia.fecha)}</p>
        </Card>
      </div>

      <Card>
        <h2 className="mb-3 font-semibold">Ingreso neto por canal y escenario</h2>
        <div className="space-y-4">
          {r.escenarios.map((e) => (
            <div key={e.escenario}>
              <p className="mb-1 text-sm">
                <span className="font-medium capitalize">{e.escenario}</span>{' '}
                <span className="text-slate-500">(Lima a {formatSoles(e.precioLimaKg)}/kg)</span>
              </p>
              <ul className="space-y-1">
                {e.canales.map((c) => (
                  <li key={c.canal} className="grid grid-cols-[7rem_1fr_6rem] items-center gap-2 text-xs sm:grid-cols-[11rem_1fr_7rem]">
                    <span className="truncate" title={c.nombre}>
                      {c.nombre.split(' (')[0]}
                    </span>
                    <span className="h-3 rounded bg-slate-100">
                      <span
                        className={`block h-full rounded ${COLOR[c.canal]} ${e.mejorCanal === c.canal ? 'ring-2 ring-offset-1 ring-brand-300' : ''}`}
                        style={{ width: `${Math.max(0, (c.neto / max) * 100)}%` }}
                      />
                    </span>
                    <span className={`text-right ${e.mejorCanal === c.canal ? 'font-bold' : ''}`}>{formatSoles(c.neto)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <h2 className="mb-2 font-semibold">Detalle del escenario base</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="py-1">Canal</th>
              <th className="py-1 text-right">Ingreso bruto</th>
              <th className="py-1 text-right">Costos</th>
              <th className="py-1 text-right">Neto</th>
              <th className="py-1 text-right">Neto/kg</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {base.canales.map((c) => (
              <tr key={c.canal}>
                <td className="py-1">{c.nombre}</td>
                <td className="py-1 text-right">{formatSoles(c.bruto)}</td>
                <td className="py-1 text-right">{formatSoles(c.costos)}</td>
                <td className="py-1 text-right font-semibold">{formatSoles(c.neto)}</td>
                <td className="py-1 text-right">{formatSoles(c.netoPorKg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">
          Precio de equilibrio en AgroConecta: <strong>{formatSoles(base.precioEquilibrioDirecto)}/kg</strong> (pesimista{' '}
          {formatSoles(r.escenarios[0].precioEquilibrioDirecto)}, optimista {formatSoles(r.escenarios[2].precioEquilibrioDirecto)}).
        </p>
      </Card>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
        <summary className="cursor-pointer font-semibold">¿Cómo se calcula? (modelo y supuestos)</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-600">
          <li>Acopiador: Q × Pa (recoge en chacra, sin flete). {r.supuestos.acopiadorEstimado && `Pa estimado = 45% del precio de Lima (${formatSoles(r.entrada.precioAcopiador)}/kg).`}</li>
          <li>AgroConecta: Q × Pd − flete a Huancayo.</li>
          <li>Lima: Q × (1 − merma) × PL × (1 − comisión) − flete a Lima.</li>
          <li>Flete = (Q / 1000) × tarifa × km. Tarifa {formatSoles(r.supuestos.tarifaTonKm)} por t·km, merma {r.supuestos.mermaPct}%, comisión {r.supuestos.comisionPct}%.</li>
          <li>Escenarios de PL con datos reales: pesimista = mín(hoy, prom. 7 días), base = promedio, optimista = máx.</li>
          <li>Los supuestos de flete, merma y comisión son referenciales: valídalos con transportistas y comerciantes de tu zona.</li>
        </ul>
      </details>
    </div>
  );
}
