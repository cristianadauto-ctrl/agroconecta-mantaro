import * as authService from '../services/auth.service.js';

export async function register(req, res) {
  const { nombre, email, password, rol } = req.body;
  const result = await authService.register({ nombre, email, password, rol });
  res.status(201).json({ ok: true, data: result });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  res.json({ ok: true, data: result });
}

export async function me(req, res) {
  const user = await authService.getProfile(req.user.id);
  res.json({ ok: true, data: user });
}
