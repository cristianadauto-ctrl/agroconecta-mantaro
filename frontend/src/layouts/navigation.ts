import type { Role } from '../types/auth';

export interface NavItem {
  to: string;
  label: string;
  /** Emoji o carácter corto usado como icono (sin dependencias de iconos). */
  icon: string;
  /** Si se define, solo se muestra a estos roles. */
  roles?: Role[];
}

/** Menú principal. Agrega aquí las secciones del dominio. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: '⌂' },
  { to: '/perfil', label: 'Perfil', icon: '◉' },
  { to: '/admin', label: 'Admin', icon: '⚙', roles: ['admin'] },
];
