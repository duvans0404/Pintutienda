import type { ErrorRequestHandler } from 'express';
import { DatabaseError, UniqueConstraintError, ValidationError } from 'sequelize';
import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(public readonly statusCode: number, message: string) { super(message); this.name = 'AppError'; }
}

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof AppError) { res.status(error.statusCode).json({ error: error.message }); return; }
  if (error instanceof UniqueConstraintError) {
    const fields = Object.keys(error.fields ?? {});
    const message = fields.includes('email') ? 'El correo ya está registrado.'
      : fields.includes('sku') ? 'El SKU ya está registrado.'
      : fields.includes('nombre') ? 'Ya existe una categoría con ese nombre.'
      : 'El registro ya existe.';
    res.status(409).json({ error: message }); return;
  }
  if (error instanceof DatabaseError && error.message.includes('sale_items.mixId')) {
    res.status(409).json({ error: 'Una o más mezclas ya fueron vendidas.' }); return;
  }
  if (error instanceof ValidationError) { res.status(400).json({ error: error.message }); return; }
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Payload inválido.', details: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })) });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor.' });
};
