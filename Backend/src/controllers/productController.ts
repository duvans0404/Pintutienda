import type { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { createProduct as createProductService, deactivateProduct, restockProduct as restockProductService, updateProduct as updateProductService } from '../services/productService';
import { listProducts as listProductsService, type ProductFilters } from '../services/inventoryService';

export const listProducts = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await listProductsService(res.locals.validatedQuery as ProductFilters));
});
export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await createProductService(req.body));
});
export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de producto inválido.');
  res.json(await updateProductService(id, req.body));
});
export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de producto inválido.');
  await deactivateProduct(id);
  res.status(204).send();
});
export const restockProduct = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de producto inválido.');
  res.json(await restockProductService(id, req.body.cantidad as number));
});
