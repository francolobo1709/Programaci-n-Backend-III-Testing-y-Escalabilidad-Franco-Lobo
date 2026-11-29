import { Router } from 'express';
import { OrdersController } from '../controllers/orders.controller.js';

const router = Router();
const ordersController = new OrdersController();

router.get('/', ordersController.getAll);
router.get('/:id', ordersController.getById);
router.post('/', ordersController.create);
router.patch('/:id/status', ordersController.updateStatus);

export default router;
