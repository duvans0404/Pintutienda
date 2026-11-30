import 'dotenv/config';
import path from 'node:path';

function requiredSecret(name: string, fallback: string): string {
  const value = process.env[name] ?? (process.env.NODE_ENV === 'production' ? '' : fallback);
  if (value.length < 32) throw new Error(`${name} debe tener al menos 32 caracteres.`);
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? '127.0.0.1',
  accessSecret: requiredSecret('JWT_ACCESS_SECRET', 'development-access-secret-change-me'),
  refreshSecret: requiredSecret('JWT_REFRESH_SECRET', 'development-refresh-secret-change-me'),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
  isDesktop: process.env.DESKTOP_MODE === 'true',
  webDistDir: process.env.WEB_DIST_DIR ? path.resolve(process.env.WEB_DIST_DIR) : undefined,
};
