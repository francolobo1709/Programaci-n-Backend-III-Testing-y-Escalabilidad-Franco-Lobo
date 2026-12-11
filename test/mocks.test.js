import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDatabase } from '../src/config/db.config.js';
import {
  DELIVERY_STATUS,
  DELIVERY_TO_ORDER_STATUS,
  HTTP_STATUS,
  MOCK_LIMITS,
  ORDER_STATUS,
  PRIORITIES,
  ROLES,
} from '../src/constants/index.js';
import { ERROR_DICTIONARY } from '../src/errors/errorDictionary.js';
import { DeliveryModel } from '../src/models/delivery.model.js';
import { OrderModel } from '../src/models/order.model.js';
import { UserModel } from '../src/models/user.model.js';

describe('ShipNow API - Módulo de Mocking (/api/mocks)', () => {
  let server;
  let baseUrl;
  const createdUserIds = [];
  const createdOrderIds = [];
  const createdDeliveryIds = [];

  before(async () => {
    await connectDatabase();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (createdDeliveryIds.length > 0) {
      await DeliveryModel.deleteMany({ _id: { $in: createdDeliveryIds } });
    }
    if (createdOrderIds.length > 0) {
      await OrderModel.deleteMany({ _id: { $in: createdOrderIds } });
    }
    if (createdUserIds.length > 0) {
      await UserModel.deleteMany({ _id: { $in: createdUserIds } });
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  it('GET /api/mocks/mockingusers?qty=10 devuelve 10 usuarios simulados con roles válidos y password hasheada', async () => {
    const res = await fetch(`${baseUrl}/api/mocks/mockingusers?qty=10`);
    const body = await res.json();

    assert.equal(res.status, HTTP_STATUS.OK);
    assert.equal(body.ok, true);
    assert.equal(body.count, 10);
    assert.equal(body.data.length, 10);
    for (const user of body.data) {
      assert.ok(Object.values(ROLES).includes(user.role));
      assert.ok(user.password.startsWith('$2b$'));
    }
  });

  it('GET /api/mocks/orders?count=25 devuelve 25 pedidos simulados con estados, prioridades y totales válidos', async () => {
    const res = await fetch(`${baseUrl}/api/mocks/orders?count=25`);
    const body = await res.json();

    assert.equal(res.status, HTTP_STATUS.OK);
    assert.equal(body.ok, true);
    assert.equal(body.count, 25);
    for (const order of body.data) {
      assert.ok(Object.values(ORDER_STATUS).includes(order.status));
      assert.ok(Object.values(PRIORITIES).includes(order.priority));
      const expectedTotal = order.items.reduce((acc, item) => acc + item.quantity * item.price, 0);
      assert.equal(order.total, expectedTotal);
    }
  });

  it('Valida casos límite de qty (0, negativo, no numérico y mayor a MAX_QTY) con formato de error uniforme', async () => {
    const zeroRes = await fetch(`${baseUrl}/api/mocks/mockingusers?qty=0`);
    const zeroBody = await zeroRes.json();
    assert.equal(zeroRes.status, HTTP_STATUS.OK);
    assert.equal(zeroBody.count, 0);

    const negRes = await fetch(`${baseUrl}/api/mocks/mockingusers?qty=-5`);
    const negBody = await negRes.json();
    assert.equal(negRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(negBody.ok, false);
    assert.equal(negBody.error.code, ERROR_DICTIONARY.MOCK_INVALID_QTY.code);
    assert.equal(negBody.error.status, HTTP_STATUS.BAD_REQUEST);

    const nanRes = await fetch(`${baseUrl}/api/mocks/mockingusers?qty=abc`);
    const nanBody = await nanRes.json();
    assert.equal(nanRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(nanBody.error.code, ERROR_DICTIONARY.MOCK_INVALID_QTY.code);

    const overMaxRes = await fetch(`${baseUrl}/api/mocks/mockingusers?qty=${MOCK_LIMITS.MAX_QTY + 1}`);
    const overMaxBody = await overMaxRes.json();
    assert.equal(overMaxRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(overMaxBody.ok, false);
    assert.equal(overMaxBody.error.code, ERROR_DICTIONARY.MOCK_INVALID_QTY.code);
  });

  it('Rechaza GET /api/mocks/generateData y GET /api/mocks/seed con 404 JSON uniforme (ROUTE_NOT_FOUND)', async () => {
    const genRes = await fetch(`${baseUrl}/api/mocks/generateData`);
    const genBody = await genRes.json();
    assert.equal(genRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(genBody.ok, false);
    assert.equal(genBody.error.code, ERROR_DICTIONARY.ROUTE_NOT_FOUND.code);

    const seedRes = await fetch(`${baseUrl}/api/mocks/seed`);
    const seedBody = await seedRes.json();
    assert.equal(seedRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(seedBody.ok, false);
    assert.equal(seedBody.error.code, ERROR_DICTIONARY.ROUTE_NOT_FOUND.code);
  });

  it('Devuelve 400 en formato JSON uniforme (INVALID_JSON) cuando el body contiene un JSON mal formado', async () => {
    const res = await fetch(`${baseUrl}/api/mocks/generateData`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"users": 2, "orders": }',
    });
    const contentType = res.headers.get('content-type') || '';
    const body = await res.json();

    assert.equal(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.ok(contentType.includes('application/json'));
    assert.equal(body.ok, false);
    assert.equal(body.error.code, ERROR_DICTIONARY.INVALID_JSON.code);
    assert.equal(body.error.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('POST /api/mocks/generateData inserta en MongoDB, devuelve solo inserted + sampleIds y sincroniza estados entrega ↔ pedido', async () => {
    const beforeUsers = await UserModel.find({}, '_id').lean();
    const beforeOrders = await OrderModel.find({}, '_id').lean();
    const beforeDeliveries = await DeliveryModel.find({}, '_id').lean();

    const beforeUserSet = new Set(beforeUsers.map((d) => String(d._id)));
    const beforeOrderSet = new Set(beforeOrders.map((d) => String(d._id)));
    const beforeDeliverySet = new Set(beforeDeliveries.map((d) => String(d._id)));

    const res = await fetch(`${baseUrl}/api/mocks/generateData`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: 4, orders: 4, deliveries: 4 }),
    });
    const body = await res.json();

    assert.equal(res.status, HTTP_STATUS.CREATED);
    assert.equal(body.ok, true);
    assert.deepEqual(body.data.inserted, { users: 4, orders: 4, deliveries: 4 });
    assert.ok(Array.isArray(body.data.sampleIds.users));
    assert.ok(body.data.sampleIds.users.length <= 3);
    assert.equal(body.data.users, undefined);
    assert.equal(body.data.orders, undefined);
    assert.equal(body.data.deliveries, undefined);

    const allUsers = await UserModel.find({}, '_id').lean();
    const allOrders = await OrderModel.find({}, '_id').lean();
    const allDeliveries = await DeliveryModel.find()
      .populate('order')
      .populate('driver', 'name email role')
      .lean();

    const newUsers = allUsers.filter((u) => !beforeUserSet.has(String(u._id)));
    const newOrders = allOrders.filter((o) => !beforeOrderSet.has(String(o._id)));
    const newDeliveries = allDeliveries.filter((d) => !beforeDeliverySet.has(String(d._id)));

    createdUserIds.push(...newUsers.map((u) => u._id));
    createdOrderIds.push(...newOrders.map((o) => o._id));
    createdDeliveryIds.push(...newDeliveries.map((d) => d._id));

    assert.equal(newDeliveries.length, 4);

    for (const delivery of newDeliveries) {
      assert.ok(delivery.order, 'La entrega debe tener un pedido asociado');
      assert.equal(
        delivery.order.status,
        DELIVERY_TO_ORDER_STATUS[delivery.status],
        `Estado incoherente: delivery=${delivery.status} vs order=${delivery.order.status}`
      );
      if (delivery.status === DELIVERY_STATUS.PENDING) {
        assert.equal(delivery.driver, null);
      } else {
        assert.ok(delivery.driver, 'Entrega no PENDING debe tener repartidor');
        assert.equal(delivery.driver.role, ROLES.DRIVER);
      }
    }
  });
});
