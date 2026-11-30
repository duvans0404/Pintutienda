import { Router } from 'express';
import { allMixesController, createMixController, myMixesController } from '../controllers/mixController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { mixSchema } from '../schemas/mixSchema';

const router = Router();
router.post('/', authenticate, validate(mixSchema), createMixController);
router.get('/mis-mezclas', authenticate, myMixesController);
router.get('/todas', authenticate, authorize('ADMIN', 'VENDEDOR'), allMixesController);
export default router;
