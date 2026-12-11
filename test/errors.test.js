import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDatabase } from '../src/config/db.config.js';
import { HTTP_STATUS } from '../src/constants/index.js';
import { CustomError } from '../src/errors/CustomError.js';
import { ERROR_DICTIONARY } from '../src/errors/errorDictionary.js';
import { MocksService } from '../src/services/mocks.service.js';

describe('ShipNow API - Manejo Profesional y Centralizado de Errores', () => {
  let server;
  let baseUrl;
  const nonExistentId = new mongoose.Types.ObjectId().toString();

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
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  it('El diccionario ERROR_DICTIONARY está congelado con Object.freeze', () => {
    assert.equal(Object.isFrozen(ERROR_DICTIONARY), true);
    for (const entry of Object.values(ERROR_DICTIONARY)) {
      assert.equal(Object.isFrozen(entry), true);
      assert.ok(entry.code);
      assert.ok(entry.statusCode);
      assert.ok(entry.message);
    }
  });

  it('Products: devuelve INVALID_ID (400) ante ID mal formado y PRODUCT_NOT_FOUND (404) ante producto inexistente', async () => {
    const badIdRes = await fetch(`${baseUrl}/api/products/id-invalido`);
    const badIdBody = await badIdRes.json();
    assert.equal(badIdRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(badIdBody.ok, false);
    assert.equal(badIdBody.error.code, ERROR_DICTIONARY.INVALID_ID.code);
    assert.equal(badIdBody.error.status, HTTP_STATUS.BAD_REQUEST);

    const notFoundRes = await fetch(`${baseUrl}/api/products/${nonExistentId}`);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(notFoundBody.ok, false);
    assert.equal(notFoundBody.error.code, ERROR_DICTIONARY.PRODUCT_NOT_FOUND.code);
    assert.equal(notFoundBody.error.status, HTTP_STATUS.NOT_FOUND);
  });

  it('Users: devuelve USER_NOT_FOUND (404) y INVALID_ROLE (400) con estructura uniforme', async () => {
    const notFoundRes = await fetch(`${baseUrl}/api/users/${nonExistentId}`);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(notFoundBody.ok, false);
    assert.equal(notFoundBody.error.code, ERROR_DICTIONARY.USER_NOT_FOUND.code);

    const invalidRoleRes = await fetch(`${baseUrl}/api/users?role=SUPERHERO`);
    const invalidRoleBody = await invalidRoleRes.json();
    assert.equal(invalidRoleRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(invalidRoleBody.ok, false);
    assert.equal(invalidRoleBody.error.code, ERROR_DICTIONARY.INVALID_ROLE.code);
    assert.ok(Array.isArray(invalidRoleBody.error.details.allowedRoles));
  });

  it('Orders: devuelve ORDER_NOT_FOUND (404) e INVALID_ORDER_STATUS (400)', async () => {
    const notFoundRes = await fetch(`${baseUrl}/api/orders/${nonExistentId}`);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(notFoundBody.ok, false);
    assert.equal(notFoundBody.error.code, ERROR_DICTIONARY.ORDER_NOT_FOUND.code);

    const invalidStatusRes = await fetch(`${baseUrl}/api/orders?status=INVENTADO`);
    const invalidStatusBody = await invalidStatusRes.json();
    assert.equal(invalidStatusRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(invalidStatusBody.ok, false);
    assert.equal(invalidStatusBody.error.code, ERROR_DICTIONARY.INVALID_ORDER_STATUS.code);
  });

  it('Deliveries: devuelve DELIVERY_NOT_FOUND (404) e INVALID_DELIVERY_STATUS (400)', async () => {
    const notFoundRes = await fetch(`${baseUrl}/api/deliveries/${nonExistentId}`);
    const notFoundBody = await notFoundRes.json();
    assert.equal(notFoundRes.status, HTTP_STATUS.NOT_FOUND);
    assert.equal(notFoundBody.ok, false);
    assert.equal(notFoundBody.error.code, ERROR_DICTIONARY.DELIVERY_NOT_FOUND.code);

    const invalidStatusRes = await fetch(`${baseUrl}/api/deliveries?status=EN_CAMINO_FAKE`);
    const invalidStatusBody = await invalidStatusRes.json();
    assert.equal(invalidStatusRes.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(invalidStatusBody.ok, false);
    assert.equal(invalidStatusBody.error.code, ERROR_DICTIONARY.INVALID_DELIVERY_STATUS.code);
  });

  it('Mocks: devuelve MOCK_EMPTY_PAYLOAD (400) cuando se envían todas las cantidades en 0', async () => {
    const res = await fetch(`${baseUrl}/api/mocks/generateData`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ users: 0, orders: 0, deliveries: 0 }),
    });
    const body = await res.json();
    assert.equal(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, ERROR_DICTIONARY.MOCK_EMPTY_PAYLOAD.code);
  });

  it('MocksService: captura fallas de MongoDB durante generateData y lanza MOCK_GENERATION_ERROR (500)', async () => {
    const failingUsersRepo = {
      createMany: async () => {
        throw new Error('Conexión perdida con MongoDB');
      },
    };
    const mocksService = new MocksService(failingUsersRepo);

    await assert.rejects(
      () => mocksService.generateData({ users: 2 }),
      (err) => {
        assert.ok(err instanceof CustomError);
        assert.equal(err.code, ERROR_DICTIONARY.MOCK_GENERATION_ERROR.code);
        assert.equal(err.statusCode, HTTP_STATUS.INTERNAL_SERVER_ERROR);
        assert.equal(err.details.cause, 'Conexión perdida con MongoDB');
        return true;
      }
    );
  });
});
