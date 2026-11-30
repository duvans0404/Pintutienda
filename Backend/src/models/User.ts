import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

export type UserRole = 'ADMIN' | 'VENDEDOR' | 'CLIENTE';
interface UserAttributes { id: number; nombre: string; email: string; password: string; role: UserRole; telefono: string | null; documento: string | null; direccion: string | null; refreshToken: string | null }
type UserCreationAttributes = Optional<UserAttributes, 'id' | 'role' | 'telefono' | 'documento' | 'direccion' | 'refreshToken'>;

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: number;
  declare nombre: string;
  declare email: string;
  declare password: string;
  declare role: UserRole;
  declare telefono: string | null;
  declare documento: string | null;
  declare direccion: string | null;
  declare refreshToken: string | null;
}

User.init({
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true, validate: { isEmail: true } },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('ADMIN', 'VENDEDOR', 'CLIENTE'), allowNull: false, defaultValue: 'CLIENTE' },
  telefono: { type: DataTypes.STRING(30), allowNull: true },
  documento: { type: DataTypes.STRING(40), allowNull: true },
  direccion: { type: DataTypes.STRING(255), allowNull: true },
  refreshToken: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
}, { sequelize, tableName: 'users', timestamps: true });
