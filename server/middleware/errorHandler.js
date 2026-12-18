export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    const isEmail = Boolean(err.keyPattern?.email);
    const message = isEmail
      ? 'An account with this email already exists.'
      : 'This URL is already being monitored.';
    return res.status(409).json({ message });
  }

  if (err.name === 'ValidationError') {
    const firstMessage = Object.values(err.errors)[0]?.message || 'Invalid input.';
    return res.status(400).json({ message: firstMessage });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid website ID.' });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 && !err.statusCode
      ? 'An unexpected server error occurred.'
      : err.message || 'Request failed.';

  if (statusCode === 500) {
    console.error(err);
  }

  return res.status(statusCode).json({ message });
}
