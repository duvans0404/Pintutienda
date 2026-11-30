import { DataTypes, QueryTypes } from 'sequelize';
import { sequelize } from './database';
import { ProductCategory } from '../models/ProductCategory';

// Sequelize sync crea las tablas nuevas, pero no añade columnas a una tabla
// existente sin alter. Esta migración pequeña conserva las cuentas anteriores.
export async function syncDatabase(): Promise<void> {
  await sequelize.sync();
  const query = sequelize.getQueryInterface();
  const users = await query.describeTable('users');
  if (!users.telefono) await query.addColumn('users', 'telefono', { type: DataTypes.STRING(30), allowNull: true });
  if (!users.documento) await query.addColumn('users', 'documento', { type: DataTypes.STRING(40), allowNull: true });
  if (!users.direccion) await query.addColumn('users', 'direccion', { type: DataTypes.STRING(255), allowNull: true });
  const products = await query.describeTable('products');
  if (!products.categoriaId) await query.addColumn('products', 'categoriaId', {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'product_categories', key: 'id' },
  });
  const legacyCategories = await sequelize.query<{ categoria: string }>(
    'SELECT DISTINCT categoria FROM products WHERE categoriaId IS NULL',
    { type: QueryTypes.SELECT },
  );
  for (const { categoria } of legacyCategories) {
    const [category] = await ProductCategory.findOrCreate({ where: { nombre: categoria.trim() }, defaults: { nombre: categoria.trim() } });
    await query.sequelize.query('UPDATE products SET categoriaId = :categoryId WHERE categoria = :nombre AND categoriaId IS NULL', {
      replacements: { categoryId: category.id, nombre: categoria },
    });
  }
  await sequelize.sync();
}
