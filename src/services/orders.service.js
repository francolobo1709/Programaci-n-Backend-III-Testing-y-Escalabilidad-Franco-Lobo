import { ORDER_STATUS, PRIORITIES } from '../constants/index.js';
import { CustomError } from '../errors/CustomError.js';
import { ERROR_DICTIONARY } from '../errors/errorDictionary.js';
import { OrdersRepository } from '../repositories/orders.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

export class OrdersService {
  constructor(
    ordersRepository = new OrdersRepository(),
    usersRepository = new UsersRepository()
  ) {
    this.ordersRepository = ordersRepository;
    this.usersRepository = usersRepository;
  }

  validateId(id, label = 'pedido') {
    if (!id || !OBJECT_ID_REGEX.test(String(id))) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_ID,
        `El identificador de ${label} "${id}" no tiene un formato válido`
      );
    }
  }

  async getAllOrders({ status, priority } = {}) {
    const filter = {};
    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_ORDER_STATUS,
          `Estado de pedido inválido: "${status}". Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}`,
          { allowedStatuses: Object.values(ORDER_STATUS) }
        );
      }
      filter.status = normalizedStatus;
    }
    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_PRIORITY,
          `Prioridad de pedido inválida: "${priority}". Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`,
          { allowedPriorities: Object.values(PRIORITIES) }
        );
      }
      filter.priority = normalizedPriority;
    }
    return this.ordersRepository.findAll(filter);
  }

  async getOrderById(id) {
    this.validateId(id, 'pedido');
    const order = await this.ordersRepository.findById(id);
    if (!order) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.ORDER_NOT_FOUND);
    }
    return order;
  }

  async createOrder({ customer, items, deliveryAddress, priority = PRIORITIES.NORMAL }) {
    this.validateId(customer, 'cliente');

    const foundCustomer = await this.usersRepository.findById(customer);
    if (!foundCustomer) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.USER_NOT_FOUND,
        'El usuario cliente asociado al pedido no existe'
      );
    }

    if (!deliveryAddress || String(deliveryAddress).trim() === '') {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.VALIDATION_ERROR,
        'El campo deliveryAddress es obligatorio'
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.VALIDATION_ERROR,
        'El pedido debe incluir al menos un ítem'
      );
    }

    const normalizedPriority = String(priority).trim().toUpperCase();
    if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_PRIORITY,
        `Prioridad inválida: "${priority}". Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`,
        { allowedPriorities: Object.values(PRIORITIES) }
      );
    }

    const normalizedItems = items.map((item) => {
      const quantity = Number(item.quantity);
      const price = Number(item.price);
      if (
        !item.name ||
        Number.isNaN(quantity) ||
        quantity <= 0 ||
        Number.isNaN(price) ||
        price < 0
      ) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.VALIDATION_ERROR,
          'Cada ítem debe tener name, quantity (> 0) y price (>= 0)'
        );
      }
      return {
        name: String(item.name).trim(),
        quantity,
        price,
      };
    });

    const total = normalizedItems.reduce((acc, item) => acc + item.quantity * item.price, 0);

    return this.ordersRepository.create({
      customer,
      items: normalizedItems,
      deliveryAddress: String(deliveryAddress).trim(),
      total,
      status: ORDER_STATUS.CREATED,
      priority: normalizedPriority,
    });
  }

  async updateOrderStatus(id, status) {
    this.validateId(id, 'pedido');
    const normalizedStatus = String(status || '').trim().toUpperCase();
    if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.INVALID_ORDER_STATUS,
        `Estado inválido: "${status}". Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}`,
        { allowedStatuses: Object.values(ORDER_STATUS) }
      );
    }

    const updated = await this.ordersRepository.updateStatusById(id, normalizedStatus);
    if (!updated) {
      throw CustomError.fromDictionary(ERROR_DICTIONARY.ORDER_NOT_FOUND);
    }
    return updated;
  }
}
