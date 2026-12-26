import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { query } from '../config/db.js';
import { signToken } from '../middlewares/auth.js';
import { AppError } from '../utils/AppError.js';

const PUBLIC_FIELDS = 'id, nombre, email, rol, activo, created_at';
const DEFAULT_ROLE = 'comprador';
// Roles que una persona puede elegir al registrarse. 'admin' solo se asigna desde la base de datos.
const SELF_SERVICE_ROLES = ['productor', 'comprador'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toPublicUser(row) {
  return { id: row.id, nombre: row.nombre, email: row.email, rol: row.rol };
}

export async function register({ nombre, email, password, rol }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const role = rol ?? DEFAULT_ROLE;
  if (!SELF_SERVICE_ROLES.includes(role)) {
    throw AppError.badRequest('Rol no permitido en el registro', { field: 'rol', allowed: SELF_SERVICE_ROLES });
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw AppError.badRequest('El email no tiene un formato válido', { field: 'email' });
  }
  if (String(password).length < 8) {
    throw AppError.badRequest('La contraseña debe tener al menos 8 caracteres', { field: 'password' });
  }

  if (String(nombre).trim().length > 120 || normalizedEmail.length > 160) {
    throw AppError.badRequest('El nombre o el email es demasiado largo');
  }

  const existing = await query('SELECT id FROM usuarios WHERE email = ?', [normalizedEmail]);
  if (existing.length > 0) throw AppError.conflict('El email ya está registrado');

  const passwordHash = await bcrypt.hash(String(password), env.bcryptSaltRounds);
  const result = await query(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)',
    [String(nombre).trim(), normalizedEmail, passwordHash, role],
  );

  const user = { id: result.insertId, nombre: String(nombre).trim(), email: normalizedEmail, rol: role };
  return { user, token: signToken(user) };
}

export async function login({ email, password }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const rows = await query(
    'SELECT id, nombre, email, rol, activo, password_hash FROM usuarios WHERE email = ?',
    [normalizedEmail],
  );
  const row = rows[0];

  // Mismo mensaje para email o contraseña incorrectos: no revelar qué cuentas existen.
  const valid = row && (await bcrypt.compare(String(password), row.password_hash));
  if (!valid) throw AppError.unauthorized('Credenciales incorrectas');
  if (!row.activo) throw AppError.forbidden('La cuenta está desactivada');

  const user = toPublicUser(row);
  return { user, token: signToken(user) };
}

export async function getProfile(userId) {
  const rows = await query(`SELECT ${PUBLIC_FIELDS} FROM usuarios WHERE id = ?`, [userId]);
  if (rows.length === 0) throw AppError.notFound('Usuario no encontrado');
  return toPublicUser(rows[0]);
}
