import { Router } from 'express';
import { validateBody } from '../middleware/validateMiddleware.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { loginSchema, registerSchema } from '../validators/authValidator.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
// Logout is idempotent and public; cookie-authenticated POSTs still pass CSRF middleware.
router.post('/logout', logout);
router.get('/me', authenticate, getMe);

export default router;
