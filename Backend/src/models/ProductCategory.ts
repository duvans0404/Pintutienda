import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface ProductCategoryAttributes { id: number; nombre: string; descripcion: string | null; activo: boolean }
type ProductCategoryCreationAttributes = Optional<ProductCategoryAttributes, 'id' | 'descripcion' | 'activo'>;

export class ProductCategory extends Model<ProductCategoryAttributes, ProductCategoryCreationAttributes> implements ProductCategoryAttributes {
  declare id: number;
  declare nombre: string;
  declare descripcion: string | null;
  declare activo: boolean;
}

ProductCategory.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(80), allowNull: false, unique: true },
  descripcion: { type: DataTypes.STRING(500), allowNull: true },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { sequelize, tableName: 'product_categories', timestamps: true });
