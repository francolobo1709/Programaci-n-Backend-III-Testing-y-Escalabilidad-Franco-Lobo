import { HTTP_STATUS } from '../constants/index.js';

export const ERROR_DICTIONARY = Object.freeze({
  ROUTE_NOT_FOUND: Object.freeze({
    code: 'ROUTE_NOT_FOUND',
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: 'La ruta solicitada no existe en ShipNow API',
  }),
  INVALID_JSON: Object.freeze({
    code: 'INVALID_JSON',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El cuerpo de la petición contiene un JSON mal formado',
  }),
  INVALID_ID: Object.freeze({
    code: 'INVALID_ID',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El identificador proporcionado no tiene un formato válido',
  }),
  VALIDATION_ERROR: Object.freeze({
    code: 'VALIDATION_ERROR',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'Los datos enviados no cumplen con las validaciones requeridas',
  }),

  // Products
  PRODUCT_NOT_FOUND: Object.freeze({
    code: 'PRODUCT_NOT_FOUND',
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: 'Producto no encontrado',
  }),
  INSUFFICIENT_STOCK: Object.freeze({
    code: 'INSUFFICIENT_STOCK',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'Stock insuficiente para completar la operación',
  }),

  // Users
  USER_NOT_FOUND: Object.freeze({
    code: 'USER_NOT_FOUND',
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: 'Usuario no encontrado',
  }),
  USER_EMAIL_CONFLICT: Object.freeze({
    code: 'USER_EMAIL_CONFLICT',
    statusCode: HTTP_STATUS.CONFLICT,
    message: 'Ya existe un usuario registrado con ese email',
  }),
  INVALID_ROLE: Object.freeze({
    code: 'INVALID_ROLE',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El rol especificado no es válido',
  }),

  // Orders
  ORDER_NOT_FOUND: Object.freeze({
    code: 'ORDER_NOT_FOUND',
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: 'Pedido no encontrado',
  }),
  INVALID_ORDER_STATUS: Object.freeze({
    code: 'INVALID_ORDER_STATUS',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El estado del pedido no es válido',
  }),
  INVALID_PRIORITY: Object.freeze({
    code: 'INVALID_PRIORITY',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'La prioridad indicada no es válida',
  }),

  // Deliveries
  DELIVERY_NOT_FOUND: Object.freeze({
    code: 'DELIVERY_NOT_FOUND',
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: 'Entrega no encontrada',
  }),
  INVALID_DELIVERY_STATUS: Object.freeze({
    code: 'INVALID_DELIVERY_STATUS',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El estado de la entrega no es válido',
  }),
  INVALID_DRIVER_ROLE: Object.freeze({
    code: 'INVALID_DRIVER_ROLE',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'El usuario asignado a la entrega debe tener rol DRIVER',
  }),

  // Mocks
  MOCK_INVALID_QTY: Object.freeze({
    code: 'MOCK_INVALID_QTY',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'La cantidad solicitada para generar mocks es inválida',
  }),
  MOCK_EMPTY_PAYLOAD: Object.freeze({
    code: 'MOCK_EMPTY_PAYLOAD',
    statusCode: HTTP_STATUS.BAD_REQUEST,
    message: 'Debes indicar al menos una cantidad mayor a 0 (users, orders o deliveries)',
  }),
  MOCK_GENERATION_ERROR: Object.freeze({
    code: 'MOCK_GENERATION_ERROR',
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: 'No se pudieron generar o insertar los datos de prueba en MongoDB',
  }),

  // Infraestructura / Base de datos
  DATABASE_CONFLICT: Object.freeze({
    code: 'DATABASE_CONFLICT',
    statusCode: HTTP_STATUS.CONFLICT,
    message: 'Conflicto de integridad: el registro ya existe en la base de datos',
  }),
  INTERNAL_ERROR: Object.freeze({
    code: 'INTERNAL_ERROR',
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: 'Error interno del servidor',
  }),
});
