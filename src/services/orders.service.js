import { HTTP_STATUS, ORDER_STATUS, PRIORITIES } from '../constants/index.js';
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
      const error = new Error(`El identificador de ${label} "${id}" no tiene un formato válido`);
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }
  }

  async getAllOrders({ status, priority } = {}) {
    const filter = {};
    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
        const error = new Error(`Estado de pedido inválido: ${status}`);
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      filter.status = normalizedStatus;
    }
    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        const error = new Error(`Prioridad de pedido inválida: ${priority}`);
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      filter.priority = normalizedPriority;
    }
    return this.ordersRepository.findAll(filter);
  }

  async getOrderById(id) {
    this.validateId(id, 'pedido');
    const order = await this.ordersRepository.findById(id);
    if (!order) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }
    return order;
  }

  async createOrder({ customer, items, deliveryAddress, priority = PRIORITIES.NORMAL }) {
    this.validateId(customer, 'cliente');

    const foundCustomer = await this.usersRepository.findById(customer);
    if (!foundCustomer) {
      const error = new Error('El usuario cliente asociado al pedido no existe');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }

    if (!deliveryAddress || String(deliveryAddress).trim() === '') {
      const error = new Error('El campo deliveryAddress es obligatorio');
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    if (!Array.isArray(items) || items.length === 0) {
      const error = new Error('El pedido debe incluir al menos un ítem');
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    const normalizedPriority = String(priority).trim().toUpperCase();
    if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
      const error = new Error(
        `Prioridad inválida. Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    const normalizedItems = items.map((item) => {
      const quantity = Number(item.quantity);
      const price = Number(item.price);
      if (!item.name || Number.isNaN(quantity) || quantity <= 0 || Number.isNaN(price) || price < 0) {
        const error = new Error('Cada ítem debe tener name, quantity (> 0) y price (>= 0)');
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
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
      const error = new Error(
        `Estado inválido. Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}`
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    const updated = await this.ordersRepository.updateStatusById(id, normalizedStatus);
    if (!updated) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = HTTP_STATUS.NOT_FOUND;
      throw error;
    }
    return updated;
  }
}
