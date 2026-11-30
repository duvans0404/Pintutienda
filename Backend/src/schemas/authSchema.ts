import { z } from 'zod';

export const registerSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  telefono: z.string().trim().max(30).optional(),
  documento: z.string().trim().max(40).optional(),
  direccion: z.string().trim().max(255).optional(),
});
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
