import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NAV_ITEMS } from './navigation';

const APP_NAME = import.meta.env.VITE_APP_NAME ?? 'AgroConecta Mantaro';

/**
 * Layout mobile-first:
 * - Móvil: header compacto + barra de navegación inferior fija.
 * - md+: la navegación se muestra en el header y desaparece la barra inferior.
 */
export default function MainLayout() {
  const { user, logout, hasRole } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.roles || hasRole(...item.roles));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <span className="truncate font-semibold text-brand-700">{APP_NAME}</span>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <BotonTextoGrande />
            <NavLink to="/perfil" aria-label="Mi perfil" className="max-w-40 truncate text-sm text-slate-500 underline-offset-2 hover:underline">
              <span className="sm:hidden" aria-hidden>
                👤
              </span>
              <span className="hidden sm:inline">{user?.nombre}</span>
            </NavLink>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* pb-20 deja espacio para la barra inferior en móvil */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:pb-6">
        <Outlet />
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Navegación móvil"
      >
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
                    isActive ? 'text-brand-700' : 'text-slate-500'
                  }`
                }
              >
                <span aria-hidden className="text-xl leading-none">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

/**
 * Accesibilidad: agranda todo el texto de la app (los tamaños de Tailwind usan rem).
 * Pensado para productores mayores o con baja visión que usan el celular en el campo.
 */
function BotonTextoGrande() {
  const [grande, setGrande] = useState(() => localStorage.getItem('texto_grande') === '1');
  useEffect(() => {
    document.documentElement.style.fontSize = grande ? '118.75%' : '';
    localStorage.setItem('texto_grande', grande ? '1' : '0');
  }, [grande]);
  return (
    <button
      type="button"
      onClick={() => setGrande((g) => !g)}
      aria-pressed={grande}
      aria-label={grande ? 'Usar texto normal' : 'Agrandar el texto'}
      className={`rounded-lg border px-2 py-1 text-sm font-semibold ${grande ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'}`}
    >
      A+
    </button>
  );
}
