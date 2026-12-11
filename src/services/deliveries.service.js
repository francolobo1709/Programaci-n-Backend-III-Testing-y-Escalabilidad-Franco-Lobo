import {
  DELIVERY_STATUS,
  ORDER_STATUS,
  PRIORITIES,
  ROLES,
} from '../constants/index.js';
import { CustomError } from '../errors/CustomError.js';
import { ERROR_DICTIONARY } from '../errors/errorDictionary.js';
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
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_ID,
        `El identificador de ${label} "${id}" no tiene un formato válido`
      );
    }
  }

  async getAllDeliveries({ status, priority } = {}) {
    const filter = {};
    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_DELIVERY_STATUS,
          `Estado de entrega inválido: "${status}". Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`,
          { allowedStatuses: Object.values(DELIVERY_STATUS) }
        );
      }
      filter.status = normalizedStatus;
    }
    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_PRIORITY,
          `Prioridad de entrega inválida: "${priority}". Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`,
          { allowedPriorities: Object.values(PRIORITIES) }
        );
      }
      filter.priority = normalizedPriority;
    }
    return this.deliveriesRepository.findAll(filter);
  }

  async getDeliveryById(id) {
    this.validateId(id, 'entrega');
    const delivery = await this.deliveriesRepository.findById(id);
    if (!delivery) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.DELIVERY_NOT_FOUND);
    }
    return delivery;
  }

  async createDelivery({ order, driver = null, priority }) {
    this.validateId(order, 'pedido');
    const foundOrder = await this.ordersRepository.findById(order);
    if (!foundOrder) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.ORDER_NOT_FOUND,
        'El pedido asociado a la entrega no existe'
      );
    }

    let resolvedStatus = DELIVERY_STATUS.PENDING;
    if (driver) {
      this.validateId(driver, 'repartidor');
      const foundDriver = await this.usersRepository.findById(driver);
      if (!foundDriver) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.USER_NOT_FOUND,
          'El repartidor asignado no existe'
        );
      }
      if (foundDriver.role !== ROLES.DRIVER) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_DRIVER_ROLE,
          `El usuario asignado debe tener el rol ${ROLES.DRIVER} (rol actual: ${foundDriver.role})`,
          { requiredRole: ROLES.DRIVER, currentRole: foundDriver.role }
        );
      }
      resolvedStatus = DELIVERY_STATUS.ASSIGNED;
      await this.ordersRepository.updateStatusById(order, ORDER_STATUS.ASSIGNED);
    }

    const resolvedPriority = priority
      ? String(priority).trim().toUpperCase()
      : foundOrder.priority || PRIORITIES.NORMAL;

    if (!Object.values(PRIORITIES).includes(resolvedPriority)) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_PRIORITY,
        `Prioridad inválida: "${priority}". Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`,
        { allowedPriorities: Object.values(PRIORITIES) }
      );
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
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_DELIVERY_STATUS,
        `Estado inválido: "${status}". Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`,
        { allowedStatuses: Object.values(DELIVERY_STATUS) }
      );
    }

    const updated = await this.deliveriesRepository.updateStatusById(id, {
      status: normalizedStatus,
    });
    if (!updated) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.DELIVERY_NOT_FOUND);
    }

    if (normalizedStatus === DELIVERY_STATUS.DELIVERED) {
      await this.ordersRepository.updateStatusById(updated.order, ORDER_STATUS.DELIVERED);
    } else if (normalizedStatus === DELIVERY_STATUS.IN_TRANSIT) {
      await this.ordersRepository.updateStatusById(updated.order, ORDER_STATUS.IN_TRANSIT);
    }

    return updated;
  }
}
