import { Router } from 'express';
import { bootstrapAdminController, bootstrapStatusController, loginController, logoutController, refreshController, registerController } from '../controllers/authController';
import { validate } from '../middlewares/validate';
import { loginSchema, registerSchema } from '../schemas/authSchema';

const router = Router();
router.get('/bootstrap/status', bootstrapStatusController);
router.post('/bootstrap/admin', validate(registerSchema.omit({ telefono: true, documento: true, direccion: true })), bootstrapAdminController);
router.post('/register', validate(registerSchema), registerController);
router.post('/login', validate(loginSchema), loginController);
router.post('/refresh', refreshController);
router.post('/logout', logoutController);
export default router;
