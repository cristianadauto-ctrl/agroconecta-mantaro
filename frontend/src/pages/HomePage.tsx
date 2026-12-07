import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ApiSuccess } from '../types/auth';

interface Health {
  status: string;
  database: string;
}

export default function HomePage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    api
      .get<ApiSuccess<Health>>('/health')
      .then(({ data }) => setHealth(data.data))
      .catch(() => setHealth({ status: 'down', database: 'desconocido' }));
  }, []);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hola, {user?.nombre}</h1>
        <p className="text-slate-500">Panel inicial. Reemplaza este contenido con el módulo principal del proyecto.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatusCard title="API" value={health?.status ?? '…'} healthy={health?.status === 'up'} />
        <StatusCard title="Base de datos" value={health?.database ?? '…'} healthy={health?.database === 'ok'} />
      </div>
    </section>
  );
}

function StatusCard({ title, value, healthy }: { title: string; value: string; healthy: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-sm text-slate-500">{title}</p>
      <p className={`mt-1 font-semibold ${healthy ? 'text-emerald-600' : 'text-amber-600'}`}>{value}</p>
    </div>
  );
}
