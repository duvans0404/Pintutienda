import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Transaction } from 'sequelize';
import { User } from '../models/User';
import { config } from '../config/env';
import { AppError } from '../middlewares/errorHandler';

const accessToken = (user: User): string => jwt.sign({ role: user.role }, config.accessSecret, { subject: String(user.id), expiresIn: '15m' });
const refreshToken = (user: User): string => jwt.sign({ tokenVersion: Date.now() }, config.refreshSecret, { subject: String(user.id), expiresIn: '7d' });

export const register = async (data: { nombre: string; email: string; password: string; telefono?: string; documento?: string; direccion?: string }): Promise<User> => {
  const password = await bcrypt.hash(data.password, 12);
  return User.create({ ...data, email: data.email.toLowerCase(), password, role: 'CLIENTE', refreshToken: null });
};

export const bootstrapAdmin = async (data: { nombre: string; email: string; password: string }): Promise<User> => {
  return User.sequelize!.transaction({ type: 'IMMEDIATE' as Transaction.TYPES }, async (transaction) => {
    if (await User.count({ transaction }) > 0) throw new AppError(409, 'La configuración inicial ya fue completada.');
    const password = await bcrypt.hash(data.password, 12);
    return User.create({ ...data, email: data.email.toLowerCase(), password, role: 'ADMIN', refreshToken: null }, { transaction });
  });
};

export const login = async (email: string, password: string): Promise<{ user: User; accessToken: string; refreshToken: string }> => {
  const user = await User.findOne({ where: { email: email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw new AppError(401, 'Correo o contraseña incorrectos.');
  const refresh = refreshToken(user);
  user.refreshToken = await bcrypt.hash(refresh, 12);
  await user.save();
  return { user, accessToken: accessToken(user), refreshToken: refresh };
};

export const rotateRefreshToken = async (token: string): Promise<{ user: User; accessToken: string; refreshToken: string }> => {
  let subject: string;
  try { const payload = jwt.verify(token, config.refreshSecret); if (typeof payload === 'string' || !payload.sub) throw new Error(); subject = payload.sub; }
  catch { throw new AppError(401, 'Refresh token inválido o expirado.'); }
  // Guardar una huella del token y hacer el intercambio condicional evita que
  // dos peticiones concurrentes roten la misma sesión.
  const user = await User.findByPk(Number(subject));
  if (!user?.refreshToken || !(await bcrypt.compare(token, user.refreshToken))) {
    throw new AppError(401, 'Refresh token inválido o ya utilizado.');
  }
  const nextRefresh = refreshToken(user);
  const oldHash = user.refreshToken;
  const nextHash = await bcrypt.hash(nextRefresh, 12);
  const [updated] = await User.update({ refreshToken: nextHash }, { where: { id: user.id, refreshToken: oldHash } });
  if (updated !== 1) throw new AppError(401, 'Refresh token inválido o ya utilizado.');
  user.refreshToken = nextHash;
  return { user, accessToken: accessToken(user), refreshToken: nextRefresh };
};

export const logout = async (token?: string): Promise<void> => {
  if (!token) return;
  try {
    const payload = jwt.verify(token, config.refreshSecret);
    if (typeof payload !== 'string' && payload.sub) await User.update({ refreshToken: null }, { where: { id: Number(payload.sub) } });
  } catch { /* Token expirado: cookie igual se elimina en el controlador. */ }
};
