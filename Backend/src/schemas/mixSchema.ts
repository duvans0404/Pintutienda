import { z } from 'zod';

export const mixSchema = z.object({
  nombreColor: z.string().trim().min(1).max(120),
  hexResultante: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  basePaintId: z.number().int().positive(),
  estado: z.enum(['COTIZACION', 'PREPARADA']).default('COTIZACION'),
  formulaNoSQL: z.array(z.object({ pigmentId: z.number().int().positive(), mililitros: z.number().positive() })).max(100),
});
