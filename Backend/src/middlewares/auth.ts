import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { User } from '../models/User';
import { config } from '../config/env';
import { AppError } from './errorHandler';
import { asyncHandler } from './asyncHandler';

export const authenticate: RequestHandler = asyncHandler(async (req, _res, next) => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) throw new AppError(401, 'Autenticación requerida.');
  try {
    const payload = jwt.verify(header.slice(7), config.accessSecret) as JwtPayload;
    const userId = Number(payload.sub);
    if (typeof payload.sub !== 'string' || !Number.isSafeInteger(userId) || userId < 1) throw new Error('Token inválido');
    // El rol se obtiene de SQLite en cada solicitud para que los cambios de
    // administración hechos en DBeaver apliquen sin renovar el access token.
    const user = await User.findByPk(userId);
    if (!user) throw new Error('Usuario inexistente');
    req.user = { id: user.id, role: user.role };
    next();
  } catch { throw new AppError(401, 'Token inválido o expirado.'); }
});

export const authorize = (...roles: Array<'ADMIN' | 'VENDEDOR' | 'CLIENTE'>): RequestHandler => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) { next(new AppError(403, 'No tienes permisos para esta acción.')); return; }
  next();
};
