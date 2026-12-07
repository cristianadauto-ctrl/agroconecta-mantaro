/** Roles conocidos. Agrega aquí los roles del dominio cuando se definan. */
export type Role = 'admin' | 'usuario' | (string & {});

export interface User {
  id: number;
  nombre: string;
  email: string;
  rol: Role;
}

export interface AuthResponse {
  user: User;
  token: string;
}

/** Formato estándar de respuesta del backend. */
export interface ApiSuccess<T> {
  ok: true;
  data: T;
}

export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details: unknown;
  };
}
