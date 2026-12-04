/**
 * Centralized Error Handling Middleware
 * Provides consistent JSON response format for all application errors.
 */

// 404 Not Found handler for undefined routes
const notFound = (req, res, next) => {
  const error = new Error(`Resource not found - ${req.originalUrl}`);
  res.status(404);
  next(error);
};

// Global error handler
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Internal Server Error';

  // Handle Malformed JSON request bodies cleanly
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body';
  }

  // Handle Payload Too Large errors
  if (err.type === 'entity.too.large' || statusCode === 413) {
    statusCode = 413;
    message = 'Request payload exceeds the maximum allowed limit';
  }

  // Handle Mongoose Invalid ObjectId CastError / BSONError cleanly
  if ((err.name === 'CastError' && err.kind === 'ObjectId') || err.name === 'BSONError') {
    statusCode = 400;
    message = 'Invalid ID format';
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  // Handle MongoDB Duplicate Key Error cleanly
  if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with this unique value already exists';
  }

  const isDev = process.env.NODE_ENV === 'development';
  const safeMessage =
    statusCode >= 500 && !isDev ? 'Internal Server Error' : message;

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
    ...(isDev && { stack: err.stack }),
  });
};

module.exports = {
  notFound,
  errorHandler,
};
