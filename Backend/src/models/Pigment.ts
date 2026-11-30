import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface PigmentAttributes { id: number; nombre: string; codigoHex: string; stockMililitros: number; precioPorMililitro: number }
type PigmentCreationAttributes = Optional<PigmentAttributes, 'id'>;
export class Pigment extends Model<PigmentAttributes, PigmentCreationAttributes> implements PigmentAttributes {
  declare id: number; declare nombre: string; declare codigoHex: string; declare stockMililitros: number; declare precioPorMililitro: number;
}
Pigment.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  codigoHex: { type: DataTypes.STRING(7), allowNull: false, validate: { is: /^#[0-9a-fA-F]{6}$/ } },
  stockMililitros: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  precioPorMililitro: { type: DataTypes.FLOAT, allowNull: false, validate: { min: 0 } },
}, { sequelize, tableName: 'pigments', timestamps: true });
