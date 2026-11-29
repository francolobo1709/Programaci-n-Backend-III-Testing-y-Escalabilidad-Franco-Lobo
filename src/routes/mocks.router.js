import { Router } from 'express';
import { MocksController } from '../controllers/mocks.controller.js';

const router = Router();
const mocksController = new MocksController();

// Endpoints que devuelven datos simulados en memoria (sin guardar en MongoDB)
router.get('/mockingusers', mocksController.getMockingUsers);
router.get('/users', mocksController.getMockingUsers);

router.get('/mockingorders', mocksController.getMockingOrders);
router.get('/orders', mocksController.getMockingOrders);

router.get('/mockingdeliveries', mocksController.getMockingDeliveries);
router.get('/deliveries', mocksController.getMockingDeliveries);

// Endpoints que insertan registros de prueba en MongoDB respetando relaciones y capas
router.post('/generateData', mocksController.generateData);
router.get('/generateData', mocksController.generateData);
router.post('/seed', mocksController.generateData);
router.get('/seed', mocksController.generateData);

export default router;
