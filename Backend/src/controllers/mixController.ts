import type { Request, Response } from 'express';
import { CustomMix, User, BasePaint } from '../models';
import { asyncHandler } from '../middlewares/asyncHandler';
import { AppError } from '../middlewares/errorHandler';
import { createMix } from '../services/mixService';

export const createMixController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, 'Autenticación requerida.');
  res.status(201).json(await createMix(req.user.id, req.body));
});
export const myMixesController = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError(401, 'Autenticación requerida.');
  res.json(await CustomMix.findAll({ where: { userId: req.user.id }, include: [{ model: BasePaint, as: 'basePaint' }], order: [['createdAt', 'DESC']] }));
});
export const allMixesController = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await CustomMix.findAll({ include: [{ model: User, as: 'usuario', attributes: ['id', 'nombre', 'email'] }, { model: BasePaint, as: 'basePaint' }], order: [['createdAt', 'DESC']] }));
});
