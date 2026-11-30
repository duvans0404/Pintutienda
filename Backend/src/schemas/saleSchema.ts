import { z } from 'zod';

export const saleSchema = z.object({
  clientUserId: z.number().int().positive().optional(),
  clienteNombre: z.string().trim().min(2).max(120).optional(),
  clienteEmail: z.string().trim().email().max(254).optional().nullable(),
  clienteTelefono: z.string().trim().max(30).optional().nullable(),
  clienteDocumento: z.string().trim().max(40).optional().nullable(),
  direccionEntrega: z.string().trim().max(255).optional().nullable(),
  metodoPago: z.enum(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'NEQUI', 'DAVIPLATA']),
  estado: z.enum(['PAGADA', 'PENDIENTE']).default('PAGADA'),
  notas: z.string().trim().max(1000).optional().nullable(),
  mixIds: z.array(z.number().int().positive()).max(50).default([]),
  productos: z.array(z.object({ productoId: z.number().int().positive(), cantidad: z.number().int().positive() })).max(100).default([]),
}).superRefine((data, ctx) => {
  if (!data.clientUserId && !data.clienteNombre) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['clienteNombre'], message: 'Escribe el nombre del cliente o selecciona su cuenta.' });
  if (new Set(data.mixIds).size !== data.mixIds.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mixIds'], message: 'No repitas mezclas en la venta.' });
  if (data.mixIds.length === 0 && data.productos.length === 0) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['productos'], message: 'Agrega al menos una mezcla o un producto a la venta.' });
});

export const saleStatusSchema = z.object({ estado: z.enum(['PAGADA', 'ENTREGADA']) });
