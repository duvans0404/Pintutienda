import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface ProductAttributes {
  id: number; nombre: string; sku: string; categoria: string; categoriaId: number | null; descripcion: string | null;
  precio: number; stock: number; stockMinimo: number; activo: boolean;
}
type ProductCreationAttributes = Optional<ProductAttributes, 'id' | 'categoriaId' | 'descripcion' | 'stockMinimo' | 'activo'>;
export class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  declare id: number; declare nombre: string; declare sku: string; declare categoria: string; declare categoriaId: number | null; declare descripcion: string | null;
  declare precio: number; declare stock: number; declare stockMinimo: number; declare activo: boolean;
}
Product.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(140), allowNull: false },
  sku: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  categoria: { type: DataTypes.STRING(80), allowNull: false },
  categoriaId: { type: DataTypes.INTEGER, allowNull: true, references: { model: 'product_categories', key: 'id' } },
  descripcion: { type: DataTypes.TEXT, allowNull: true },
  precio: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0 } },
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  stockMinimo: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { sequelize, tableName: 'products', timestamps: true });
