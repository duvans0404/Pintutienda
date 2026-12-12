import { z } from 'zod';

export const basePaintSchema = z.object({ nombre: z.string().trim().min(1).max(120), acabado: z.enum(['MATE', 'SATINADO', 'BRILLANTE']), presentacionLitros: z.number().positive(), stock: z.number().int().nonnegative(), precioBase: z.number().nonnegative() });
export const pigmentSchema = z.object({ nombre: z.string().trim().min(1).max(120), codigoHex: z.string().regex(/^#[0-9a-fA-F]{6}$/), stockMililitros: z.number().nonnegative(), precioPorMililitro: z.number().nonnegative() });
export const stockSchema = z.object({ cantidad: z.number().positive() });
export const baseStockSchema = z.object({ cantidad: z.number().int().positive() });
export const productSchema = z.object({
  nombre: z.string().trim().min(1).max(140),
  sku: z.string().trim().min(1).max(60),
  categoriaId: z.number().int().positive().optional(),
  categoria: z.string().trim().min(1).max(80).optional(),
  descripcion: z.string().trim().max(2000).optional().nullable(),
  precio: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  stockMinimo: z.number().int().nonnegative().optional(),
  activo: z.boolean().optional(),
});
export const createProductSchema = productSchema.refine((product) => product.categoriaId !== undefined || product.categoria !== undefined, {
  path: ['categoriaId'], message: 'Selecciona una categoría existente.',
});

export const productCategorySchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  descripcion: z.string().trim().max(500).optional().nullable(),
  activo: z.boolean().optional(),
});
