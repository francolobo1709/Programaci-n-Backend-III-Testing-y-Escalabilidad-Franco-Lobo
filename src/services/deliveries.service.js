import {
  DELIVERY_STATUS,
  HTTP_STATUS,
  ORDER_STATUS,
  PRIORITIES,
  ROLES,
} from '../constants/index.js';
import { DeliveriesRepository } from '../repositories/deliveries.repository.js';
import { OrdersRepository } from '../repositories/orders.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export class DeliveriesService {
  constructor(
    deliveriesRepository = new DeliveriesRepository(),
    ordersRepository = new OrdersRepository(),
    usersRepository = new UsersRepository()
  ) {
    this.deliveriesRepository = deliveriesRepository;
    this.ordersRepository = ordersRepository;
    this.usersRepository = usersRepository;
  }

  validateId(id, label = 'entrega') {
    if (!id || !OBJECT_ID_REGEX.test(String(id))) {
      const error = new Error(`El identificador de ${label} "${id}" no tiene un formato válido`);
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }
  }

  async getAllDeliveries({ status, priority } = {}) {
    const filter = {};
    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
        const error = new Error(
          `Estado de entrega inválido: ${status}. Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      filter.status = normalizedStatus;
    }
    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        const error = new Error(
          `Prioridad de entrega inválida: ${priority}. Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      filter.priority = normalizedPriority;
    }
    return this.deliveriesRepository.findAll(filter);
  }

  async getDeliveryById(id) {
    this.validateId(id, 'entrega');
    const delivery = await this.deliveriesRepository.findById(id);
    if (!delivery) {
      const error = new Error('Entrega no encontrada');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }
    return delivery;
  }

  async createDelivery({ order, driver = null, priority }) {
    this.validateId(order, 'pedido');
    const foundOrder = await this.ordersRepository.findById(order);
    if (!foundOrder) {
      const error = new Error('El pedido asociado a la entrega no existe');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    let resolvedStatus = DELIVERY_STATUS.PENDING;
    if (driver) {
      this.validateId(driver, 'repartidor');
      const foundDriver = await this.usersRepository.findById(driver);
      if (!foundDriver) {
        const error = new Error('El repartidor asignado no existe');
        error.statusCode = HTTP_STATUS.NOT_FOUND;
        throw error;
      }
      if (foundDriver.role !== ROLES.DRIVER) {
        const error = new Error(
          `El usuario asignado debe tener el rol ${ROLES.DRIVER} (rol actual: ${foundDriver.role})`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      resolvedStatus = DELIVERY_STATUS.ASSIGNED;
      await this.ordersRepository.updateStatusById(order, ORDER_STATUS.ASSIGNED);
    }

    const resolvedPriority = priority
      ? String(priority).trim().toUpperCase()
      : foundOrder.priority || PRIORITIES.NORMAL;

    if (!Object.values(PRIORITIES).includes(resolvedPriority)) {
      const error = new Error(
        `Prioridad inválida. Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    return this.deliveriesRepository.create({
      order,
      driver: driver || null,
      status: resolvedStatus,
      priority: resolvedPriority,
    });
  }

  async updateDeliveryStatus(id, status) {
    this.validateId(id, 'entrega');
    const normalizedStatus = String(status || '').trim().toUpperCase();
    if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
      const error = new Error(
        `Estado inválido. Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    const updated = await this.deliveriesRepository.updateStatusById(id, {
      status: normalizedStatus,
    });
    if (!updated) {
      const error = new Error('Entrega no encontrada');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    if (normalizedStatus === DELIVERY_STATUS.DELIVERED) {
      await this.ordersRepository.updateStatusById(updated.order, ORDER_STATUS.DELIVERED);
    } else if (normalizedStatus === DELIVERY_STATUS.IN_TRANSIT) {
      await this.ordersRepository.updateStatusById(updated.order, ORDER_STATUS.IN_TRANSIT);
    }

    return updated;
  }
}
