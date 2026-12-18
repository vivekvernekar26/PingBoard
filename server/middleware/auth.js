import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'pingboard-dev-secret-change-in-production';
}

export function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), email: user.email, name: user.name },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required. Please sign in.', 401));
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.user = {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
    return next();
  } catch {
    return next(new AppError('Session expired or invalid. Please sign in again.', 401));
  }
}
