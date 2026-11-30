import { BasePaint, Pigment } from '../models';
import { AppError } from '../middlewares/errorHandler';
import { Op } from 'sequelize';
import type { Product } from '../models/Product';
import { Product as ProductModel } from '../models/Product';
import { col, where as sqlWhere } from 'sequelize';

export type InventoryKind = 'base' | 'pigment';
export interface PageQuery { page: number; limit: number }
export interface InventoryFilters extends PageQuery { q?: string; acabado?: 'MATE' | 'SATINADO' | 'BRILLANTE'; minStock?: number; maxStock?: number }
export interface ProductFilters extends PageQuery { q?: string; sku?: string; categoria?: string; categoriaId?: number; stockBajo?: boolean }
export interface PageResult<T> { data: T[]; pagination: { page: number; limit: number; total: number; totalPages: number } }

const pagination = (page: number, limit: number, total: number) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });

export const listInventory = async (kind: InventoryKind, filters: InventoryFilters): Promise<PageResult<BasePaint | Pigment>> => {
  const offset = (filters.page - 1) * filters.limit;
  const where: Record<PropertyKey, unknown> = {};
  if (filters.q) where.nombre = { [Op.like]: `%${filters.q}%` };
  if (kind === 'base') {
    if (filters.acabado) where.acabado = filters.acabado;
    if (filters.minStock !== undefined || filters.maxStock !== undefined) where.stock = {
      ...(filters.minStock !== undefined ? { [Op.gte]: filters.minStock } : {}),
      ...(filters.maxStock !== undefined ? { [Op.lte]: filters.maxStock } : {}),
    };
    const result = await BasePaint.findAndCountAll({ where, limit: filters.limit, offset, order: [['id', 'ASC']] });
    return { data: result.rows, pagination: pagination(filters.page, filters.limit, result.count) };
  }
  if (filters.minStock !== undefined || filters.maxStock !== undefined) where.stockMililitros = {
    ...(filters.minStock !== undefined ? { [Op.gte]: filters.minStock } : {}),
    ...(filters.maxStock !== undefined ? { [Op.lte]: filters.maxStock } : {}),
  };
  const result = await Pigment.findAndCountAll({ where, limit: filters.limit, offset, order: [['id', 'ASC']] });
  return { data: result.rows, pagination: pagination(filters.page, filters.limit, result.count) };
};

export const listProducts = async (filters: ProductFilters): Promise<PageResult<Product>> => {
  const where: Record<PropertyKey, unknown> = { activo: true };
  const offset = (filters.page - 1) * filters.limit;
  if (filters.q) where.nombre = { [Op.like]: `%${filters.q}%` };
  if (filters.sku) where.sku = { [Op.like]: `%${filters.sku}%` };
  if (filters.categoria) where.categoria = { [Op.like]: `%${filters.categoria}%` };
  if (filters.categoriaId) where.categoriaId = filters.categoriaId;
  if (filters.stockBajo !== undefined) where[Op.and as unknown as string] = sqlWhere(col('stock'), filters.stockBajo ? Op.lte : Op.gt, col('stockMinimo'));
  const result = await ProductModel.findAndCountAll({ where, include: [{ association: 'categoriaDetalle' }], limit: filters.limit, offset, order: [['nombre', 'ASC']] });
  return { data: result.rows, pagination: pagination(filters.page, filters.limit, result.count) };
};

export const createInventory = async (kind: InventoryKind, data: Record<string, unknown>): Promise<BasePaint | Pigment> =>
  kind === 'base' ? BasePaint.create(data as never) : Pigment.create(data as never);

export const updateInventory = async (kind: InventoryKind, id: number, data: Record<string, unknown>): Promise<BasePaint | Pigment> => {
  if (kind === 'base') {
    const item = await BasePaint.findByPk(id);
    if (!item) throw new AppError(404, 'Base de pintura no encontrada.');
    await item.update(data);
    return item;
  }
  const item = await Pigment.findByPk(id);
  if (!item) throw new AppError(404, 'Pigmento no encontrado.');
  await item.update(data);
  return item;
};

export const deleteInventory = async (kind: InventoryKind, id: number): Promise<void> => {
  const item = kind === 'base' ? await BasePaint.findByPk(id) : await Pigment.findByPk(id);
  if (!item) throw new AppError(404, 'Elemento de inventario no encontrado.');
  await item.destroy();
};

export const reloadStock = async (kind: 'base' | 'pigment', id: number, amount: number): Promise<BasePaint | Pigment> => {
  if (kind === 'base') {
    const item = await BasePaint.findByPk(id); if (!item) throw new AppError(404, 'Base de pintura no encontrada.');
    item.stock += amount; await item.save(); return item;
  }
  const item = await Pigment.findByPk(id); if (!item) throw new AppError(404, 'Pigmento no encontrado.');
  item.stockMililitros += amount; await item.save(); return item;
};
