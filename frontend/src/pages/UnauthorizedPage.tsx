import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-bold text-amber-500">403</p>
      <p className="text-slate-600">No tienes permisos para ver esta sección.</p>
      <Link to="/" className="font-medium text-brand-700">
        Volver al inicio
      </Link>
    </div>
  );
}
