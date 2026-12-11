import { HTTP_STATUS } from '../constants/index.js';
import { CustomError } from '../errors/CustomError.js';
import { ERROR_DICTIONARY } from '../errors/errorDictionary.js';

/**
 * Middleware 404: deriva cualquier ruta inexistente al middleware global de errores.
 */
export const notFoundHandler = (req, res, next) => {
  next(
    CustomError.fromDictionary(
      ERROR_DICTIONARY.ROUTE_NOT_FOUND,
      `Ruta no encontrada: ${req.method} ${req.originalUrl}`
    )
  );
};

/**
 * Normaliza errores de Express / Mongoose / inesperados a una instancia de CustomError.
 */
const normalizeError = (err) => {
  if (err instanceof CustomError) {
    return err;
  }

  // JSON mal formado en express.json()
  if (err instanceof SyntaxError && err.status === HTTP_STATUS.BAD_REQUEST && 'body' in err) {
    return CustomError.fromDictionary(ERROR_DICTIONARY.INVALID_JSON);
  }

  // ObjectId inválido en Mongoose
  if (err?.name === 'CastError') {
    return CustomError.fromDictionary(
      ERROR_DICTIONARY.INVALID_ID,
      `El identificador "${err.value}" no tiene un formato válido`
    );
  }

  // Error de validación de esquema de Mongoose
  if (err?.name === 'ValidationError' && err.errors) {
    const details = Object.values(err.errors).map((e) => e.message);
    return CustomError.fromDictionary(
      ERROR_DICTIONARY.VALIDATION_ERROR,
      'Error de validación en los datos enviados',
      details
    );
  }

  // Clave duplicada en MongoDB (E11000)
  if (err?.code === 11000) {
    const duplicatedFields = err.keyValue ? Object.keys(err.keyValue) : null;
    return CustomError.fromDictionary(
      ERROR_DICTIONARY.DATABASE_CONFLICT,
      'Ya existe un registro con los datos únicos proporcionados',
      duplicatedFields ? { fields: duplicatedFields } : null
    );
  }

  return CustomError.fromDictionary(ERROR_DICTIONARY.INTERNAL_ERROR);
};

/**
 * Middleware global de errores: único punto de la API que construye respuestas HTTP de error.
 */
export const errorHandler = (err, req, res, next) => {
  const normalizedError = normalizeError(err);

  const errorPayload = {
    code: normalizedError.code,
    message: normalizedError.message,
    status: normalizedError.statusCode,
  };

  if (normalizedError.details !== null && normalizedError.details !== undefined) {
    errorPayload.details = normalizedError.details;
  }

  return res.status(normalizedError.statusCode).json({
    ok: false,
    error: errorPayload,
  });
};
