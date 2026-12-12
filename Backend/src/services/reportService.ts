import { Op } from 'sequelize';
import { Sale, SaleProductItem } from '../models';

export interface SalesReportRange { desde: Date; hasta: Date }

export const getSalesReport = async ({ desde, hasta }: SalesReportRange) => {
  const sales = await Sale.findAll({
    where: { createdAt: { [Op.between]: [desde, hasta] }, estado: { [Op.in]: ['PAGADA', 'ENTREGADA'] } } as never,
    attributes: ['id', 'numero', 'clienteNombre', 'metodoPago', 'estado', 'total', 'createdAt'],
    include: [{ model: SaleProductItem, as: 'productos', attributes: ['nombreProducto', 'sku', 'cantidad', 'subtotal'], required: false }],
    order: [['createdAt', 'DESC']],
  });

  const products = new Map<string, { nombreProducto: string; sku: string; cantidad: number; subtotal: number }>();
  const data = sales.map((sale) => {
    const row = sale.get({ plain: true }) as unknown as {
      id: number; numero: string; clienteNombre: string; metodoPago: string; estado: string; total: number; createdAt: Date;
      productos?: Array<{ nombreProducto: string; sku: string; cantidad: number; subtotal: number }>;
    };
    for (const item of row.productos ?? []) {
      const key = `${item.sku}:${item.nombreProducto}`;
      const total = products.get(key) ?? { nombreProducto: item.nombreProducto, sku: item.sku, cantidad: 0, subtotal: 0 };
      total.cantidad += item.cantidad;
      total.subtotal += item.subtotal;
      products.set(key, total);
    }
    return row;
  });

  return {
    cantidadVentas: data.length,
    totalIngresos: data.reduce((sum, sale) => sum + sale.total, 0),
    ventas: data,
    productosMasVendidos: [...products.values()].sort((a, b) => b.cantidad - a.cantidad).slice(0, 10),
  };
};
