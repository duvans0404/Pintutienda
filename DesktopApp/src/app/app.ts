import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { timeout } from 'rxjs';

interface Category { id: number; nombre: string; descripcion?: string | null; activo: boolean }
interface Product { id: number; nombre: string; sku: string; categoria: string; categoriaId: number | null; precio: number; stock: number; stockMinimo: number; descripcion?: string | null; categoriaDetalle?: Category }
interface User { id: number; nombre: string; email: string; role: string }
interface SaleLine { id: number; nombreProducto?: string; sku?: string; descripcion?: string; cantidad: number; precioUnitario: number; subtotal: number }
interface Sale { id: number; numero: string; clienteNombre: string; metodoPago: string; estado: string; subtotal?: number; total: number; notas?: string | null; createdAt: string; productos?: SaleLine[]; items?: SaleLine[] }

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  styleUrls: ['./app.css', './navigation.css'],
  templateUrl: './app.html',
})
export class App implements OnInit {
  @ViewChild('productSearchInput') private productSearchInput?: ElementRef<HTMLInputElement>;
  private readonly http = inject(HttpClient);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly api = '/api';
  readonly currentYear = new Date().getFullYear();
  darkMode = localStorage.getItem('pintutienda-theme') === 'dark';
  productModalOpen = false;
  categoryModalOpen = false;
  setupRequired = false;
  ready = false;
  loading = false;
  token = '';
  user?: User;
  error = '';
  notice = '';
  section: 'ventas' | 'productos' | 'categorias' = this.getSavedSection();
  products: Product[] = [];
  categories: Category[] = [];
  sales: Sale[] = [];
  selectedSale?: Sale;
  saleDetailsLoading = false;
  cart: Record<number, number> = {};
  productSearch = '';
  saleForm = { clienteNombre: '', metodoPago: 'EFECTIVO', estado: 'PAGADA', notas: '' };
  loginForm = { email: '', password: '' };
  setupForm = { nombre: '', email: '', password: '', confirmar: '' };
  categoryForm = { nombre: '', descripcion: '' };
  productForm = { nombre: '', sku: '', categoriaId: 0, descripcion: '', precio: 0, stock: 0, stockMinimo: 0 };

  get lowStockCount(): number { return this.products.filter((product) => product.stock <= product.stockMinimo).length; }
  productsInCategory(categoryId: number): number { return this.products.filter((product) => product.categoriaId === categoryId).length; }
  get availableProducts(): Product[] { const query = this.productSearch.trim().toLocaleLowerCase(); return this.products.filter((p) => p.stock > 0 && (!query || p.nombre.toLocaleLowerCase().includes(query) || p.sku.toLocaleLowerCase().includes(query))); }
  get cartEntries(): Array<{ product: Product; quantity: number }> { return Object.entries(this.cart).map(([id, quantity]) => ({ product: this.products.find((p) => p.id === Number(id))!, quantity })).filter((entry) => !!entry.product); }
  get cartTotal(): number { return this.cartEntries.reduce((sum, item) => sum + item.product.precio * item.quantity, 0); }
  get cartCount(): number { return Object.values(this.cart).reduce((sum, quantity) => sum + quantity, 0); }

  toggleTheme(): void {
    this.darkMode = !this.darkMode;
    localStorage.setItem('pintutienda-theme', this.darkMode ? 'dark' : 'light');
    this.refreshView();
  }

  ngOnInit(): void {
    this.http.get<{ setupRequired: boolean }>(`${this.api}/auth/bootstrap/status`).pipe(timeout({ first: 10_000 })).subscribe({
      next: (result) => { this.setupRequired = result.setupRequired; this.ready = true; this.refreshView(); },
      error: () => { this.error = 'No se pudo conectar con el servidor local. Cierra y vuelve a abrir Pintutienda.'; this.ready = true; this.refreshView(); },
    });
  }

  submitSetup(): void {
    this.error = '';
    if (this.setupForm.password !== this.setupForm.confirmar) { this.error = 'Las contraseñas no coinciden.'; return; }
    this.loading = true;
    this.http.post(`${this.api}/auth/bootstrap/admin`, { nombre: this.setupForm.nombre, email: this.setupForm.email, password: this.setupForm.password }).subscribe({
      next: () => this.login(this.setupForm.email, this.setupForm.password),
      error: (e) => { this.loading = false; this.showError(e, 'No se pudo crear el administrador.'); },
    });
  }

  submitLogin(): void { this.login(this.loginForm.email, this.loginForm.password); }

  private login(email: string, password: string): void {
    this.error = '';
    this.loading = true;
    this.http.post<{ accessToken: string; user: User }>(`${this.api}/auth/login`, { email, password }, { withCredentials: true }).subscribe({
      next: (result) => { this.token = result.accessToken; this.user = result.user; this.loading = false; this.refreshView(); this.loadCatalog(); this.loadSales(); this.focusProductSearch(); },
      error: (e) => { this.loading = false; this.showError(e, 'No se pudo iniciar sesión.'); },
    });
  }

  logout(): void {
    this.http.post(`${this.api}/auth/logout`, {}, { headers: this.authHeaders(), withCredentials: true }).subscribe({ complete: () => this.clearSession(), error: () => this.clearSession() });
  }

  private clearSession(): void { this.token = ''; this.user = undefined; this.products = []; this.categories = []; this.refreshView(); }

  private authHeaders(): HttpHeaders { return new HttpHeaders({ Authorization: `Bearer ${this.token}` }); }

  private loadCatalog(): void {
    const headers = this.authHeaders();
    this.http.get<Category[]>(`${this.api}/inventario/categorias`, { headers }).subscribe({ next: (data) => { this.categories = data; this.refreshView(); }, error: (e) => this.showError(e, 'No se pudieron cargar las categorías.') });
    this.http.get<{ data: Product[] }>(`${this.api}/inventario/productos?limit=100`, { headers }).subscribe({ next: (data) => { this.products = data.data; this.refreshView(); }, error: (e) => this.showError(e, 'No se pudieron cargar los productos.') });
  }

  selectSection(section: 'ventas' | 'productos' | 'categorias'): void {
    this.section = section;
    localStorage.setItem('pintutienda-section', section);
    this.error = '';
    this.notice = '';
    if (section === 'ventas') this.focusProductSearch();
  }

  private focusProductSearch(): void { setTimeout(() => this.productSearchInput?.nativeElement.focus(), 0); }

  private getSavedSection(): 'ventas' | 'productos' | 'categorias' {
    const saved = localStorage.getItem('pintutienda-section');
    return saved === 'productos' || saved === 'categorias' ? saved : 'ventas';
  }

  openProductModal(): void { this.error = ''; this.productModalOpen = true; }
  closeProductModal(): void { this.productModalOpen = false; }
  openCategoryModal(): void { this.error = ''; this.categoryModalOpen = true; }
  closeCategoryModal(): void { this.categoryModalOpen = false; }

  loadSales(): void {
    if (!this.token) return;
    this.http.get<{ data: Sale[] }>(`${this.api}/ventas?limit=5`, { headers: this.authHeaders() }).subscribe({ next: (result) => { this.sales = result.data; this.refreshView(); }, error: (e) => this.showError(e, 'No se pudo cargar el historial de ventas.') });
  }

  showSaleDetails(sale: Sale): void {
    this.selectedSale = sale;
    this.saleDetailsLoading = true;
    this.http.get<Sale>(`${this.api}/ventas/${sale.id}`, { headers: this.authHeaders() }).subscribe({
      next: (details) => { this.selectedSale = details; this.saleDetailsLoading = false; this.refreshView(); },
      error: (e) => { this.saleDetailsLoading = false; this.showError(e, 'No se pudieron cargar los detalles de la venta.'); },
    });
  }

  closeSaleDetails(): void { this.selectedSale = undefined; this.saleDetailsLoading = false; }

  addToCart(product: Product): void { if ((this.cart[product.id] ?? 0) < product.stock) this.cart = { ...this.cart, [product.id]: (this.cart[product.id] ?? 0) + 1 }; this.refreshView(); }

  scanProduct(): void {
    const code = this.productSearch.trim();
    if (!code) return;
    const exactMatch = this.products.find((product) => product.sku.trim().toLocaleLowerCase() === code.toLocaleLowerCase());
    if (exactMatch) {
      if (exactMatch.stock <= (this.cart[exactMatch.id] ?? 0)) this.error = `No hay más existencias disponibles de ${exactMatch.nombre}.`;
      else { this.addToCart(exactMatch); this.error = ''; this.notice = `${exactMatch.nombre} agregado al carrito.`; }
      this.productSearch = '';
      this.focusProductSearch();
      this.refreshView();
      return;
    }
    this.http.get<{ data: Product[] }>(`${this.api}/inventario/productos?sku=${encodeURIComponent(code)}&limit=100`, { headers: this.authHeaders() }).subscribe({
      next: ({ data }) => {
        const product = data.find((item) => item.sku.trim().toLocaleLowerCase() === code.toLocaleLowerCase());
        if (!product) this.error = `No se encontró un producto con el código ${code}.`;
        else if (product.stock <= (this.cart[product.id] ?? 0)) this.error = `No hay más existencias disponibles de ${product.nombre}.`;
        else { this.products = [...this.products.filter((item) => item.id !== product.id), product]; this.addToCart(product); this.error = ''; this.notice = `${product.nombre} agregado al carrito.`; }
        this.productSearch = '';
        this.focusProductSearch();
        this.refreshView();
      },
      error: (e) => { this.showError(e, 'No se pudo buscar el código leído.'); this.focusProductSearch(); },
    });
  }
  changeQuantity(productId: number, amount: number): void { const next = (this.cart[productId] ?? 0) + amount; if (next <= 0) { const { [productId]: _removed, ...rest } = this.cart; this.cart = rest; } else { const product = this.products.find((p) => p.id === productId); this.cart = { ...this.cart, [productId]: Math.min(next, product?.stock ?? next) }; } this.refreshView(); }
  removeFromCart(productId: number): void { const { [productId]: _removed, ...rest } = this.cart; this.cart = rest; this.refreshView(); }

  completeSale(): void {
    this.error = ''; this.notice = '';
    if (!this.saleForm.clienteNombre.trim()) { this.error = 'Escribe el nombre del cliente para continuar.'; return; }
    if (!this.cartEntries.length) { this.error = 'Agrega productos a la venta.'; return; }
    this.loading = true;
    const payload = { ...this.saleForm, clienteNombre: this.saleForm.clienteNombre.trim(), productos: this.cartEntries.map(({ product, quantity }) => ({ productoId: product.id, cantidad: quantity })), mixIds: [] };
    this.http.post<Sale>(`${this.api}/ventas`, payload, { headers: this.authHeaders() }).subscribe({
      next: (sale) => { this.loading = false; this.notice = `Venta ${sale.numero} registrada correctamente.`; this.cart = {}; this.saleForm = { clienteNombre: '', metodoPago: 'EFECTIVO', estado: 'PAGADA', notas: '' }; this.loadCatalog(); this.loadSales(); this.refreshView(); },
      error: (e) => { this.loading = false; this.showError(e, 'No se pudo registrar la venta.'); },
    });
  }

  createCategory(): void {
    this.error = ''; this.notice = '';
    this.http.post<Category>(`${this.api}/inventario/categorias`, this.categoryForm, { headers: this.authHeaders() }).subscribe({
      next: (category) => { this.categories = [...this.categories, category].sort((a, b) => a.nombre.localeCompare(b.nombre)); this.categoryForm = { nombre: '', descripcion: '' }; this.categoryModalOpen = false; this.notice = 'Categoría creada.'; this.refreshView(); },
      error: (e) => this.showError(e, 'No se pudo crear la categoría.'),
    });
  }

  createProduct(): void {
    this.error = ''; this.notice = '';
    const payload = { ...this.productForm, categoriaId: Number(this.productForm.categoriaId) };
    this.http.post<Product>(`${this.api}/inventario/productos`, payload, { headers: this.authHeaders() }).subscribe({
      next: () => { this.productForm = { nombre: '', sku: '', categoriaId: this.categories[0]?.id ?? 0, descripcion: '', precio: 0, stock: 0, stockMinimo: 0 }; this.productModalOpen = false; this.notice = 'Producto creado.'; this.refreshView(); this.loadCatalog(); },
      error: (e) => this.showError(e, 'No se pudo crear el producto.'),
    });
  }

  restock(product: Product, amount: string): void {
    const quantity = Number(amount);
    if (!Number.isFinite(quantity) || quantity <= 0) { this.error = 'Ingresa una cantidad válida para reponer.'; return; }
    this.http.patch(`${this.api}/inventario/productos/${product.id}/stock`, { cantidad: quantity }, { headers: this.authHeaders() }).subscribe({ next: () => { this.notice = `Stock actualizado para ${product.nombre}.`; this.refreshView(); this.loadCatalog(); }, error: (e) => this.showError(e, 'No se pudo actualizar el stock.') });
  }

  private showError(error: { error?: { error?: string } }, fallback: string): void { this.error = error?.error?.error ?? fallback; this.refreshView(); }

  private refreshView(): void { this.changeDetector.markForCheck(); }
}
