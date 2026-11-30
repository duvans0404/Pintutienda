import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export interface FormulaIngredient { pigmentId: number; nombre: string; mililitros: number }
export type MixState = 'COTIZACION' | 'PREPARADA' | 'ENTREGADA';
interface CustomMixAttributes { id: number; nombreColor: string; hexResultante: string; basePaintId: number; userId: number; formulaNoSQL: FormulaIngredient[]; precioTotalCalculado: number; estado: MixState }
type CustomMixCreationAttributes = Optional<CustomMixAttributes, 'id' | 'estado' | 'precioTotalCalculado'>;
export class CustomMix extends Model<CustomMixAttributes, CustomMixCreationAttributes> implements CustomMixAttributes {
  declare id: number; declare nombreColor: string; declare hexResultante: string; declare basePaintId: number; declare userId: number; declare formulaNoSQL: FormulaIngredient[]; declare precioTotalCalculado: number; declare estado: MixState;
}
CustomMix.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombreColor: { type: DataTypes.STRING(120), allowNull: false },
  hexResultante: { type: DataTypes.STRING(7), allowNull: false, validate: { is: /^#[0-9a-fA-F]{6}$/ } },
  basePaintId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'base_paints', key: 'id' } },
  userId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  formulaNoSQL: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
  precioTotalCalculado: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  estado: { type: DataTypes.ENUM('COTIZACION', 'PREPARADA', 'ENTREGADA'), allowNull: false, defaultValue: 'COTIZACION' },
}, { sequelize, tableName: 'custom_mixes', timestamps: true });
