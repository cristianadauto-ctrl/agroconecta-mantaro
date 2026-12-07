import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import AuthCard from '../components/AuthCard';
import FormField from '../components/FormField';
import Button from '../components/Button';
import Alert from '../components/Alert';

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setLoading(true);
    try {
      await register({
        nombre: String(form.get('nombre')),
        email: String(form.get('email')),
        password: String(form.get('password')),
        rol: String(form.get('rol')) as 'productor' | 'comprador',
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Crear cuenta"
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-brand-700">
            Inicia sesión
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset>
          <legend className="mb-1 text-sm font-medium text-slate-700">Soy…</legend>
          <div className="grid grid-cols-2 gap-2">
            {[
              ['productor', '👨‍🌾 Productor', 'Vendo mi cosecha'],
              ['comprador', '🏪 Comprador', 'Mercado, restaurante, bodega'],
            ].map(([value, label, hint], i) => (
              <label key={value} className="cursor-pointer rounded-lg border border-slate-300 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
                <input type="radio" name="rol" value={value} defaultChecked={i === 0} className="sr-only" />
                <span className="block text-sm font-medium">{label}</span>
                <span className="block text-xs text-slate-500">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <FormField label="Nombre o razón social" name="nombre" autoComplete="name" required />
        <FormField label="Email" name="email" type="email" autoComplete="email" required />
        <FormField label="Contraseña (mín. 8)" name="password" type="password" minLength={8} autoComplete="new-password" required />
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" required className="mt-1 size-4 accent-brand-600" />
          <span>
            Acepto el{' '}
            <Link to="/privacidad" className="text-brand-700 underline">
              aviso de privacidad
            </Link>
            : solo se usan mi nombre y correo para operar en la plataforma.
          </span>
        </label>
        <Alert message={error} />
        <Button type="submit" loading={loading}>
          Registrarme
        </Button>
      </form>
    </AuthCard>
  );
}
