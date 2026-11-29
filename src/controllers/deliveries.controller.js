import { HTTP_STATUS } from '../constants/index.js';
import { DeliveriesService } from '../services/deliveries.service.js';

export class DeliveriesController {
  constructor(deliveriesService = new DeliveriesService()) {
    this.deliveriesService = deliveriesService;
  }

  getAll = async (req, res) => {
    try {
      const deliveries = await this.deliveriesService.getAllDeliveries({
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

  getById = async (req, res) => {
    try {
      const delivery = await this.deliveriesService.getDeliveryById(req.params.id);
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: delivery });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };

  create = async (req, res) => {
    try {
      const created = await this.deliveriesService.createDelivery(req.body);
      return res.status(HTTP_STATUS.CREATED).json({ ok: true, data: created });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };

  updateStatus = async (req, res) => {
    try {
      const updated = await this.deliveriesService.updateDeliveryStatus(
        req.params.id,
        req.body.status
      );
      return res.status(HTTP_STATUS.OK).json({ ok: true, data: updated });
    } catch (error) {
      const status = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
      return res.status(status).json({ ok: false, message: error.message });
    }
  };
}
