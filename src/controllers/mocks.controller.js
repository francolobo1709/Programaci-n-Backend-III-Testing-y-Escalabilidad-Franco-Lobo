import { HTTP_STATUS } from '../constants/index.js';
import { MocksService } from '../services/mocks.service.js';

export class MocksController {
  constructor(mocksService = new MocksService()) {
    this.mocksService = mocksService;
  }

  resolveQty(req, defaultQty = 50) {
    const rawQty = req.query.qty ?? req.query.count;
    if (rawQty === undefined || String(rawQty).trim() === '') {
      return defaultQty;
    }
    return rawQty;
  }

  getMockingUsers = async (req, res) => {
    try {
      const qty = this.resolveQty(req, 50);
      const users = await this.mocksService.getMockingUsers(qty, {
        role: req.query.role,
      });
      return res.status(HTTP_STATUS.OK).json({ ok: true, count: users.length, data: users });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };

  getMockingOrders = async (req, res) => {
    try {
      const qty = this.resolveQty(req, 50);
      const orders = await this.mocksService.getMockingOrders(qty, {
        status: req.query.status,
        priority: req.query.priority,
      });
      return res.status(HTTP_STATUS.OK).json({ ok: true, count: orders.length, data: orders });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };

  getMockingDeliveries = async (req, res) => {
    try {
      const qty = this.resolveQty(req, 50);
      const deliveries = await this.mocksService.getMockingDeliveries(qty, {
        status: req.query.status,
        priority: req.query.priority,
      });
      return res
        .status(HTTP_STATUS.OK)
        .json({ ok: true, count: deliveries.length, data: deliveries });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };

  generateData = async (req, res) => {
    try {
      const hasBodyOrQuery =
        req.body?.users !== undefined ||
        req.body?.orders !== undefined ||
        req.body?.deliveries !== undefined ||
        req.query.users !== undefined ||
        req.query.orders !== undefined ||
        req.query.deliveries !== undefined ||
        req.query.qty !== undefined;

      const defaultBatch = hasBodyOrQuery ? 0 : 5;
      const queryQty = req.query.qty !== undefined ? Number(req.query.qty) : undefined;

      const payload = {
        users: req.body?.users ?? req.query.users ?? queryQty ?? defaultBatch,
        orders: req.body?.orders ?? req.query.orders ?? (queryQty !== undefined ? 0 : defaultBatch),
        deliveries:
          req.body?.deliveries ?? req.query.deliveries ?? (queryQty !== undefined ? 0 : defaultBatch),
      };

      const result = await this.mocksService.generateData(payload);
      return res.status(HTTP_STATUS.CREATED).json({
        ok: true,
        message: 'Datos de prueba insertados correctamente en MongoDB',
        data: result,
      });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };
}
