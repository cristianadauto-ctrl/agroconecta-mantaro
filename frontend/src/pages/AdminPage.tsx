import { useEffect, useState } from 'react';
import { api, getErrorMessage } from '../api/client';
import type { ApiSuccess } from '../types/auth';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';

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

/** Página solo para rol admin: muestra la auditoría de integraciones externas. */
export default function AdminPage() {
  const [logs, setLogs] = useState<LogIntegracion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ApiSuccess<LogIntegracion[]>>('/logs-integracion', { params: { limit: 50 } })
      .then(({ data }) => setLogs(data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Logs de integración</h1>
      <Alert message={error} />
      {!logs && !error && <Spinner />}
      {logs?.length === 0 && <p className="text-slate-500">Aún no hay llamadas a APIs externas registradas.</p>}

      <ul className="space-y-2">
        {logs?.map((log) => (
          <li key={log.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold">
                {log.metodo} <span className={log.exito ? 'text-emerald-600' : 'text-red-600'}>{log.codigo_http ?? 'ERR'}</span>
              </span>
              <span className="text-xs text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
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
    </section>
  );
}
