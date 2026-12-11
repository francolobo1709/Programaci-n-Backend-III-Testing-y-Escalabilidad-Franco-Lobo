import {
  DELIVERY_STATUS,
  DELIVERY_TO_ORDER_STATUS,
  MOCK_LIMITS,
  ORDER_STATUS,
  PRIORITIES,
  ROLES,
} from '../constants/index.js';
import { CustomError } from '../errors/CustomError.js';
import { ERROR_DICTIONARY } from '../errors/errorDictionary.js';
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
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.MOCK_INVALID_QTY,
        `El parámetro "${fieldName}" debe ser un número entero mayor o igual a 0`,
        { field: fieldName, received: qty, min: 0, max: MOCK_LIMITS.MAX_QTY }
      );
    }
    if (parsed > MOCK_LIMITS.MAX_QTY) {
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.MOCK_INVALID_QTY,
        `El parámetro "${fieldName}" no puede superar el máximo permitido (${MOCK_LIMITS.MAX_QTY})`,
        { field: fieldName, received: parsed, min: 0, max: MOCK_LIMITS.MAX_QTY }
      );
    }
    return parsed;
  }

  async getMockingUsers(qty = MOCK_LIMITS.DEFAULT_QTY, { role } = {}) {
    const validQty = this.validateQuantity(qty, 'qty');
    let forcedRole = null;
    if (role) {
      const normalizedRole = String(role).trim().toUpperCase();
      if (!Object.values(ROLES).includes(normalizedRole)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_ROLE,
          `Rol inválido: "${role}". Valores permitidos: ${Object.values(ROLES).join(', ')}`,
          { allowedRoles: Object.values(ROLES) }
        );
      }
      forcedRole = normalizedRole;
    }
    return generateMockUsers(validQty, { forcedRole });
  }

  async getMockingOrders(qty = MOCK_LIMITS.DEFAULT_QTY, { status, priority } = {}) {
    const validQty = this.validateQuantity(qty, 'qty');
    const simulatedCustomers = generateMockUsers(Math.max(1, Math.min(validQty, 10)), {
      forcedRole: ROLES.CUSTOMER,
    });
    const customerIds = simulatedCustomers.map((user) => user._id);
    const orders = generateMockOrders(validQty, customerIds);

    if (status) {
      const normalizedStatus = String(status).trim().toUpperCase();
      if (!Object.values(ORDER_STATUS).includes(normalizedStatus)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_ORDER_STATUS,
          `Estado de pedido inválido: "${status}". Valores permitidos: ${Object.values(ORDER_STATUS).join(', ')}`,
          { allowedStatuses: Object.values(ORDER_STATUS) }
        );
      }
      orders.forEach((o) => {
        o.status = normalizedStatus;
      });
    }

    if (priority) {
      const normalizedPriority = String(priority).trim().toUpperCase();
      if (!Object.values(PRIORITIES).includes(normalizedPriority)) {
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_PRIORITY,
          `Prioridad inválida: "${priority}". Valores permitidos: ${Object.values(PRIORITIES).join(', ')}`,
          { allowedPriorities: Object.values(PRIORITIES) }
        );
      }
      orders.forEach((o) => {
        o.priority = normalizedPriority;
      });
    }

    return orders;
  }

  async getMockingDeliveries(qty = MOCK_LIMITS.DEFAULT_QTY, { status, priority } = {}) {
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
        throw CustomError.fromDictionary(
          ERROR_DICTIONARY.INVALID_DELIVERY_STATUS,
          `Estado de entrega inválido: "${status}". Valores permitidos: ${Object.values(DELIVERY_STATUS).join(', ')}`,
          { allowedStatuses: Object.values(DELIVERY_STATUS) }
        );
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
      throw CustomError.fromDictionary(ERROR_DICTIONARY.MOCK_EMPTY_PAYLOAD);
    }

    try {
      // 1. Generar e insertar usuarios garantizando clientes y repartidores con roles coherentes
      let insertedUsers = [];
      if (usersQty > 0) {
        const mockUsers = generateMockUsers(usersQty);
        insertedUsers = await this.usersRepository.createMany(mockUsers);
      }

      let availableCustomers = insertedUsers.filter(
        (u) => u.role === ROLES.CUSTOMER || u.role === ROLES.USER
      );
      let availableDrivers = insertedUsers.filter((u) => u.role === ROLES.DRIVER);

      if ((ordersQty > 0 || deliveriesQty > 0) && availableCustomers.length === 0) {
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

      // 2. Preparar pedidos y entregas derivando el estado del pedido a partir de su entrega
      let insertedOrders = [];
      let insertedDeliveries = [];

      const customerIds = availableCustomers.map((u) => u._id);
      const driverIds = availableDrivers.map((d) => d._id);

      if (ordersQty > 0 && deliveriesQty > 0) {
        const mockOrders = generateMockOrders(ordersQty, customerIds);
        const mockDeliveries = generateMockDeliveries(deliveriesQty, mockOrders, driverIds);

        const orderStatusByOrderId = new Map();
        mockDeliveries.forEach((delivery, idx) => {
          const orderKey = String(delivery.order);
          if (!orderStatusByOrderId.has(orderKey)) {
            orderStatusByOrderId.set(orderKey, delivery.status);
          } else {
            const syncedDeliveryStatus = orderStatusByOrderId.get(orderKey);
            delivery.status = syncedDeliveryStatus;
            delivery.driver =
              syncedDeliveryStatus === DELIVERY_STATUS.PENDING
                ? null
                : driverIds[idx % driverIds.length];
          }
        });

        mockOrders.forEach((order) => {
          const deliveryStatus = orderStatusByOrderId.get(String(order._id));
          if (deliveryStatus) {
            order.status = DELIVERY_TO_ORDER_STATUS[deliveryStatus] || order.status;
          }
        });

        insertedOrders = await this.ordersRepository.createMany(mockOrders);
        insertedDeliveries = await this.deliveriesRepository.createMany(mockDeliveries);
      } else if (ordersQty > 0) {
        const mockOrders = generateMockOrders(ordersQty, customerIds);
        insertedOrders = await this.ordersRepository.createMany(mockOrders);
      } else if (deliveriesQty > 0) {
        let existingOrders = await this.ordersRepository.findAll();
        let createdFallbackOrders = false;

        if (existingOrders.length === 0) {
          existingOrders = generateMockOrders(deliveriesQty, customerIds);
          createdFallbackOrders = true;
        }

        const mockDeliveries = generateMockDeliveries(deliveriesQty, existingOrders, driverIds);

        const orderStatusByOrderId = new Map();
        mockDeliveries.forEach((delivery, idx) => {
          const orderKey = String(delivery.order);
          if (!orderStatusByOrderId.has(orderKey)) {
            orderStatusByOrderId.set(orderKey, delivery.status);
          } else {
            const syncedDeliveryStatus = orderStatusByOrderId.get(orderKey);
            delivery.status = syncedDeliveryStatus;
            delivery.driver =
              syncedDeliveryStatus === DELIVERY_STATUS.PENDING
                ? null
                : driverIds[idx % driverIds.length];
          }
        });

        if (createdFallbackOrders) {
          existingOrders.forEach((order) => {
            const deliveryStatus = orderStatusByOrderId.get(String(order._id));
            if (deliveryStatus) {
              order.status = DELIVERY_TO_ORDER_STATUS[deliveryStatus] || order.status;
            }
          });
          insertedOrders = await this.ordersRepository.createMany(existingOrders);
        } else {
          await Promise.all(
            Array.from(orderStatusByOrderId.entries()).map(([orderId, deliveryStatus]) =>
              this.ordersRepository.updateStatusById(
                orderId,
                DELIVERY_TO_ORDER_STATUS[deliveryStatus] || ORDER_STATUS.PENDING
              )
            )
          );
        }

        insertedDeliveries = await this.deliveriesRepository.createMany(mockDeliveries);
      }

      return {
        inserted: {
          users: insertedUsers.length,
          orders: insertedOrders.length,
          deliveries: insertedDeliveries.length,
        },
        sampleIds: {
          users: insertedUsers.slice(0, 3).map((u) => u._id),
          orders: insertedOrders.slice(0, 3).map((o) => o._id),
          deliveries: insertedDeliveries.slice(0, 3).map((d) => d._id),
        },
      };
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      throw CustomError.fromDictionary(
        ERROR_DICTIONARY.MOCK_GENERATION_ERROR,
        'Error al generar o insertar datos de prueba en MongoDB',
        { cause: error.message }
      );
    }
  }
}
