import { useState } from 'react';
import { api, getErrorMessage } from '../api/client';
import { agroApi } from '../api/agro';
import type { ApiSuccess } from '../types/auth';
import type { Indicadores } from '../types/agro';
import { useAsync } from '../hooks/useAsync';
import { Card } from '../components/agro';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { formatFecha, formatKg, formatSoles } from '../utils/format';

interface LogIntegracion {
  id: number;
  servicio: string;
  metodo: string;
  endpoint: string;
  codigo_http: number | null;
  exito: number;
  duracion_ms: number | null;
  created_at: string;
}

interface Resumen {
  totales: Record<'productores' | 'compradores' | 'lotes_activos' | 'pedidos', number> & {
    kg_disponibles: string;
    monto_comprometido: string;
  };
  integraciones: { servicio: string; llamadas: number; exitosas: string; ms_promedio: string }[];
}

const fetchData = async <T,>(url: string) => (await api.get<ApiSuccess<T>>(url)).data.data;

/** Panel admin: indicadores agro-logísticos + evidencia de integración de servicios. */
export default function AdminPage() {
  const [tab, setTab] = useState<'indicadores' | 'integraciones'>('indicadores');
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Panel de administración</h1>
        <div role="tablist" className="flex rounded-lg border border-slate-200 bg-white p-1 text-sm">
          {(['indicadores', 'integraciones'] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1.5 capitalize ${tab === t ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>
      {tab === 'indicadores' ? <TabIndicadores /> : <TabIntegraciones />}
    </section>
  );
}

function TabIndicadores() {
  const ind = useAsync(agroApi.indicadores);
  const [errorCsv, setErrorCsv] = useState<string | null>(null);
  const d = ind.data;

  async function descargar() {
    setErrorCsv(null);
    try {
      await agroApi.descargarCsv();
    } catch (err) {
      setErrorCsv(getErrorMessage(err));
    }
  }

  if (ind.loading) return <Spinner />;
  if (ind.error || !d) return <Alert message={ind.error} />;
  const k = d.kpi;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Ventas (kg)" value={formatKg(k.kgVendidos)} hint={formatSoles(k.montoTotal)} />
        <Kpi label="Tasa de aceptación" value={k.tasaAceptacionPct === null ? '—' : `${k.tasaAceptacionPct}%`} hint="aceptados / respondidos" />
        <Kpi label="Respuesta del productor" value={k.horasRespuesta === null ? '—' : `${k.horasRespuesta} h`} hint="pedido → aceptado/rechazado" />
        <Kpi label="Tiempo de entrega" value={k.horasEntrega === null ? '—' : `${k.horasEntrega} h`} hint="pedido → entregado" />
        <Kpi label="Rotación de inventario" value={k.rotacionInventarioPct === null ? '—' : `${k.rotacionInventarioPct}%`} hint="kg vendidos / publicados" />
        <Kpi label="Ticket promedio" value={k.ticketPromedio === null ? '—' : formatSoles(k.ticketPromedio)} hint="por pedido válido" />
      </div>

      <Card>
        <h2 className="mb-1 font-semibold">Kg pedidos por día (últimos {d.ventanaDias} días)</h2>
        <SerieDiaria serie={d.serie} />
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold">Ventas por zona de origen</h2>
          <Barras items={d.porZona.map((z) => ({ label: `${z.zona} (${z.provincia})`, valor: Number(z.kg), texto: `${formatKg(z.kg)} · ${formatSoles(z.monto)}` }))} />
        </Card>
        <Card>
          <h2 className="mb-1 font-semibold">Precio pactado vs. mayorista Lima</h2>
          <p className="mb-2 text-xs text-slate-500">Negativo = el comprador paga menos que en Lima (sin intermediarios ni flete largo).</p>
          <ul className="space-y-1 text-sm">
            {d.precioVsRef.map((p) => (
              <li key={p.producto} className="flex justify-between gap-2">
                <span>{p.producto}</span>
                <span className="text-slate-500">
                  {formatSoles(p.precio_promedio_kg)} vs {formatSoles(p.ref_precio_kg)}{' '}
                  <strong className={Number(p.diferencia_pct) <= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                    {Number(p.diferencia_pct) > 0 ? '+' : ''}
                    {p.diferencia_pct}%
                  </strong>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="overflow-x-auto">
        <h2 className="mb-1 font-semibold">Cobertura de inventario</h2>
        <p className="mb-2 text-xs text-slate-500">
          Demanda diaria = kg pedidos en {d.ventanaDias} días ÷ {d.ventanaDias}. Días de cobertura = disponible ÷ demanda diaria. Menos de 7 días →
          conviene que los productores publiquen más.
        </p>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500">
            <tr>
              <th className="py-1">Producto</th>
              <th className="py-1 text-right">Disponible</th>
              <th className="py-1 text-right">Demanda/día</th>
              <th className="py-1 text-right">Cobertura</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {d.cobertura.map((c) => {
              const dias = c.dias_cobertura === null ? null : Number(c.dias_cobertura);
              return (
                <tr key={c.producto}>
                  <td className="py-1">{c.producto}</td>
                  <td className="py-1 text-right">{formatKg(c.disponible_kg)}</td>
                  <td className="py-1 text-right">{formatKg(c.demanda_diaria_kg)}</td>
                  <td className={`py-1 text-right font-semibold ${dias !== null && dias < 7 ? 'text-red-600' : 'text-slate-700'}`}>
                    {dias === null ? 'sin demanda' : `${dias} días`}
                    {dias !== null && dias < 7 && ' ⚠'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <div className="space-y-2">
        <button type="button" onClick={descargar} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium">
          ⬇ Descargar reporte de ventas (CSV para Excel)
        </button>
        <Alert message={errorCsv} />
        <p className="text-xs text-slate-400">
          Los pedidos de los últimos 14 días del entorno demo son un historial simulado (datos ficticios) para ilustrar los indicadores.
        </p>
      </div>
    </div>
  );
}

function SerieDiaria({ serie }: { serie: Indicadores['serie'] }) {
  const max = Math.max(1, ...serie.map((s) => Number(s.kg)));
  return (
    <div className="flex h-40 items-end gap-1" role="img" aria-label="Gráfico de barras de kilos pedidos por día">
      {serie.map((s) => (
        <div key={s.dia} className="flex flex-1 flex-col items-center gap-1" title={`${formatFecha(s.dia)}: ${formatKg(s.kg)}, ${s.pedidos} pedidos`}>
          <span className="text-[10px] text-slate-500">{Math.round(Number(s.kg))}</span>
          <div className="w-full rounded-t bg-brand-500" style={{ height: `${(Number(s.kg) / max) * 100}px` }} />
          <span className="text-[10px] text-slate-400">{new Date(s.dia).getUTCDate()}</span>
        </div>
      ))}
    </div>
  );
}

function Barras({ items }: { items: { label: string; valor: number; texto: string }[] }) {
  const max = Math.max(1, ...items.map((i) => i.valor));
  return (
    <ul className="space-y-2 text-sm">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex justify-between gap-2">
            <span>{i.label}</span>
            <span className="text-slate-500">{i.texto}</span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${(i.valor / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function TabIntegraciones() {
  const resumen = useAsync(() => fetchData<Resumen>('/admin/resumen'));
  const logs = useAsync(() => fetchData<LogIntegracion[]>('/logs-integracion?limit=30'));
  const t = resumen.data?.totales;

  return (
    <div className="space-y-5">
      <Alert message={resumen.error ?? logs.error} />
      {t && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Kpi label="Productores" value={t.productores} />
          <Kpi label="Compradores" value={t.compradores} />
          <Kpi label="Lotes activos" value={t.lotes_activos} />
          <Kpi label="Kg en oferta" value={formatKg(t.kg_disponibles)} />
          <Kpi label="Pedidos" value={t.pedidos} />
          <Kpi label="Monto comprometido" value={formatSoles(t.monto_comprometido)} />
        </div>
      )}
      {resumen.data && (
        <Card>
          <h2 className="mb-2 font-semibold">Servicios externos integrados</h2>
          <ul className="space-y-1 text-sm">
            {resumen.data.integraciones.map((i) => (
              <li key={i.servicio} className="flex justify-between">
                <span className="font-mono">{i.servicio}</span>
                <span className="text-slate-500">
                  {i.exitosas}/{i.llamadas} OK · {i.ms_promedio} ms prom.
                </span>
              </li>
            ))}
            {resumen.data.integraciones.length === 0 && <li className="text-slate-500">Sin llamadas registradas todavía.</li>}
          </ul>
        </Card>
      )}
      <div>
        <h2 className="mb-2 font-semibold">Log de integración (logs_integracion)</h2>
        <ul className="space-y-2">
          {logs.data?.map((log) => (
            <li key={log.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold">
                  {log.metodo} <span className={log.exito ? 'text-emerald-600' : 'text-red-600'}>{log.codigo_http ?? 'ERR'}</span>
                </span>
                <span className="text-xs text-slate-400">{formatFecha(log.created_at, true)}</span>
              </div>
              <p className="mt-1 truncate text-slate-600" title={log.endpoint}>
                {log.endpoint}
              </p>
              <p className="text-xs text-slate-400">
                {log.servicio} · {log.duracion_ms ?? '–'} ms
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </Card>
  );
}
