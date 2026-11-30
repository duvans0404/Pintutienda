import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { sequelize } from './config/database';
import { syncDatabase } from './config/syncDatabase';
import { User, BasePaint, Pigment, Product, ProductCategory } from './models';

async function seed(): Promise<void> {
  await sequelize.authenticate();
  await syncDatabase();
  const email = (process.env.ADMIN_EMAIL ?? 'admin@pintutienda.local').toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? 'Admin1234!';
  const [admin] = await User.findOrCreate({ where: { email }, defaults: {
    nombre: process.env.ADMIN_NAME ?? 'Administrador', email, password: await bcrypt.hash(password, 12), role: 'ADMIN', refreshToken: null,
  } });
  for (const item of [
    { nombre: 'Blanco Pastel', acabado: 'MATE' as const, presentacionLitros: 1, stock: 30, precioBase: 25000 },
    { nombre: 'Base Neutra', acabado: 'SATINADO' as const, presentacionLitros: 1, stock: 20, precioBase: 28000 },
  ]) await BasePaint.findOrCreate({ where: { nombre: item.nombre, presentacionLitros: item.presentacionLitros }, defaults: item });
  for (const item of [
    { nombre: 'Óxido Rojo', codigoHex: '#9B1B30', stockMililitros: 2000, precioPorMililitro: 45 },
    { nombre: 'Azul Ftalo', codigoHex: '#000F89', stockMililitros: 2000, precioPorMililitro: 55 },
    { nombre: 'Amarillo Óxido', codigoHex: '#C99700', stockMililitros: 2000, precioPorMililitro: 40 },
    { nombre: 'Negro Humo', codigoHex: '#222222', stockMililitros: 2000, precioPorMililitro: 35 },
  ]) await Pigment.findOrCreate({ where: { nombre: item.nombre }, defaults: item });
  const [applicationCategory] = await ProductCategory.findOrCreate({ where: { nombre: 'Aplicación' }, defaults: { nombre: 'Aplicación' } });
  for (const item of [
    { nombre: 'Brocha 2 pulgadas', sku: 'BRO-002', categoria: applicationCategory.nombre, categoriaId: applicationCategory.id, descripcion: 'Brocha para pinturas y barnices', precio: 12000, stock: 25, stockMinimo: 5, activo: true },
    { nombre: 'Rodillo 9 pulgadas', sku: 'ROD-009', categoria: applicationCategory.nombre, categoriaId: applicationCategory.id, descripcion: 'Rodillo para superficies lisas', precio: 18000, stock: 18, stockMinimo: 4, activo: true },
  ]) await Product.findOrCreate({ where: { sku: item.sku }, defaults: item });
  console.info(`Seed completado. Admin: ${admin.email} / contraseña configurada en ADMIN_PASSWORD.`);
}

seed().catch((error: unknown) => { console.error('Error ejecutando seed:', error); process.exitCode = 1; }).finally(async () => sequelize.close());
