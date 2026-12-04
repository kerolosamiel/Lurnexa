const { ZodError } = require('zod');
const { AppError } = require('../utils/AppError');
const { sendError } = require('../utils/response');

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return sendError(res, {
      statusCode: 400,
      message: 'Validation error',
      errors: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
  }

  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return sendError(res, {
    statusCode,
    message,
    errors: null,
  });
}

module.exports = errorHandler;
