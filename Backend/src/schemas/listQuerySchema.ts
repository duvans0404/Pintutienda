import { z } from 'zod';

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};
const dateInput = z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Fecha inválida.');

export const salesListQuerySchema = z.object({
  ...pagination,
  estado: z.enum(['PAGADA', 'PENDIENTE', 'ENTREGADA', 'ANULADA']).optional(),
  metodoPago: z.enum(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'NEQUI', 'DAVIPLATA']).optional(),
  q: z.string().trim().max(120).optional(),
  desde: dateInput.optional().transform((value) => value ? new Date(value) : undefined),
  hasta: dateInput.optional().transform((value) => {
    if (!value) return undefined;
    const date = new Date(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
    return date;
  }),
  minTotal: z.coerce.number().nonnegative().optional(),
  maxTotal: z.coerce.number().nonnegative().optional(),
}).superRefine((query, ctx) => {
  if (query.desde && query.hasta && query.desde > query.hasta) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['hasta'], message: '`hasta` debe ser posterior a `desde`.' });
  if (query.minTotal !== undefined && query.maxTotal !== undefined && query.minTotal > query.maxTotal) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['maxTotal'], message: '`maxTotal` debe ser mayor o igual a `minTotal`.' });
});

export const salesReportQuerySchema = z.object({
  desde: dateInput.transform((value) => new Date(value)),
  hasta: dateInput.transform((value) => {
    const date = new Date(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
    return date;
  }),
}).superRefine((query, ctx) => {
  if (query.desde > query.hasta) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['hasta'], message: '`hasta` debe ser posterior a `desde`.' });
});

export const basePaintListQuerySchema = z.object({
  ...pagination,
  q: z.string().trim().max(120).optional(),
  acabado: z.enum(['MATE', 'SATINADO', 'BRILLANTE']).optional(),
  minStock: z.coerce.number().int().nonnegative().optional(),
  maxStock: z.coerce.number().int().nonnegative().optional(),
}).superRefine((query, ctx) => {
  if (query.minStock !== undefined && query.maxStock !== undefined && query.minStock > query.maxStock) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['maxStock'], message: '`maxStock` debe ser mayor o igual a `minStock`.' });
});

export const pigmentListQuerySchema = z.object({
  ...pagination,
  q: z.string().trim().max(120).optional(),
  minStock: z.coerce.number().nonnegative().optional(),
  maxStock: z.coerce.number().nonnegative().optional(),
}).superRefine((query, ctx) => {
  if (query.minStock !== undefined && query.maxStock !== undefined && query.minStock > query.maxStock) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['maxStock'], message: '`maxStock` debe ser mayor o igual a `minStock`.' });
});

export const productListQuerySchema = z.object({
  ...pagination,
  q: z.string().trim().max(140).optional(),
  sku: z.string().trim().max(60).optional(),
  categoria: z.string().trim().max(80).optional(),
  categoriaId: z.coerce.number().int().positive().optional(),
  stockBajo: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});
