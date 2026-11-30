import type { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { createCategory, deactivateCategory, listCategories, updateCategory } from '../services/productService';

export const listProductCategories = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await listCategories());
});

export const createProductCategory = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await createCategory(req.body));
});

export const updateProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de categoría inválido.');
  res.json(await updateCategory(id, req.body));
});

export const deleteProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de categoría inválido.');
  await deactivateCategory(id);
  res.status(204).send();
});
