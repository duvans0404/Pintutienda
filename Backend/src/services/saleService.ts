import { randomUUID } from 'node:crypto';
import { Op, Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { BasePaint, CustomMix, Product, Sale, SaleItem, SaleProductItem, User } from '../models';
import { AppError } from '../middlewares/errorHandler';

interface CreateSaleInput {
  clientUserId?: number; clienteNombre?: string; clienteEmail?: string | null;
  clienteTelefono?: string | null; clienteDocumento?: string | null; direccionEntrega?: string | null;
  metodoPago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'NEQUI' | 'DAVIPLATA';
  estado: 'PAGADA' | 'PENDIENTE'; notas?: string | null; mixIds: number[];
  productos: Array<{ productoId: number; cantidad: number }>;
}

export const createSale = (sellerId: number, input: CreateSaleInput): Promise<Sale> => sequelize.transaction(async (transaction: Transaction) => {
  const customer = input.clientUserId ? await User.findByPk(input.clientUserId, { transaction }) : null;
  if (input.clientUserId && (!customer || customer.role !== 'CLIENTE')) throw new AppError(404, 'No se encontró la cuenta del cliente.');

  const mixes = await CustomMix.findAll({ where: { id: input.mixIds }, transaction });
  if (mixes.length !== input.mixIds.length) throw new AppError(404, 'Una o más mezclas no existen.');
  for (const mix of mixes) {
    if (mix.estado !== 'PREPARADA') throw new AppError(409, `La mezcla ${mix.id} no está preparada.`);
    if (customer ? mix.userId !== customer.id : mix.userId !== sellerId) {
      throw new AppError(409, `La mezcla ${mix.id} no pertenece al cliente de la venta.`);
    }
    const previousSaleItem = await SaleItem.findOne({ where: { mixId: mix.id }, transaction });
    if (previousSaleItem) throw new AppError(409, `La mezcla ${mix.id} ya fue vendida.`);
  }

  const productQuantities = new Map<number, number>();
  for (const line of input.productos) productQuantities.set(line.productoId, (productQuantities.get(line.productoId) ?? 0) + line.cantidad);
  const products: Array<{ product: Product; cantidad: number; subtotal: number }> = [];
  for (const [productId, cantidad] of productQuantities) {
    const product = await Product.findOne({ where: { id: productId, activo: true }, transaction });
    if (!product) throw new AppError(404, `Producto ${productId} no encontrado o inactivo.`);
    const lineSubtotal = Math.round(product.precio * cantidad * 100) / 100;
    products.push({ product, cantidad, subtotal: lineSubtotal });
  }

  const subtotal = Math.round((
    mixes.reduce((sum, mix) => sum + mix.precioTotalCalculado, 0) +
    products.reduce((sum, line) => sum + line.subtotal, 0)
  ) * 100) / 100;
  const sale = await Sale.create({
    numero: `PT-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`,
    clientUserId: customer?.id ?? null,
    vendedorUserId: sellerId,
    clienteNombre: input.clienteNombre ?? customer?.nombre ?? '',
    clienteEmail: input.clienteEmail ?? customer?.email ?? null,
    clienteTelefono: input.clienteTelefono ?? customer?.telefono ?? null,
    clienteDocumento: input.clienteDocumento ?? customer?.documento ?? null,
    direccionEntrega: input.direccionEntrega ?? customer?.direccion ?? null,
    metodoPago: input.metodoPago,
    estado: input.estado,
    subtotal,
    total: subtotal,
    notas: input.notas ?? null,
  }, { transaction });

  await SaleItem.bulkCreate(mixes.map((mix) => ({
    saleId: sale.id,
    mixId: mix.id,
    descripcion: `${mix.nombreColor} (${mix.hexResultante})`,
    cantidad: 1,
    precioUnitario: mix.precioTotalCalculado,
    subtotal: mix.precioTotalCalculado,
  })), { transaction });

  await SaleProductItem.bulkCreate(products.map(({ product, cantidad, subtotal: lineSubtotal }) => ({
    saleId: sale.id,
    productId: product.id,
    nombreProducto: product.nombre,
    sku: product.sku,
    cantidad,
    precioUnitario: product.precio,
    subtotal: lineSubtotal,
  })), { transaction });

  for (const { product, cantidad } of products) {
    const [updated] = await Product.update(
      { stock: sequelize.literal(`stock - ${cantidad}`) },
      { where: { id: product.id, activo: true, stock: { [Op.gte]: cantidad } }, transaction },
    );
    if (updated !== 1) throw new AppError(409, `Stock insuficiente para ${product.nombre}.`);
  }

  return sale.reload({ transaction, include: [
    { model: SaleItem, as: 'items', include: [{ model: CustomMix, as: 'mezcla' }] },
    { model: SaleProductItem, as: 'productos', include: [{ model: Product, as: 'producto' }] },
  ] });
});

const salesIncludes = [
  { model: User, as: 'cliente', attributes: ['id', 'nombre', 'email', 'telefono', 'documento'] },
  { model: User, as: 'vendedor', attributes: ['id', 'nombre', 'email'] },
  { model: SaleItem, as: 'items', include: [{ model: CustomMix, as: 'mezcla', include: [{ model: BasePaint, as: 'basePaint' }] }] },
  { model: SaleProductItem, as: 'productos', include: [{ model: Product, as: 'producto' }] },
];

export const getSaleDetails = async (id: number): Promise<Sale> => {
  const sale = await Sale.findByPk(id, { include: salesIncludes });
  if (!sale) throw new AppError(404, 'Venta no encontrada.');
  return sale;
};

export interface SaleListFilters {
  page: number; limit: number; estado?: 'PAGADA' | 'PENDIENTE' | 'ENTREGADA' | 'ANULADA';
  metodoPago?: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'NEQUI' | 'DAVIPLATA'; q?: string;
  desde?: Date; hasta?: Date; minTotal?: number; maxTotal?: number;
}
interface PaginatedSales { data: Sale[]; pagination: { page: number; limit: number; total: number; totalPages: number } }

const paginateSales = async (filters: SaleListFilters, customerId?: number): Promise<PaginatedSales> => {
  const where: Record<PropertyKey, unknown> = {};
  if (customerId !== undefined) where.clientUserId = customerId;
  if (filters.estado) where.estado = filters.estado;
  if (filters.metodoPago) where.metodoPago = filters.metodoPago;
  if (filters.minTotal !== undefined || filters.maxTotal !== undefined) where.total = {
    ...(filters.minTotal !== undefined ? { [Op.gte]: filters.minTotal } : {}),
    ...(filters.maxTotal !== undefined ? { [Op.lte]: filters.maxTotal } : {}),
  };
  if (filters.desde || filters.hasta) where.createdAt = {
    ...(filters.desde ? { [Op.gte]: filters.desde } : {}),
    ...(filters.hasta ? { [Op.lte]: filters.hasta } : {}),
  };
  if (filters.q) {
    const term = `%${filters.q}%`;
    where[Op.or] = [
      { numero: { [Op.like]: term } },
      { clienteNombre: { [Op.like]: term } },
      { clienteDocumento: { [Op.like]: term } },
      { clienteEmail: { [Op.like]: term } },
    ];
  }
  const result = await Sale.findAndCountAll({
    where, include: customerId === undefined ? salesIncludes : salesIncludes.filter((item) => item.as !== 'vendedor' && item.as !== 'cliente'),
    limit: filters.limit, offset: (filters.page - 1) * filters.limit,
    distinct: true, order: [['createdAt', 'DESC']],
  });
  return {
    data: result.rows,
    pagination: { page: filters.page, limit: filters.limit, total: result.count, totalPages: Math.ceil(result.count / filters.limit) },
  };
};

export const listSales = (filters: SaleListFilters): Promise<PaginatedSales> => paginateSales(filters);
export const listCustomerSales = (customerId: number, filters: SaleListFilters): Promise<PaginatedSales> => paginateSales(filters, customerId);

export const updateSaleStatus = async (id: number, status: 'PAGADA' | 'ENTREGADA'): Promise<Sale> => {
  const sale = await Sale.findByPk(id);
  if (!sale) throw new AppError(404, 'Venta no encontrada.');
  if (sale.estado === 'ENTREGADA') throw new AppError(409, 'La venta ya fue entregada.');
  if (status === 'ENTREGADA' && sale.estado !== 'PAGADA') throw new AppError(409, 'Registra el pago antes de entregar la venta.');
  sale.estado = status;
  await sale.save();
  return sale;
};

export const cancelSale = (id: number): Promise<Sale> => sequelize.transaction(async (transaction: Transaction) => {
  const sale = await Sale.findByPk(id, {
    transaction,
    include: [
      { model: SaleItem, as: 'items', include: [{ model: CustomMix, as: 'mezcla' }] },
      { model: SaleProductItem, as: 'productos', include: [{ model: Product, as: 'producto' }] },
    ],
  });
  if (!sale) throw new AppError(404, 'Venta no encontrada.');
  if (sale.estado === 'ANULADA') throw new AppError(409, 'La venta ya fue anulada.');
  if (sale.estado === 'ENTREGADA') throw new AppError(409, 'No se puede anular una venta entregada.');

  const saleWithItems = sale as Sale & { productos?: Array<SaleProductItem & { producto?: Product | null }> };
  for (const line of saleWithItems.productos ?? []) {
    const product = line.producto ?? await Product.findByPk(line.productId, { transaction });
    if (!product) throw new AppError(409, `No se puede restituir el producto ${line.productId}.`);
    product.stock += line.cantidad;
    await product.save({ transaction });
  }
  sale.estado = 'ANULADA';
  await sale.save({ transaction });
  return sale;
});
