import type { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { createInventory as createInventoryService, deleteInventory as deleteInventoryService, listInventory as listInventoryService, reloadStock, updateInventory as updateInventoryService, type InventoryFilters, type InventoryKind } from '../services/inventoryService';

export const listInventory = (kind: InventoryKind) => asyncHandler(async (_req: Request, res: Response) => {
  res.json(await listInventoryService(kind, res.locals.validatedQuery as InventoryFilters));
});
export const createInventory = (kind: InventoryKind) => asyncHandler(async (req: Request, res: Response) => {
  res.status(201).json(await createInventoryService(kind, req.body));
});
export const updateInventory = (kind: InventoryKind) => asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID inválido.');
  res.json(await updateInventoryService(kind, id, req.body));
});
export const deleteInventory = (kind: InventoryKind) => asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID inválido.');
  await deleteInventoryService(kind, id); res.status(204).send();
});
export const reloadInventoryStock = (kind: InventoryKind) => asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id); if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID inválido.');
  res.json(await reloadStock(kind, id, req.body.cantidad as number));
});
