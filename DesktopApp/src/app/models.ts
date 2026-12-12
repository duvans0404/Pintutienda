export interface Category {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activo: boolean;
}

export interface Product {
  id: number;
  nombre: string;
  sku: string;
  categoria: string;
  categoriaId: number | null;
  precio: number;
  stock: number;
  stockMinimo: number;
  descripcion?: string | null;
  categoriaDetalle?: Category;
}

export interface User {
  id: number;
  nombre: string;
  email: string;
  role: string;
}

export interface SaleLine {
  id: number;
  nombreProducto?: string;
  sku?: string;
  descripcion?: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Sale {
  id: number;
  numero: string;
  clienteNombre: string;
  metodoPago: PaymentMethod | string;
  estado: SaleStatus | string;
  subtotal?: number;
  total: number;
  notas?: string | null;
  createdAt: string;
  productos?: SaleLine[];
  items?: SaleLine[];
}

export interface PaginatedSales {
  data: Sale[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SalesReport {
  cantidadVentas: number;
  totalIngresos: number;
  ventas: Sale[];
  productosMasVendidos: Array<{
    nombreProducto: string;
    sku: string;
    cantidad: number;
    subtotal: number;
  }>;
}

export type AppSection = 'ventas' | 'historial' | 'productos' | 'categorias' | 'reportes';
export type PaymentMethod = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'NEQUI' | 'DAVIPLATA';
export type SaleStatus = 'PAGADA' | 'PENDIENTE' | 'ENTREGADA' | 'ANULADA';

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
  onConfirm: () => void;
}
