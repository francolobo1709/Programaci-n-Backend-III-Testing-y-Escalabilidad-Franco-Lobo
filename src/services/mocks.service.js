import {
  DELIVERY_STATUS,
  HTTP_STATUS,
  ORDER_STATUS,
  PRIORITIES,
  ROLES,
} from '../constants/index.js';
import { generateMockDeliveries } from '../mocks/deliveries.mock.js';
import { generateMockOrders } from '../mocks/orders.mock.js';
import { generateMockUsers } from '../mocks/users.mock.js';
import { DeliveriesRepository } from '../repositories/deliveries.repository.js';
import { OrdersRepository } from '../repositories/orders.repository.js';
import { UsersRepository } from '../repositories/users.repository.js';

export class MocksService {
  constructor(
    usersRepository = new UsersRepository(),
    ordersRepository = new OrdersRepository(),
    deliveriesRepository = new DeliveriesRepository()
  ) {
    this.usersRepository = usersRepository;
    this.ordersRepository = ordersRepository;
    this.deliveriesRepository = deliveriesRepository;
  }

  validateQuantity(qty, fieldName = 'qty') {
    const parsed = Number(qty);
    if (Number.isNaN(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
      const error = new Error(`El parámetro "${fieldName}" debe ser un número entero mayor o igual a 0`);
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }
    return parsed;
  }

  async getMockingUsers(qty = 50, { role } = {}) {
    const validQty = this.validateQuantity(qty, 'qty');
    let forcedRole = null;
    if (role) {
      const normalizedRole = String(role).trim().toUpperCase();
      if (!Object.values(ROLES).includes(normalizedRole)) {
        const error = new Error(
          `Rol inválido: ${role}. Valores permitidos: ${Object.values(ROLES).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      forcedRole = normalizedRole;
    }
    return generateMockUsers(validQty, { forcedRole });
  }

  async getMockingOrders(qty = 50, { status, priority } = {}) {
    const validQty = this.validateQuantity(qty, 'qty');
    const simulatedCustomers = generateMockUsers(Math.max(1, Math.min(validQty, 10)), {
      forcedRole: ROLES.CUSTOMER,
    });
    const customerIds = simulatedCustomers.map((user) => user._id);
    const orders = generateMockOrders(validQty, customerIds);

    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
        const error = new Error(
          `Estado de pedido inválido: ${status}. Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      orders.forEach((o) => {
        o.status = normalizedStatus;
      });
    }

    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        const error = new Error(
          `Prioridad inválida: ${priority}. Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      orders.forEach((o) => {
        o.priority = normalizedPriority;
      });
    }

    return orders;
  }

  async getMockingDeliveries(qty = 50, { status, priority } = {}) {
    const validQty = this.validateQuantity(qty, 'qty');
    const simulatedOrders = await this.getMockingOrders(Math.max(1, validQty), { priority });
    const simulatedDrivers = generateMockUsers(Math.max(1, Math.min(validQty, 10)), {
      forcedRole: ROLES.DRIVER,
    });
    const driverIds = simulatedDrivers.map((driver) => driver._id);
    const deliveries = generateMockDeliveries(validQty, simulatedOrders, driverIds);

    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
        const error = new Error(
          `Estado de entrega inválido: ${status}. Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`
        );
        error.statusCode = HTTP_STATUS.BAD_REQUEST;
        throw error;
      }
      deliveries.forEach((d, idx) => {
        d.status = normalizedStatus;
        d.driver =
          normalizedStatus === DELIVERY_STATUS.PENDING
            ? null
            : driverIds[idx % driverIds.length];
      });
    }

    return deliveries;
  }

  async generateData({ users = 0, orders = 0, deliveries = 0 } = {}) {
    const usersQty = this.validateQuantity(users, 'users');
    const ordersQty = this.validateQuantity(orders, 'orders');
    const deliveriesQty = this.validateQuantity(deliveries, 'deliveries');

    if (usersQty === 0 && ordersQty === 0 && deliveriesQty === 0) {
      const error = new Error(
        'Debes indicar al menos una cantidad mayor a 0 para generar (users, orders o deliveries)'
      );
      error.statusCode = HTTP_STATUS.BAD_REQUEST;
      throw error;
    }

    let insertedUsers = [];
    if (usersQty > 0) {
      const mockUsers = generateMockUsers(usersQty);
      insertedUsers = await this.usersRepository.createMany(mockUsers);
    }

    let availableCustomers = insertedUsers.filter(
      (u) => u.role === ROLES.CUSTOMER || u.role === ROLES.USER
    );
    let availableDrivers = insertedUsers.filter((u) => u.role === ROLES.DRIVER);

    if (ordersQty > 0 && availableCustomers.length === 0) {
      availableCustomers = await this.usersRepository.findAll({
        role: { $in: [ROLES.CUSTOMER, ROLES.USER] },
      });
      if (availableCustomers.length === 0) {
        const fallbackCustomers = generateMockUsers(2, { forcedRole: ROLES.CUSTOMER });
        availableCustomers = await this.usersRepository.createMany(fallbackCustomers);
        insertedUsers.push(...availableCustomers);
      }
    }

    if (deliveriesQty > 0 && availableDrivers.length === 0) {
      availableDrivers = await this.usersRepository.findAll({ role: ROLES.DRIVER });
      if (availableDrivers.length === 0) {
        const fallbackDrivers = generateMockUsers(2, { forcedRole: ROLES.DRIVER });
        availableDrivers = await this.usersRepository.createMany(fallbackDrivers);
        insertedUsers.push(...availableDrivers);
      }
    }

    let insertedOrders = [];
    if (ordersQty > 0) {
      const customerIds = availableCustomers.map((u) => u._id);
      const mockOrders = generateMockOrders(ordersQty, customerIds);
      insertedOrders = await this.ordersRepository.createMany(mockOrders);
    }

    let insertedDeliveries = [];
    if (deliveriesQty > 0) {
      let targetOrders = insertedOrders;
      if (targetOrders.length === 0) {
        targetOrders = await this.ordersRepository.findAll();
        if (targetOrders.length === 0) {
          const customerIds = availableCustomers.map((u) => u._id);
          const fallbackOrders = generateMockOrders(deliveriesQty, customerIds);
          targetOrders = await this.ordersRepository.createMany(fallbackOrders);
          insertedOrders.push(...targetOrders);
        }
      }

      const driverIds = availableDrivers.map((d) => d._id);
      const mockDeliveries = generateMockDeliveries(deliveriesQty, targetOrders, driverIds);
      insertedDeliveries = await this.deliveriesRepository.createMany(mockDeliveries);
    }

    return {
      inserted: {
        users: insertedUsers.length,
        orders: insertedOrders.length,
        deliveries: insertedDeliveries.length,
      },
      users: insertedUsers,
      orders: insertedOrders,
      deliveries: insertedDeliveries,
    };
  }
}
