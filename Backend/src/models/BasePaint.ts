import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type PaintFinish = 'MATE' | 'SATINADO' | 'BRILLANTE';
interface BasePaintAttributes { id: number; nombre: string; acabado: PaintFinish; presentacionLitros: number; stock: number; precioBase: number }
type BasePaintCreationAttributes = Optional<BasePaintAttributes, 'id'>;
export class BasePaint extends Model<BasePaintAttributes, BasePaintCreationAttributes> implements BasePaintAttributes {
  declare id: number; declare nombre: string; declare acabado: PaintFinish; declare presentacionLitros: number; declare stock: number; declare precioBase: number;
}
BasePaint.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  acabado: { type: DataTypes.ENUM('MATE', 'SATINADO', 'BRILLANTE'), allowNull: false },
  presentacionLitros: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0.1 } },
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  precioBase: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0 } },
}, { sequelize, tableName: 'base_paints', timestamps: true });
