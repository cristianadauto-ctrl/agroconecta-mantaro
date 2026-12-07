import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types/auth';
import Spinner from '../components/Spinner';

interface ProtectedRouteProps {
  /** Si se indica, solo estos roles pueden entrar. Vacío = cualquier usuario autenticado. */
  roles?: Role[];
  children?: ReactNode;
}

/**
 * - Sin sesión → /login (recordando a dónde quería ir).
 * - Con sesión pero sin rol permitido → /no-autorizado.
 * Funciona como wrapper (`children`) o como ruta layout (`<Outlet />`).
 */
export default function ProtectedRoute({ roles = [], children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (roles.length > 0 && !hasRole(...roles)) {
    return <Navigate to="/no-autorizado" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
