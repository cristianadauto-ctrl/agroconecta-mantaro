import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;

  const rows: [string, string][] = [
    ['Nombre', user.nombre],
    ['Email', user.email],
    ['Rol', user.rol],
  ];

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Perfil</h1>
      <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 px-4 py-3">
            <dt className="text-slate-500">{label}</dt>
            <dd className="truncate font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
