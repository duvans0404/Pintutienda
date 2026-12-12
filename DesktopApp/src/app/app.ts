import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { timeout } from 'rxjs';
import { IconComponent, IconName } from './components/icon.component';
import {
  AppSection,
  Category,
  ConfirmDialogState,
  PaginatedSales,
  PaymentMethod,
  Product,
  Sale,
  SalesReport,
  User,
} from './models';

interface PaymentMethodOption {
  value: PaymentMethod;
  label: string;
  icon: IconName;
}

type ReportPreset = 'today' | 'week' | 'month' | 'prevMonth' | 'custom';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, IconComponent],
  styleUrls: ['./app.css', './navigation.css'],
  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  @ViewChild('productSearchInput') private productSearchInput?: ElementRef<HTMLInputElement>;
  private readonly http = inject(HttpClient);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private toastTimer?: ReturnType<typeof setTimeout>;

  readonly api = '/api';
  readonly currentYear = new Date().getFullYear();

  readonly paymentMethods: PaymentMethodOption[] = [
    { value: 'EFECTIVO', label: 'Efectivo', icon: 'cash' },
    { value: 'TARJETA', label: 'Tarjeta', icon: 'card' },
    { value: 'TRANSFERENCIA', label: 'Transfer.', icon: 'bank' },
    { value: 'NEQUI', label: 'Nequi', icon: 'phone' },
    { value: 'DAVIPLATA', label: 'Daviplata', icon: 'phone' },
  ];

  readonly navItems: Array<{ id: AppSection; label: string; icon: IconName }> = [
    { id: 'ventas', label: 'Punto de venta', icon: 'pos' },
    { id: 'historial', label: 'Historial', icon: 'history' },
    { id: 'productos', label: 'Productos', icon: 'products' },
    { id: 'categorias', label: 'Categorías', icon: 'categories' },
    { id: 'reportes', label: 'Reportes', icon: 'reports' },
  ];

  darkMode = (localStorage.getItem('pintu-rueda-theme') ?? localStorage.getItem('pintutienda-theme')) === 'dark';
  showPassword = false;
  showConfirmPassword = false;

  productModalOpen = false;
  categoryModalOpen = false;
  editingProduct?: Product;
  editingCategory?: Category;
  confirmDialog?: ConfirmDialogState;

  setupRequired = false;
  showSetupPanel = false;
  ready = false;
  loading = false;
  token = '';
  user?: User;
  error = '';
  notice = '';
  lastCompletedSale?: Sale;

  section: AppSection = this.getSavedSection();
  products: Product[] = [];
  categories: Category[] = [];
  sales: Sale[] = [];
  salesHistory: Sale[] = [];

  salesQuery = '';
  salesStatus = '';
  salesPaymentMethod = '';
  salesFrom = '';
  salesTo = '';
  salesPage = 1;
  salesTotalPages = 1;
  salesTotal = 0;

  productQuery = '';
  productCategoryFilter: number | null = null;
  lowStockOnly = false;
  categoryQuery = '';

  reportPreset: ReportPreset = 'month';
  reportFrom = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA');
  reportTo = new Date().toLocaleDateString('en-CA');
  reportData?: SalesReport;
  reportLoading = false;

  selectedSale?: Sale;
  saleDetailsLoading = false;

  cart: Record<number, number> = {};
  productSearch = '';
  posCategoryId: number | null = null;

  saleForm: { clienteNombre: string; metodoPago: PaymentMethod; estado: 'PAGADA' | 'PENDIENTE'; notas: string } = {
    clienteNombre: '',
    metodoPago: 'EFECTIVO',
    estado: 'PAGADA',
    notas: '',
  };

  loginForm = { email: '', password: '' };
  setupForm = { nombre: '', email: '', password: '', confirmar: '' };
  categoryForm = { nombre: '', descripcion: '' };
  productForm = { nombre: '', sku: '', categoriaId: 0, descripcion: '', precio: 0, stock: 0, stockMinimo: 0 };

  get isAdmin(): boolean {
    return this.user?.role === 'ADMIN';
  }

  get lowStockCount(): number {
    return this.products.filter((product) => product.stock <= product.stockMinimo).length;
  }

  get outOfStockCount(): number {
    return this.products.filter((product) => product.stock <= 0).length;
  }

  get visibleProducts(): Product[] {
    const query = this.productQuery.trim().toLocaleLowerCase();
    return this.products.filter(
      (product) =>
        (!query ||
          product.nombre.toLocaleLowerCase().includes(query) ||
          product.sku.toLocaleLowerCase().includes(query)) &&
        (this.productCategoryFilter === null || product.categoriaId === this.productCategoryFilter) &&
        (!this.lowStockOnly || product.stock <= product.stockMinimo),
    );
  }

  get visibleCategories(): Category[] {
    const query = this.categoryQuery.trim().toLocaleLowerCase();
    if (!query) return this.categories;
    return this.categories.filter(
      (category) =>
        category.nombre.toLocaleLowerCase().includes(query) ||
        (category.descripcion ?? '').toLocaleLowerCase().includes(query),
    );
  }

  get reportAverage(): number {
    return this.reportData?.cantidadVentas ? this.reportData.totalIngresos / this.reportData.cantidadVentas : 0;
  }

  get maxTopProductQty(): number {
    const list = this.reportData?.productosMasVendidos ?? [];
    return list.reduce((max, item) => Math.max(max, item.cantidad), 1);
  }

  get availableProducts(): Product[] {
    const query = this.productSearch.trim().toLocaleLowerCase();
    return this.products.filter(
      (p) =>
        p.stock > 0 &&
        (this.posCategoryId === null || p.categoriaId === this.posCategoryId) &&
        (!query || p.nombre.toLocaleLowerCase().includes(query) || p.sku.toLocaleLowerCase().includes(query)),
    );
  }

  get cartEntries(): Array<{ product: Product; quantity: number }> {
    return Object.entries(this.cart)
      .map(([id, quantity]) => ({ product: this.products.find((p) => p.id === Number(id))!, quantity }))
      .filter((entry) => !!entry.product);
  }

  get cartTotal(): number {
    return this.cartEntries.reduce((sum, item) => sum + item.product.precio * item.quantity, 0);
  }

  get cartCount(): number {
    return Object.values(this.cart).reduce((sum, quantity) => sum + quantity, 0);
  }

  get hasSalesFilters(): boolean {
    return Boolean(
      this.salesQuery.trim() || this.salesStatus || this.salesPaymentMethod || this.salesFrom || this.salesTo,
    );
  }

  productsInCategory(categoryId: number): number {
    return this.products.filter((product) => product.categoriaId === categoryId).length;
  }

  stockStatus(product: Product): 'out' | 'low' | 'ok' {
    if (product.stock <= 0) return 'out';
    if (product.stock <= product.stockMinimo) return 'low';
    return 'ok';
  }

  stockStatusLabel(product: Product): string {
    if (product.stock <= 0) return 'Agotado';
    if (product.stock <= product.stockMinimo) return `${product.stock} uds · Bajo`;
    return `${product.stock} uds`;
  }

  paymentLabel(method: string): string {
    const found = this.paymentMethods.find((m) => m.value === method);
    if (found) return found.label === 'Transfer.' ? 'Transferencia' : found.label;
    return method;
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'PAGADA':
        return 'Pagada';
      case 'PENDIENTE':
        return 'Pendiente';
      case 'ENTREGADA':
        return 'Entregada';
      case 'ANULADA':
        return 'Anulada';
      default:
        return status;
    }
  }

  toggleTheme(): void {
    this.darkMode = !this.darkMode;
    localStorage.setItem('pintu-rueda-theme', this.darkMode ? 'dark' : 'light');
    this.refreshView();
  }

  ngOnInit(): void {
    this.http
      .get<{ setupRequired: boolean }>(`${this.api}/auth/bootstrap/status`)
      .pipe(timeout({ first: 10_000 }))
      .subscribe({
        next: (result) => {
          this.setupRequired = result.setupRequired;
          this.ready = true;
          this.refreshView();
        },
        error: () => {
          this.setError('No se pudo conectar con el servidor local. Cierra y vuelve a abrir Pintu Rueda.');
          this.ready = true;
          this.refreshView();
        },
      });
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
  }

  submitSetup(): void {
    this.clearToasts();
    if (this.setupForm.password !== this.setupForm.confirmar) {
      this.setError('Las contraseñas no coinciden.');
      return;
    }
    this.loading = true;
    const endpoint = this.setupRequired ? `${this.api}/auth/bootstrap/admin` : `${this.api}/auth/register`;
    this.http
      .post(endpoint, {
        nombre: this.setupForm.nombre,
        email: this.setupForm.email,
        password: this.setupForm.password,
      })
      .subscribe({
        next: () => {
          this.showSetupPanel = false;
          this.setupRequired = false;
          this.login(this.setupForm.email, this.setupForm.password);
        },
        error: (e) => {
          this.loading = false;
          this.showError(e, 'No se pudo completar el registro.');
        },
      });
  }

  submitLogin(): void {
    this.login(this.loginForm.email, this.loginForm.password);
  }

  private login(email: string, password: string): void {
    this.clearToasts();
    this.loading = true;
    this.http
      .post<{ accessToken: string; user: User }>(`${this.api}/auth/login`, { email, password }, { withCredentials: true })
      .subscribe({
        next: (result) => {
          this.token = result.accessToken;
          this.user = result.user;
          this.loading = false;
          this.showPassword = false;
          this.showConfirmPassword = false;
          this.refreshView();
          this.loadCatalog();
          this.loadSales();
          if (this.section === 'historial') this.loadSalesHistory();
          if (this.section === 'reportes') this.loadReport();
          if (this.section === 'ventas') this.focusProductSearch();
        },
        error: (e) => {
          this.loading = false;
          this.showError(e, 'No se pudo iniciar sesión.');
        },
      });
  }

  logout(): void {
    this.http
      .post(`${this.api}/auth/logout`, {}, { headers: this.authHeaders(), withCredentials: true })
      .subscribe({ complete: () => this.clearSession(), error: () => this.clearSession() });
  }

  private clearSession(): void {
    this.token = '';
    this.user = undefined;
    this.products = [];
    this.categories = [];
    this.sales = [];
    this.salesHistory = [];
    this.reportData = undefined;
    this.cart = {};
    this.clearToasts();
    this.refreshView();
  }

  private authHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.token}` });
  }

  loadCatalog(): void {
    const headers = this.authHeaders();
    this.http.get<Category[]>(`${this.api}/inventario/categorias`, { headers }).subscribe({
      next: (data) => {
        this.categories = data;
        this.refreshView();
      },
      error: (e) => this.showError(e, 'No se pudieron cargar las categorías.'),
    });
    this.fetchProductPages(1, []);
  }

  private fetchProductPages(page: number, accumulated: Product[]): void {
    this.http
      .get<{ data: Product[]; pagination?: { page: number; totalPages: number } }>(
        `${this.api}/inventario/productos?page=${page}&limit=100`,
        { headers: this.authHeaders() },
      )
      .subscribe({
        next: (res) => {
          const merged = [...accumulated, ...res.data];
          const totalPages = res.pagination?.totalPages ?? 1;
          if (page < totalPages && page < 10) {
            this.fetchProductPages(page + 1, merged);
            return;
          }
          this.products = merged;
          this.refreshView();
        },
        error: (e) => this.showError(e, 'No se pudieron cargar los productos.'),
      });
  }

  selectSection(section: AppSection): void {
    this.section = section;
    localStorage.setItem('pintu-rueda-section', section);
    this.clearToasts();
    if (section === 'ventas') this.focusProductSearch();
    if (section === 'historial') this.loadSalesHistory();
    if (section === 'reportes') this.loadReport();
  }

  private focusProductSearch(): void {
    setTimeout(() => this.productSearchInput?.nativeElement.focus(), 40);
  }

  private getSavedSection(): AppSection {
    const saved = localStorage.getItem('pintu-rueda-section') ?? localStorage.getItem('pintutienda-section');
    return saved === 'historial' || saved === 'productos' || saved === 'categorias' || saved === 'reportes'
      ? saved
      : 'ventas';
  }

  openProductModal(product?: Product): void {
    this.clearToasts();
    this.editingProduct = product;
    this.productForm = product
      ? {
          nombre: product.nombre,
          sku: product.sku,
          categoriaId: product.categoriaId ?? 0,
          descripcion: product.descripcion ?? '',
          precio: product.precio,
          stock: product.stock,
          stockMinimo: product.stockMinimo,
        }
      : {
          nombre: '',
          sku: '',
          categoriaId: this.categories[0]?.id ?? 0,
          descripcion: '',
          precio: 0,
          stock: 0,
          stockMinimo: 0,
        };
    this.productModalOpen = true;
  }

  closeProductModal(): void {
    this.productModalOpen = false;
    this.editingProduct = undefined;
  }

  openCategoryModal(category?: Category): void {
    this.clearToasts();
    this.editingCategory = category;
    this.categoryForm = category
      ? { nombre: category.nombre, descripcion: category.descripcion ?? '' }
      : { nombre: '', descripcion: '' };
    this.categoryModalOpen = true;
  }

  closeCategoryModal(): void {
    this.categoryModalOpen = false;
    this.editingCategory = undefined;
  }

  closeConfirmDialog(): void {
    this.confirmDialog = undefined;
  }

  confirmPendingAction(): void {
    const action = this.confirmDialog?.onConfirm;
    this.confirmDialog = undefined;
    action?.();
  }

  loadSales(): void {
    if (!this.token) return;
    this.http.get<{ data: Sale[] }>(`${this.api}/ventas?limit=6`, { headers: this.authHeaders() }).subscribe({
      next: (result) => {
        this.sales = result.data;
        this.refreshView();
      },
      error: (e) => this.showError(e, 'No se pudo cargar el historial de ventas.'),
    });
  }

  loadSalesHistory(page = 1): void {
    if (!this.token) return;
    if (this.salesFrom && this.salesTo && this.salesFrom > this.salesTo) {
      this.setError('La fecha inicial debe ser anterior a la fecha final.');
      return;
    }
    let params = new HttpParams().set('page', page).set('limit', 20);
    if (this.salesQuery.trim()) params = params.set('q', this.salesQuery.trim());
    if (this.salesStatus) params = params.set('estado', this.salesStatus);
    if (this.salesPaymentMethod) params = params.set('metodoPago', this.salesPaymentMethod);
    if (this.salesFrom) params = params.set('desde', this.localDayStart(this.salesFrom));
    if (this.salesTo) params = params.set('hasta', this.localDayEnd(this.salesTo));
    this.http.get<PaginatedSales>(`${this.api}/ventas`, { headers: this.authHeaders(), params }).subscribe({
      next: (result) => {
        this.salesHistory = result.data;
        this.salesPage = result.pagination.page;
        this.salesTotalPages = result.pagination.totalPages;
        this.salesTotal = result.pagination.total;
        this.refreshView();
      },
      error: (e) => this.showError(e, 'No se pudo cargar el historial de ventas.'),
    });
  }

  setSalesStatusFilter(status: string): void {
    this.salesStatus = status;
    this.loadSalesHistory(1);
  }

  clearSalesFilters(): void {
    this.salesQuery = '';
    this.salesStatus = '';
    this.salesPaymentMethod = '';
    this.salesFrom = '';
    this.salesTo = '';
    this.loadSalesHistory(1);
  }

  applyReportPreset(preset: Exclude<ReportPreset, 'custom'>): void {
    const now = new Date();
    this.reportPreset = preset;
    if (preset === 'today') {
      const today = now.toLocaleDateString('en-CA');
      this.reportFrom = today;
      this.reportTo = today;
    } else if (preset === 'week') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      this.reportFrom = start.toLocaleDateString('en-CA');
      this.reportTo = now.toLocaleDateString('en-CA');
    } else if (preset === 'month') {
      this.reportFrom = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA');
      this.reportTo = now.toLocaleDateString('en-CA');
    } else if (preset === 'prevMonth') {
      this.reportFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('en-CA');
      this.reportTo = new Date(now.getFullYear(), now.getMonth(), 0).toLocaleDateString('en-CA');
    }
    this.loadReport();
  }

  loadReport(): void {
    if (!this.token || !this.reportFrom || !this.reportTo) return;
    if (this.reportFrom > this.reportTo) {
      this.setError('La fecha inicial debe ser anterior a la fecha final.');
      return;
    }
    this.reportLoading = true;
    const params = new HttpParams()
      .set('desde', this.localDayStart(this.reportFrom))
      .set('hasta', this.localDayEnd(this.reportTo));
    this.http.get<SalesReport>(`${this.api}/ventas/reportes`, { headers: this.authHeaders(), params }).subscribe({
      next: (data) => {
        this.reportData = data;
        this.reportLoading = false;
        this.refreshView();
      },
      error: (e) => {
        this.reportLoading = false;
        this.showError(e, 'No se pudo cargar el reporte.');
      },
    });
  }

  exportReportCsv(): void {
    if (!this.reportData) return;
    const quote = (value: unknown) => {
      const text = String(value ?? '');
      const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safe.replaceAll('"', '""')}"`;
    };
    const rows = [
      ['Número', 'Fecha', 'Cliente', 'Estado', 'Método de pago', 'Total'],
      ...this.reportData.ventas.map((sale) => [
        sale.numero,
        new Date(sale.createdAt).toLocaleString('es-CO'),
        sale.clienteNombre,
        sale.estado,
        sale.metodoPago,
        sale.total,
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map(quote).join(';')).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `pintu-rueda-ventas-${this.reportFrom}-${this.reportTo}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private localDayStart(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day).toISOString();
  }

  private localDayEnd(value: string): string {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 23, 59, 59, 999).toISOString();
  }

  printSale(): void {
    window.print();
  }

  cancelSelectedSale(): void {
    const sale = this.selectedSale;
    if (!sale || sale.estado === 'ANULADA' || sale.estado === 'ENTREGADA') return;
    this.confirmDialog = {
      title: `Anular venta ${sale.numero}`,
      message: 'El inventario de todos los productos incluidos en esta venta se restituirá automáticamente al stock.',
      confirmLabel: 'Sí, anular venta',
      tone: 'danger',
      onConfirm: () => {
        this.http.patch<Sale>(`${this.api}/ventas/${sale.id}/anular`, {}, { headers: this.authHeaders() }).subscribe({
          next: (updated) => {
            this.selectedSale = { ...sale, ...updated };
            this.setNotice(`Venta ${sale.numero} anulada y stock restituido.`);
            this.loadCatalog();
            this.loadSales();
            this.loadSalesHistory(this.salesPage);
            this.refreshView();
          },
          error: (e) => this.showError(e, 'No se pudo anular la venta.'),
        });
      },
    };
  }

  updateSelectedSaleStatus(estado: 'PAGADA' | 'ENTREGADA'): void {
    const sale = this.selectedSale;
    if (!sale) return;
    this.http.patch<Sale>(`${this.api}/ventas/${sale.id}/estado`, { estado }, { headers: this.authHeaders() }).subscribe({
      next: (updated) => {
        this.selectedSale = { ...sale, ...updated };
        this.setNotice(estado === 'PAGADA' ? 'Pago registrado correctamente.' : 'Venta marcada como entregada.');
        this.loadSales();
        this.loadSalesHistory(this.salesPage);
        this.refreshView();
      },
      error: (e) => this.showError(e, 'No se pudo actualizar la venta.'),
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardShortcut(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.confirmDialog) this.closeConfirmDialog();
      else if (this.selectedSale) this.closeSaleDetails();
      else if (this.productModalOpen) this.closeProductModal();
      else if (this.categoryModalOpen) this.closeCategoryModal();
      return;
    }
    if (event.key === 'F2' && this.user && this.section === 'ventas') {
      event.preventDefault();
      this.focusProductSearch();
    } else if (
      (event.ctrlKey || event.metaKey) &&
      event.key === 'Enter' &&
      this.user &&
      this.section === 'ventas' &&
      this.cartEntries.length &&
      !this.selectedSale &&
      !this.productModalOpen &&
      !this.categoryModalOpen &&
      !this.confirmDialog
    ) {
      event.preventDefault();
      this.completeSale();
    }
  }

  showSaleDetails(sale: Sale): void {
    this.selectedSale = sale;
    this.saleDetailsLoading = true;
    this.http.get<Sale>(`${this.api}/ventas/${sale.id}`, { headers: this.authHeaders() }).subscribe({
      next: (details) => {
        this.selectedSale = details;
        this.saleDetailsLoading = false;
        this.refreshView();
      },
      error: (e) => {
        this.saleDetailsLoading = false;
        this.showError(e, 'No se pudieron cargar los detalles de la venta.');
      },
    });
  }

  closeSaleDetails(): void {
    this.selectedSale = undefined;
    this.saleDetailsLoading = false;
  }

  setDefaultCustomer(): void {
    this.saleForm.clienteNombre = 'Consumidor final';
    this.refreshView();
  }

  addToCart(product: Product): void {
    if ((this.cart[product.id] ?? 0) < product.stock) {
      this.cart = { ...this.cart, [product.id]: (this.cart[product.id] ?? 0) + 1 };
    }
    this.refreshView();
  }

  scanProduct(): void {
    const code = this.productSearch.trim();
    if (!code) return;
    const exactMatch = this.products.find(
      (product) => product.sku.trim().toLocaleLowerCase() === code.toLocaleLowerCase(),
    );
    if (exactMatch) {
      if (exactMatch.stock <= (this.cart[exactMatch.id] ?? 0)) {
        this.setError(`No hay más existencias disponibles de ${exactMatch.nombre}.`);
      } else {
        this.addToCart(exactMatch);
        this.setNotice(`${exactMatch.nombre} agregado al pedido.`);
      }
      this.productSearch = '';
      this.focusProductSearch();
      this.refreshView();
      return;
    }
    this.http
      .get<{ data: Product[] }>(`${this.api}/inventario/productos?sku=${encodeURIComponent(code)}&limit=100`, {
        headers: this.authHeaders(),
      })
      .subscribe({
        next: ({ data }) => {
          const product = data.find((item) => item.sku.trim().toLocaleLowerCase() === code.toLocaleLowerCase());
          if (!product) {
            this.setError(`No se encontró un producto con el código ${code}.`);
          } else if (product.stock <= (this.cart[product.id] ?? 0)) {
            this.setError(`No hay más existencias disponibles de ${product.nombre}.`);
          } else {
            this.products = [...this.products.filter((item) => item.id !== product.id), product];
            this.addToCart(product);
            this.setNotice(`${product.nombre} agregado al pedido.`);
          }
          this.productSearch = '';
          this.focusProductSearch();
          this.refreshView();
        },
        error: (e) => {
          this.showError(e, 'No se pudo buscar el código leído.');
          this.focusProductSearch();
        },
      });
  }

  changeQuantity(productId: number, amount: number): void {
    const next = (this.cart[productId] ?? 0) + amount;
    if (next <= 0) {
      const { [productId]: _removed, ...rest } = this.cart;
      this.cart = rest;
    } else {
      const product = this.products.find((p) => p.id === productId);
      this.cart = { ...this.cart, [productId]: Math.min(next, product?.stock ?? next) };
    }
    this.refreshView();
  }

  removeFromCart(productId: number): void {
    const { [productId]: _removed, ...rest } = this.cart;
    this.cart = rest;
    this.refreshView();
  }

  clearCart(): void {
    this.cart = {};
    this.refreshView();
  }

  completeSale(): void {
    this.clearToasts();
    if (this.saleForm.clienteNombre.trim().length < 2) {
      this.setError('Escribe el nombre del cliente (mínimo 2 caracteres) o usa "Consumidor final".');
      return;
    }
    if (!this.cartEntries.length) {
      this.setError('Agrega productos al pedido para registrar la venta.');
      return;
    }
    this.loading = true;
    const payload = {
      ...this.saleForm,
      clienteNombre: this.saleForm.clienteNombre.trim(),
      notas: this.saleForm.notas.trim() || undefined,
      productos: this.cartEntries.map(({ product, quantity }) => ({ productoId: product.id, cantidad: quantity })),
      mixIds: [],
    };
    this.http.post<Sale>(`${this.api}/ventas`, payload, { headers: this.authHeaders() }).subscribe({
      next: (sale) => {
        this.loading = false;
        this.lastCompletedSale = sale;
        this.setNotice(`Venta ${sale.numero} registrada correctamente.`);
        this.cart = {};
        this.saleForm = { clienteNombre: '', metodoPago: 'EFECTIVO', estado: 'PAGADA', notas: '' };
        this.loadCatalog();
        this.loadSales();
        this.focusProductSearch();
        this.refreshView();
      },
      error: (e) => {
        this.loading = false;
        this.showError(e, 'No se pudo registrar la venta.');
      },
    });
  }

  saveCategory(): void {
    this.clearToasts();
    const payload = {
      nombre: this.categoryForm.nombre.trim(),
      descripcion: this.categoryForm.descripcion.trim() || null,
    };
    if (!payload.nombre) {
      this.setError('El nombre de la categoría es obligatorio.');
      return;
    }
    this.loading = true;
    const editing = this.editingCategory;
    const request = editing
      ? this.http.put<Category>(`${this.api}/inventario/categorias/${editing.id}`, payload, {
          headers: this.authHeaders(),
        })
      : this.http.post<Category>(`${this.api}/inventario/categorias`, payload, { headers: this.authHeaders() });

    request.subscribe({
      next: (category) => {
        this.loading = false;
        if (editing) {
          this.categories = this.categories
            .map((c) => (c.id === category.id ? category : c))
            .sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.setNotice('Categoría actualizada.');
          this.loadCatalog();
        } else {
          this.categories = [...this.categories, category].sort((a, b) => a.nombre.localeCompare(b.nombre));
          this.setNotice('Categoría creada.');
        }
        this.closeCategoryModal();
        this.refreshView();
      },
      error: (e) => {
        this.loading = false;
        this.showError(e, editing ? 'No se pudo actualizar la categoría.' : 'No se pudo crear la categoría.');
      },
    });
  }

  deleteCategory(category: Category): void {
    const count = this.productsInCategory(category.id);
    if (count > 0) {
      this.setError(`Reasigna los ${count} productos de "${category.nombre}" antes de eliminarla.`);
      return;
    }
    this.confirmDialog = {
      title: `Eliminar "${category.nombre}"`,
      message: 'Esta categoría dejará de estar disponible en tu catálogo.',
      confirmLabel: 'Eliminar categoría',
      tone: 'danger',
      onConfirm: () => {
        this.http.delete(`${this.api}/inventario/categorias/${category.id}`, { headers: this.authHeaders() }).subscribe({
          next: () => {
            this.categories = this.categories.filter((c) => c.id !== category.id);
            if (this.productCategoryFilter === category.id) this.productCategoryFilter = null;
            if (this.posCategoryId === category.id) this.posCategoryId = null;
            this.setNotice(`Categoría "${category.nombre}" eliminada.`);
            this.refreshView();
          },
          error: (e) => this.showError(e, 'No se pudo eliminar la categoría.'),
        });
      },
    };
  }

  createProduct(): void {
    this.clearToasts();
    const payload = {
      ...this.productForm,
      nombre: this.productForm.nombre.trim(),
      sku: this.productForm.sku.trim(),
      descripcion: this.productForm.descripcion.trim() || null,
      categoriaId: Number(this.productForm.categoriaId),
    };
    this.loading = true;
    const isEditing = !!this.editingProduct;
    const request = this.editingProduct
      ? this.http.put<Product>(`${this.api}/inventario/productos/${this.editingProduct.id}`, payload, {
          headers: this.authHeaders(),
        })
      : this.http.post<Product>(`${this.api}/inventario/productos`, payload, { headers: this.authHeaders() });
    request.subscribe({
      next: () => {
        this.loading = false;
        this.closeProductModal();
        this.setNotice(isEditing ? 'Producto actualizado.' : 'Producto creado.');
        this.refreshView();
        this.loadCatalog();
      },
      error: (e) => {
        this.loading = false;
        this.showError(e, isEditing ? 'No se pudo actualizar el producto.' : 'No se pudo crear el producto.');
      },
    });
  }

  deleteProduct(product: Product): void {
    this.confirmDialog = {
      title: `Desactivar "${product.nombre}"`,
      message: `El producto (${product.sku}) dejará de aparecer en el punto de venta y en el catálogo activo.`,
      confirmLabel: 'Desactivar producto',
      tone: 'danger',
      onConfirm: () => {
        this.http.delete(`${this.api}/inventario/productos/${product.id}`, { headers: this.authHeaders() }).subscribe({
          next: () => {
            this.products = this.products.filter((p) => p.id !== product.id);
            if (this.cart[product.id]) this.removeFromCart(product.id);
            this.setNotice(`Producto "${product.nombre}" desactivado.`);
            this.refreshView();
          },
          error: (e) => this.showError(e, 'No se pudo desactivar el producto.'),
        });
      },
    };
  }

  restock(product: Product, amount: string): void {
    const quantity = Number(amount);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      this.setError('Ingresa una cantidad válida para reponer.');
      return;
    }
    this.http
      .patch(`${this.api}/inventario/productos/${product.id}/stock`, { cantidad: quantity }, { headers: this.authHeaders() })
      .subscribe({
        next: () => {
          this.setNotice(`+${quantity} uds añadidas a ${product.nombre}.`);
          this.refreshView();
          this.loadCatalog();
        },
        error: (e) => this.showError(e, 'No se pudo actualizar el stock.'),
      });
  }

  dismissError(): void {
    this.error = '';
    this.refreshView();
  }

  dismissNotice(): void {
    this.notice = '';
    this.lastCompletedSale = undefined;
    this.refreshView();
  }

  private clearToasts(): void {
    this.error = '';
    this.notice = '';
    this.lastCompletedSale = undefined;
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = undefined;
    }
  }

  private setNotice(message: string): void {
    this.error = '';
    this.notice = message;
    this.scheduleToastClear();
    this.refreshView();
  }

  private setError(message: string): void {
    this.notice = '';
    this.lastCompletedSale = undefined;
    this.error = message;
    this.scheduleToastClear(6500);
    this.refreshView();
  }

  private scheduleToastClear(delay = 4800): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.error = '';
      this.notice = '';
      this.lastCompletedSale = undefined;
      this.refreshView();
    }, delay);
  }

  private showError(error: { error?: { error?: string } }, fallback: string): void {
    this.setError(error?.error?.error ?? fallback);
  }

  private refreshView(): void {
    this.changeDetector.markForCheck();
  }
}
