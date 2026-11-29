import mongoose from 'mongoose';
import { ORDER_STATUS, PRIORITIES } from '../constants/index.js';

const MOCK_CATALOG_ITEMS = Object.freeze([
  { name: 'Caja Mediana ShipNow', price: 1500 },
  { name: 'Sobre Acolchado Express', price: 850 },
  { name: 'Embalaje Reforzado XL', price: 3200 },
  { name: 'Contenedor Térmico Logístico', price: 4500 },
  { name: 'Kit Cinta y Film Protector', price: 1200 },
]);

const MOCK_ADDRESSES = Object.freeze([
  'Av. Siempre Viva 742, CABA',
  'Av. Corrientes 1234, CABA',
  'Av. Santa Fe 3450, Palermo',
  'Calle Belgrano 890, Córdoba',
  'Bv. Oroño 1120, Rosario',
  'Av. San Martín 450, Mendoza',
]);

const ORDER_STATUS_POOL = Object.freeze([
  ORDER_STATUS.CREATED,
  ORDER_STATUS.PENDING,
  ORDER_STATUS.ASSIGNED,
  ORDER_STATUS.IN_TRANSIT,
  ORDER_STATUS.DELIVERED,
]);

const PRIORITY_POOL = Object.freeze(Object.values(PRIORITIES));

export const generateMockOrder = (index = 0, customerId = null) => {
  const resolvedCustomerId = customerId || new mongoose.Types.ObjectId();
  const primaryItem = MOCK_CATALOG_ITEMS[index % MOCK_CATALOG_ITEMS.length];
  const secondaryItem = MOCK_CATALOG_ITEMS[(index + 2) % MOCK_CATALOG_ITEMS.length];

  const items = [
    {
      name: primaryItem.name,
      quantity: (index % 3) + 1,
      price: primaryItem.price,
    },
  ];

  if (index % 2 === 0) {
    items.push({
      name: secondaryItem.name,
      quantity: 1,
      price: secondaryItem.price,
    });
  }

  const total = items.reduce((acc, item) => acc + item.quantity * item.price, 0);
  const deliveryAddress = MOCK_ADDRESSES[index % MOCK_ADDRESSES.length];
  const status = ORDER_STATUS_POOL[index % ORDER_STATUS_POOL.length];
  const priority = PRIORITY_POOL[index % PRIORITY_POOL.length];

  return {
    _id: new mongoose.Types.ObjectId(),
    customer: resolvedCustomerId,
    items,
    deliveryAddress,
    total,
    status,
    priority,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
};

export const generateMockOrders = (qty = 50, customerIds = []) => {
  const count = Math.max(0, Number(qty) || 0);
  const orders = [];

  for (let i = 0; i < count; i += 1) {
    const customerId =
      customerIds.length > 0 ? customerIds[i % customerIds.length] : new mongoose.Types.ObjectId();
    orders.push(generateMockOrder(i, customerId));
  }

  return orders;
};
