import { config } from '../config/env.js';

export class AppError extends Error {
  constructor(code, message, status = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const code = err.code || (status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'BAD_REQUEST');
  const message = err.message || 'An unexpected error occurred.';
  const requestId = req.id || 'unknown';

  if (status >= 500) {
    console.error(`[Error] [${requestId}] ${err.stack || err.message}`);
  }

  const responsePayload = {
    error: {
      code,
      message,
      requestId
    }
  };

  if (err.details && config.env !== 'production') {
    responsePayload.error.details = err.details;
  }

  res.status(status).json(responsePayload);
}
