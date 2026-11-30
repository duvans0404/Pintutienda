import { Product, ProductCategory } from '../models';
import { AppError } from '../middlewares/errorHandler';

type ProductInput = { categoriaId?: number; categoria?: string; [key: string]: unknown };

const resolveCategory = async (input: ProductInput): Promise<ProductCategory> => {
  const category = input.categoriaId !== undefined
    ? await ProductCategory.findByPk(input.categoriaId)
    : await ProductCategory.findOne({ where: { nombre: input.categoria } });
  if (!category || !category.activo) throw new AppError(404, 'Categoría no encontrada o inactiva.');
  return category;
};

const productValues = async (input: ProductInput): Promise<Record<string, unknown>> => {
  const category = await resolveCategory(input);
  const { categoria: _legacyName, ...values } = input;
  return { ...values, categoriaId: category.id, categoria: category.nombre };
};

export const createProduct = async (data: ProductInput): Promise<Product> => Product.create(await productValues(data) as never);

export const createCategory = async (data: object): Promise<ProductCategory> => ProductCategory.create(data as never);

export const listCategories = (): Promise<ProductCategory[]> => ProductCategory.findAll({ where: { activo: true }, order: [['nombre', 'ASC']] });

export const updateCategory = async (id: number, data: object): Promise<ProductCategory> => {
  const category = await ProductCategory.findByPk(id);
  if (!category) throw new AppError(404, 'Categoría no encontrada.');
  if ((data as { activo?: unknown }).activo === false && await Product.count({ where: { categoriaId: id } })) {
    throw new AppError(409, 'Reasigna los productos de esta categoría antes de desactivarla.');
  }
  await category.update(data);
  if (typeof (data as { nombre?: unknown }).nombre === 'string') {
    await Product.update({ categoria: category.nombre }, { where: { categoriaId: category.id } });
  }
  return category;
};

export const deactivateCategory = async (id: number): Promise<void> => {
  const category = await ProductCategory.findByPk(id);
  if (!category) throw new AppError(404, 'Categoría no encontrada.');
  if (await Product.count({ where: { categoriaId: id } })) throw new AppError(409, 'Reasigna los productos de esta categoría antes de desactivarla.');
  category.activo = false;
  await category.save();
};

export const updateProduct = async (id: number, data: object): Promise<Product> => {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError(404, 'Producto no encontrado.');
  const input = data as ProductInput;
  await product.update(input.categoriaId !== undefined || input.categoria !== undefined ? await productValues(input) : input);
  return product;
};

export const deactivateProduct = async (id: number): Promise<void> => {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError(404, 'Producto no encontrado.');
  product.activo = false;
  await product.save();
};

export const restockProduct = async (id: number, amount: number): Promise<Product> => {
  const product = await Product.findByPk(id);
  if (!product) throw new AppError(404, 'Producto no encontrado.');
  product.stock += amount;
  await product.save();
  return product;
};
