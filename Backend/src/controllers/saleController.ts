import type { Request, Response } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { cancelSale, createSale, getSaleDetails, listCustomerSales, listSales, updateSaleStatus, type SaleListFilters } from '../services/saleService';
import { getSalesReport, type SalesReportRange } from '../services/reportService';

export const createSaleController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, 'Autenticación requerida.');
  res.status(201).json(await createSale(req.user.id, req.body));
});

export const listSalesController = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await listSales(res.locals.validatedQuery as SaleListFilters));
});

export const salesReportController = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await getSalesReport(res.locals.validatedQuery as SalesReportRange));
});

export const saleDetailsController = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de venta inválido.');
  res.json(await getSaleDetails(id));
});

export const mySalesController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, 'Autenticación requerida.');
  res.json(await listCustomerSales(req.user.id, res.locals.validatedQuery as SaleListFilters));
});

export const updateSaleStatusController = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de venta inválido.');
  res.json(await updateSaleStatus(id, req.body.estado));
});

export const cancelSaleController = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, 'ID de venta inválido.');
  res.json(await cancelSale(id));
});
