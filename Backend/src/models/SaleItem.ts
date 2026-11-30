import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface SaleItemAttributes { id: number; saleId: number; mixId: number; descripcion: string; cantidad: number; precioUnitario: number; subtotal: number }
type SaleItemCreationAttributes = Optional<SaleItemAttributes, 'id'>;
export class SaleItem extends Model<SaleItemAttributes, SaleItemCreationAttributes> implements SaleItemAttributes {
  declare id: number; declare saleId: number; declare mixId: number; declare descripcion: string; declare cantidad: number; declare precioUnitario: number; declare subtotal: number;
}
SaleItem.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  saleId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'sales', key: 'id' } },
  mixId: { type: DataTypes.INTEGER, allowNull: false, unique: true, references: { model: 'custom_mixes', key: 'id' } },
  descripcion: { type: DataTypes.STRING(255), allowNull: false },
  cantidad: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  precioUnitario: { type: DataTypes.FLOAT, allowNull: false },
  subtotal: { type: DataTypes.FLOAT, allowNull: false },
}, { sequelize, tableName: 'sale_items', timestamps: true });
