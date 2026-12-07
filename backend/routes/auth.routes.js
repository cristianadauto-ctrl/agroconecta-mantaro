import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { requireFields } from '../middlewares/validate.js';
import { loginLimiter } from '../middlewares/security.js';

const router = Router();

// POST /api/auth/register  { nombre, email, password }
router.post('/register', requireFields('nombre', 'email', 'password'), authController.register);

// POST /api/auth/login     { email, password }
router.post('/login', requireFields('email', 'password'), loginLimiter, authController.login);

// GET  /api/auth/me        (Bearer token)
router.get('/me', authenticate, authController.me);

export default router;
