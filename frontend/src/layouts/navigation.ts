import type { Role } from '../types/auth';

export interface NavItem {
  to: string;
  label: string;
  /** Emoji usado como icono (sin dependencias de iconos). */
  icon: string;
  /** Si se define, solo se muestra a estos roles. */
  roles?: Role[];
}

/** El perfil se abre desde el nombre en la cabecera: la barra inferior queda en máximo 5 ítems por rol. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: '🏠' },
  { to: '/catalogo', label: 'Oferta', icon: '🥔', roles: ['comprador', 'admin'] },
  { to: '/mis-lotes', label: 'Mis lotes', icon: '🌾', roles: ['productor'] },
  { to: '/pedidos', label: 'Pedidos', icon: '📦', roles: ['productor', 'comprador'] },
  { to: '/simulador', label: 'Simulador', icon: '🧮', roles: ['productor', 'admin'] },
  { to: '/precios', label: 'Precios', icon: '📊' },
  { to: '/admin', label: 'Admin', icon: '⚙️', roles: ['admin'] },
];
