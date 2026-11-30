import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type PaymentMethod = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'NEQUI' | 'DAVIPLATA';
export type SaleStatus = 'PAGADA' | 'PENDIENTE' | 'ENTREGADA' | 'ANULADA';
interface SaleAttributes {
  id: number; numero: string; clientUserId: number | null; vendedorUserId: number;
  clienteNombre: string; clienteEmail: string | null; clienteTelefono: string | null;
  clienteDocumento: string | null; direccionEntrega: string | null;
  metodoPago: PaymentMethod; estado: SaleStatus; subtotal: number; total: number; notas: string | null;
}
type SaleCreationAttributes = Optional<SaleAttributes, 'id' | 'numero' | 'estado' | 'notas'>;
export class Sale extends Model<SaleAttributes, SaleCreationAttributes> implements SaleAttributes {
  declare id: number; declare numero: string; declare clientUserId: number | null; declare vendedorUserId: number;
  declare clienteNombre: string; declare clienteEmail: string | null; declare clienteTelefono: string | null;
  declare clienteDocumento: string | null; declare direccionEntrega: string | null;
  declare metodoPago: PaymentMethod; declare estado: SaleStatus; declare subtotal: number; declare total: number; declare notas: string | null;
}
Sale.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  numero: { type: DataTypes.STRING(40), allowNull: false, unique: true },
  clientUserId: { type: DataTypes.INTEGER, allowNull: true, references: { model: 'users', key: 'id' } },
  vendedorUserId: { type: DataTypes.INTEGER, allowNull: false, references: { model: 'users', key: 'id' } },
  clienteNombre: { type: DataTypes.STRING(120), allowNull: false },
  clienteEmail: { type: DataTypes.STRING(254), allowNull: true, validate: { isEmail: true } },
  clienteTelefono: { type: DataTypes.STRING(30), allowNull: true },
  clienteDocumento: { type: DataTypes.STRING(40), allowNull: true },
  direccionEntrega: { type: DataTypes.STRING(255), allowNull: true },
  metodoPago: { type: DataTypes.ENUM('EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'NEQUI', 'DAVIPLATA'), allowNull: false },
  estado: { type: DataTypes.ENUM('PAGADA', 'PENDIENTE', 'ENTREGADA', 'ANULADA'), allowNull: false, defaultValue: 'PAGADA' },
  subtotal: { type: DataTypes.FLOAT, allowNull: false },
  total: { type: DataTypes.FLOAT, allowNull: false },
  notas: { type: DataTypes.TEXT, allowNull: true },
}, { sequelize, tableName: 'sales', timestamps: true });
