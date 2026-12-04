class AppError extends Error {
  constructor(message, statusCode = 500, errors = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class BadRequestError extends AppError {
  constructor(message = 'Bad request', errors = null) {
    super(message, 400, errors);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', errors = null) {
    super(message, 401, errors);
  }
}

class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', errors = null) {
    super(message, 403, errors);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Not found', errors = null) {
    super(message, 404, errors);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Conflict', errors = null) {
    super(message, 409, errors);
  }
}

class UnprocessableEntityError extends AppError {
  constructor(message = 'Unprocessable entity', errors = null) {
    super(message, 422, errors);
  }
}

module.exports = {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  UnprocessableEntityError,
};
