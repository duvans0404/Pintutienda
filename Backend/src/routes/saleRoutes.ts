import { Router } from 'express';
import { cancelSaleController, createSaleController, listSalesController, mySalesController, saleDetailsController, updateSaleStatusController } from '../controllers/saleController';
import { authenticate, authorize } from '../middlewares/auth';
import { validate } from '../middlewares/validate';
import { saleSchema, saleStatusSchema } from '../schemas/saleSchema';
import { salesListQuerySchema } from '../schemas/listQuerySchema';
import { validateQuery } from '../middlewares/validateQuery';

const router = Router();
router.post('/', authenticate, authorize('ADMIN', 'VENDEDOR'), validate(saleSchema), createSaleController);
router.get('/mis-compras', authenticate, validateQuery(salesListQuerySchema), mySalesController);
router.get('/:id', authenticate, authorize('ADMIN', 'VENDEDOR'), saleDetailsController);
router.patch('/:id/estado', authenticate, authorize('ADMIN', 'VENDEDOR'), validate(saleStatusSchema), updateSaleStatusController);
router.patch('/:id/anular', authenticate, authorize('ADMIN', 'VENDEDOR'), cancelSaleController);
router.get('/', authenticate, authorize('ADMIN', 'VENDEDOR'), validateQuery(salesListQuerySchema), listSalesController);
export default router;
