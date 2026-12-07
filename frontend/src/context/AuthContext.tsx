import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStorage } from '../api/client';
import type { ApiSuccess, AuthResponse, Role, User } from '../types/auth';

interface RegisterInput {
  nombre: string;
  email: string;
  password: string;
  rol: 'productor' | 'comprador';
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  /** true mientras se valida el token guardado al cargar la app */
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  // Cualquier 401 de la API cierra la sesión.
  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    return () => setUnauthorizedHandler(null);
  }, []);

  // Restaura la sesión si hay un token guardado.
  useEffect(() => {
    if (!tokenStorage.get()) {
      setIsLoading(false);
      return;
    }
    api
      .get<ApiSuccess<User>>('/auth/me')
      .then(({ data }) => setUser(data.data))
      .catch(() => tokenStorage.clear())
      .finally(() => setIsLoading(false));
  }, []);

  const handleAuth = useCallback((response: AuthResponse) => {
    tokenStorage.set(response.token);
    setUser(response.user);
    return response.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<ApiSuccess<AuthResponse>>('/auth/login', { email, password });
      return handleAuth(data.data);
    },
    [handleAuth],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const { data } = await api.post<ApiSuccess<AuthResponse>>('/auth/register', input);
      return handleAuth(data.data);
    },
    [handleAuth],
  );

  const hasRole = useCallback((...roles: Role[]) => !!user && roles.includes(user.rol), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isAuthenticated: !!user, isLoading, login, register, logout, hasRole }),
    [user, isLoading, login, register, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
