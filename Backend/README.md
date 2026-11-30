# Backend Pintutienda

API Express + TypeScript + Sequelize/SQLite para registro opcional de clientes, inventario, mezclas y ventas. Incluye catálogo de productos (brochas, rodillos y otros artículos) con stock.

La base se guarda en `Backend/database.sqlite`, independientemente de la carpeta desde la que inicies el servidor. Puedes cambiar la ruta con `DATABASE_STORAGE`; las rutas relativas se resuelven desde `Backend/`.

## Organización del código

El backend usa capas por responsabilidad: `routes/` declara endpoints y permisos, `schemas/` valida entradas, `controllers/` traduce HTTP a llamadas de aplicación, `services/` contiene reglas de negocio y acceso a datos, `models/` define entidades y relaciones, y `middlewares/` concentra autenticación, validación y errores. Los flujos de ventas, mezclas, inventario/productos y autenticación permanecen separados por dominio.

## Inicio local

1. `npm install`
2. Copia `.env.example` como `.env` y cambia ambos secretos JWT por valores aleatorios largos.
3. `npm run seed` crea el administrador y datos de inventario de ejemplo. En desarrollo, sus valores predeterminados son `admin@pintutienda.local` / `Admin1234!`; cámbialos antes de exponer el servidor.
4. `npm run dev`

## Flujo de venta

1. El registro de cuenta es opcional para el comprador. Si desea historial de compras, puede crear cuenta en `POST /api/auth/register` (`nombre`, `email`, `password`; opcionales `telefono`, `documento`, `direccion`). Para venta de mostrador, el vendedor introduce los datos del comprador directamente en la venta; no se crea una cuenta.
2. El administrador crea categorías en `POST /api/inventario/categorias` y administra el catálogo desde `/api/inventario/productos`. Cada producto se asocia con `categoriaId`; puede ajustar stock con `PATCH /api/inventario/productos/:id/stock` enviando `{"cantidad":10}`.
3. El cliente autenticado crea una mezcla en `POST /api/mezclas` con estado `PREPARADA`. Esto valida y descuenta el inventario de forma transaccional. Cada mezcla preparada representa una unidad de pintura.
4. Un administrador o vendedor registra la venta en `POST /api/ventas`, incluyendo `mixIds`, `productos`, `metodoPago` y `clienteNombre`. Se puede añadir `clienteTelefono`, `clienteDocumento`, `clienteEmail` y `direccionEntrega`. Si el comprador tiene cuenta, se puede asociar con `clientUserId`; estos datos se copian a la venta como historial. Sin `clientUserId`, la venta guarda al comprador como invitado y no requiere registro. El stock de productos se valida y descuenta dentro de la misma transacción de la venta.
5. `PATCH /api/ventas/:id/estado` permite marcar una venta pendiente como pagada y una venta pagada como entregada. `PATCH /api/ventas/:id/anular` anula una venta que no ha sido entregada y restaura el stock de productos. Las mezclas se mantienen ligadas a la venta anulada para conservar el historial y no se pueden vender más de una vez. Cada mezcla debe pertenecer a la cuenta del cliente asociada a la venta (o al usuario vendedor en una venta sin cuenta). `GET /api/ventas` lista las ventas para personal; `GET /api/ventas/mis-compras` muestra el historial del cliente.

Ejemplo de venta:

```json
{
  "clienteNombre": "María Pérez",
  "clienteTelefono": "3001234567",
  "clienteDocumento": "12345678",
  "clienteEmail": "maria@example.com",
  "metodoPago": "EFECTIVO",
  "estado": "PAGADA",
  "direccionEntrega": "Cra 10 # 20-30, Bogotá",
  "notas": "Compra de mostrador",
  "mixIds": [7],
  "productos": [
    { "productoId": 1, "cantidad": 2 }
  ]
}
```

Las rutas autenticadas reciben `Authorization: Bearer <accessToken>`. La cookie de refresh requiere peticiones con credenciales desde el cliente.

### Cambiar el rol de un usuario desde DBeaver

La API consulta el rol guardado en SQLite en cada solicitud, así que un cambio confirmado en DBeaver aplica desde la siguiente petición sin reiniciar el servidor ni cerrar sesión. En la conexión de DBeaver abre **SQL Editor → New SQL Script**, ejecuta una de estas consultas y confirma la transacción si DBeaver la deja pendiente:

```sql
UPDATE users SET role = 'VENDEDOR' WHERE email = 'cliente@example.com';
-- Roles disponibles: ADMIN, VENDEDOR, CLIENTE
```

Para comprobarlo, ejecuta `SELECT id, nombre, email, role FROM users WHERE email = 'cliente@example.com';`. Evita cambiar el usuario administrador principal si necesitas conservar acceso de administración.

### Categorías y productos del catálogo

- `GET /api/inventario/categorias` lista categorías activas.
- `POST /api/inventario/categorias` crea una categoría (solo administrador): `{"nombre":"Herramientas","descripcion":"Accesorios para pintar"}`.
- `PUT /api/inventario/categorias/:id` edita nombre, descripción o estado (solo administrador). No se puede desactivar una categoría mientras tenga productos asignados.
- `DELETE /api/inventario/categorias/:id` desactiva una categoría sin borrarla del historial.
- `POST /api/inventario/productos` crea cada artículo con su propio SKU y categoría, por ejemplo: `{"nombre":"Espátula","sku":"ESP-001","categoriaId":1,"precio":8500,"stock":12,"stockMinimo":2}`. El SKU debe ser único.
- `GET /api/inventario/productos?categoriaId=1` filtra productos por categoría; la respuesta incluye `categoriaDetalle`.

Los productos existentes se conservan: al iniciar la API, sus categorías de texto se convierten en registros y quedan asociadas automáticamente.

## Filtros y paginación

Las listas responden con `{ "data": [...], "pagination": { "page", "limit", "total", "totalPages" } }`. `page` inicia en `1`; `limit` tiene valor predeterminado `20` y máximo `100`.

- `GET /api/ventas`: `estado`, `metodoPago`, `q` (número, nombre, documento o correo del cliente), `desde`, `hasta`, `minTotal`, `maxTotal`, `page`, `limit`.
- `GET /api/ventas/mis-compras`: acepta los mismos filtros y pagina solo compras de la cuenta autenticada.
- `GET /api/inventario/bases`: `q`, `acabado`, `minStock`, `maxStock`, `page`, `limit`.
- `GET /api/inventario/pigmentos`: `q`, `minStock`, `maxStock`, `page`, `limit` (stock en mililitros).
- `GET /api/inventario/productos`: `q`, `sku`, `categoria`, `categoriaId`, `stockBajo=true|false`, `page`, `limit`.

Ejemplo: `/api/ventas?estado=PAGADA&desde=2026-11-01&hasta=2026-11-30&page=1&limit=20`. Los filtros inválidos devuelven HTTP 400.
