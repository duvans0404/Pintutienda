import type { Request, Response } from 'express';
import { bootstrapAdmin, login, logout, register, rotateRefreshToken } from '../services/authService';
import { User } from '../models/User';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';

const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production' && process.env.DESKTOP_MODE !== 'true', sameSite: 'strict' as const, path: '/api/auth' };
const publicUser = (user: { id: number; nombre: string; email: string; role: string; telefono?: string | null; documento?: string | null; direccion?: string | null }) => ({
  id: user.id, nombre: user.nombre, email: user.email, role: user.role,
  telefono: user.telefono ?? null, documento: user.documento ?? null, direccion: user.direccion ?? null,
});

export const registerController = asyncHandler(async (req: Request, res: Response) => {
  const user = await register(req.body);
  res.status(201).json({ user: publicUser(user) });
});
export const bootstrapStatusController = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ setupRequired: (await User.count()) === 0 });
});
export const bootstrapAdminController = asyncHandler(async (req: Request, res: Response) => {
  const user = await bootstrapAdmin(req.body);
  res.status(201).json({ user: publicUser(user) });
});
export const loginController = asyncHandler(async (req: Request, res: Response) => {
  const result = await login(req.body.email, req.body.password);
  res.cookie('refreshToken', result.refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ accessToken: result.accessToken, user: publicUser(result.user) });
});
export const refreshController = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken as string | undefined;
  if (!token) throw new AppError(401, 'Refresh token requerido.');
  const result = await rotateRefreshToken(token);
  res.cookie('refreshToken', result.refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
  res.json({ accessToken: result.accessToken });
});
export const logoutController = asyncHandler(async (req: Request, res: Response) => {
  await logout(req.cookies?.refreshToken as string | undefined);
  res.clearCookie('refreshToken', cookieOptions);
  res.status(204).send();
});
