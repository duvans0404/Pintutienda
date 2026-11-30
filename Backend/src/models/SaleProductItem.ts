import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface SaleProductItemAttributes { id: number; saleId: number; productId: number; nombreProducto: string; sku: string; cantidad: number; precioUnitario: number; subtotal: number }
type SaleProductItemCreationAttributes = Optional<SaleProductItemAttributes, 'id'>;
export class SaleProductItem extends Model<SaleProductItemAttributes, SaleProductItemCreationAttributes> implements SaleProductItemAttributes {
  declare id: number; declare saleId: number; declare productId: number; declare nombreProducto: string; declare sku: string; declare cantidad: number; declare precioUnitario: number; declare subtotal: number;
}
SaleProductItem.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  saleId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'sales', key: 'id' } },
  productId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'products', key: 'id' } },
  nombreProducto: { type: DataTypes.STRING(140), allowNull: false },
  sku: { type: DataTypes.STRING(60), allowNull: false },
  cantidad: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  precioUnitario: { type: DataTypes.FLOAT, allowNull: false },
  subtotal: { type: DataTypes.FLOAT, allowNull: false },
}, { sequelize, tableName: 'sale_product_items', timestamps: true });
