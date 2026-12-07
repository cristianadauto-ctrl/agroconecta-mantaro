import { api } from '../api/client';
import type { ApiSuccess } from '../types/auth';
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
  porEstado: { estado: string; cantidad: number }[];
  porProducto: { producto: string; kg: string; monto: string }[];
  integraciones: { servicio: string; llamadas: number; exitosas: string; ms_promedio: string }[];
}

const fetchData = async <T,>(url: string) => (await api.get<ApiSuccess<T>>(url)).data.data;

/** Panel admin: indicadores + evidencia de integración de servicios (logs_integracion). */
export default function AdminPage() {
  const resumen = useAsync(() => fetchData<Resumen>('/admin/resumen'));
  const logs = useAsync(() => fetchData<LogIntegracion[]>('/logs-integracion?limit=30'));
  const t = resumen.data?.totales;

  return (
    <section className="space-y-5">
      <h1 className="text-2xl font-bold">Panel de administración</h1>
      <Alert message={resumen.error ?? logs.error} />
      {resumen.loading && <Spinner />}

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
        <div className="grid gap-3 md:grid-cols-2">
          <Card>
            <h2 className="mb-2 font-semibold">Producto más pedido</h2>
            {resumen.data.porProducto.length === 0 && <p className="text-sm text-slate-500">Sin pedidos aún.</p>}
            <ul className="space-y-2 text-sm">
              {resumen.data.porProducto.map((p) => {
                const max = Number(resumen.data!.porProducto[0].kg);
                return (
                  <li key={p.producto}>
                    <div className="flex justify-between">
                      <span>{p.producto}</span>
                      <span className="text-slate-500">
                        {formatKg(p.kg)} · {formatSoles(p.monto)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand-500" style={{ width: `${(Number(p.kg) / max) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card>
            <h2 className="mb-2 font-semibold">Integraciones externas</h2>
            <ul className="space-y-1 text-sm">
              {resumen.data.integraciones.map((i) => (
                <li key={i.servicio} className="flex justify-between">
                  <span className="font-mono">{i.servicio}</span>
                  <span className="text-slate-500">
                    {i.exitosas}/{i.llamadas} OK · {i.ms_promedio} ms prom.
                  </span>
                </li>
              ))}
              {resumen.data.integraciones.length === 0 && <li className="text-slate-500">Sin llamadas registradas.</li>}
            </ul>
          </Card>
        </div>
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
    </section>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </Card>
  );
}
