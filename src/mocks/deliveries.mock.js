import mongoose from 'mongoose';
import { DELIVERY_STATUS, PRIORITIES } from '../constants/index.js';

const DELIVERY_STATUS_POOL = Object.freeze([
  DELIVERY_STATUS.PENDING,
  DELIVERY_STATUS.ASSIGNED,
  DELIVERY_STATUS.IN_TRANSIT,
  DELIVERY_STATUS.DELIVERED,
]);

const PRIORITY_POOL = Object.freeze(Object.values(PRIORITIES));

export const generateMockDelivery = (index = 0, { order = null, driverId = null } = {}) => {
  const orderId = order?._id || order || new mongoose.Types.ObjectId();
  const priority = order?.priority || PRIORITY_POOL[index % PRIORITY_POOL.length];

  let status = DELIVERY_STATUS_POOL[index % DELIVERY_STATUS_POOL.length];
  let assignedDriver = driverId;

  // Regla de coherencia: si la entrega está PENDING no tiene repartidor asignado;
  // si no hay repartidor disponible, la entrega queda en estado PENDING.
  if (status === DELIVERY_STATUS.PENDING || !assignedDriver) {
    status = DELIVERY_STATUS.PENDING;
    assignedDriver = null;
  }

  return {
    _id: new mongoose.Types.ObjectId(),
    order: orderId,
    driver: assignedDriver,
    status,
    priority,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};

export const generateMockDeliveries = (qty = 50, orders = [], driverIds = []) => {
  const count = Math.max(0, Number(qty) || 0);
  const deliveries = [];

  for (let i = 0; i < count; i += 1) {
    const order = orders.length > 0 ? orders[i % orders.length] : null;
    const driverId =
      driverIds.length > 0 ? driverIds[i % driverIds.length] : new mongoose.Types.ObjectId();

    deliveries.push(generateMockDelivery(i, { order, driverId }));
  }

  return deliveries;
};
