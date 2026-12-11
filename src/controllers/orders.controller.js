import { HTTP_STATUS } from '../constants/index.js';
import { OrdersService } from '../services/orders.service.js';

export class OrdersController {
  constructor(ordersService = new OrdersService()) {
    this.ordersService = ordersService;
  }

  getAll = async (req, res, next) => {
    try {
      const orders = await this.ordersService.getAllOrders({
        status: req.query.status,
        priority: req.query.priority,
      });
      return res.status(HTTP_STATUS.OK).json({ ok: true, count: orders.length, data: orders });
    } catch (error) {
      return next(error);
    }
  };

  getById = async (req, res, next) => {
    try {
      const order = await this.ordersService.getOrderById(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: order });
    } catch (error) {
      return next(error);
    }
  };

  create = async (req, res, next) => {
    try {
      const created = await this.ordersService.createOrder(req.body);
      return res.status(HTTP_STATUS.CREATED).json({ ok: true, data: created });
    } catch (error) {
      return next(error);
    }
  };

  updateStatus = async (req, res, next) => {
    try {
      const updated = await this.ordersService.updateOrderStatus(req.params.id, req.body.status);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      return next(error);
    }
  };
}
