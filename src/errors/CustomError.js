import { HTTP_STATUS } from '../constants/index.js';
import { ERROR_DICTIONARY } from './errorDictionary.js';

export class CustomError extends Error {
  constructor({
    code = ERROR_DICTIONARY.INTERNAL_ERROR.code,
    message = ERROR_DICTIONARY.INTERNAL_ERROR.message,
    statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    details = null,
  } = {}) {
    super(message);
    this.name = 'CustomError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, this.constructor);
  }

  static fromDictionary(errorDef, customMessage = null, details = null) {
    const base = errorDef || ERROR_DICTIONARY.INTERNAL_ERROR;
    return new CustomError({
      code: base.code,
      statusCode: base.statusCode,
      message: customMessage || base.message,
      details,
    });
  }
}
