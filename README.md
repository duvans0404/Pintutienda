# Pintu Rueda

Aplicación de gestión de tienda, inventario y punto de venta creada con **Angular**, **Express + SQLite** y **Electron**.

---

## Inicio rápido tras clonar el repositorio

### Opción 1: Todo contenedorizado con Docker (recomendado)

Con un solo comando descarga las dependencias, compila backend y frontend, genera claves JWT seguras persistentes e inicia la aplicación lista para usar:

```bash
git clone <URL_DEL_REPOSITORIO>
cd Pintutienda
docker compose up --build
```

Luego abre **http://localhost:3000** en tu navegador.  
La base de datos SQLite y las claves locales se guardan de forma persistente en el volumen `pintu_rueda_data`.

Para detenerlo:

```bash
docker compose down
```

---

### Opción 2: Instalación local y aplicación de escritorio (Windows / Linux)

Requisitos: **Node.js 22+** y **npm**.

1. Instala todas las dependencias de `Backend` y `DesktopApp` y crea `Backend/.env`:

```bash
npm run setup
```

2. Ejecuta según lo que necesites:

```bash
# Abrir la app de escritorio Electron
npm run desktop

# Generar ejecutable portable para Windows (.exe en DesktopApp/release/)
npm run dist:win

# Generar AppImage para Linux (.AppImage en DesktopApp/release/)
npm run dist:linux
```

Para desarrollo web con recarga en vivo (en dos terminales):

```bash
npm run start:backend
npm run start:frontend
```

Luego abre **http://localhost:4200**.
