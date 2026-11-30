# Pintutienda Desktop

Aplicación local de escritorio creada con Angular y Electron. Electron inicia el backend incluido al abrir la ventana. No requiere instalar Node.js en el equipo donde se ejecuta.

## Usar en Windows

Descarga y abre `release/Pintutienda-Portable-1.0.0-x64.exe`. En el primer inicio, crea el usuario administrador; luego inicia sesión para manejar categorías, productos y existencias.

La base local se crea en `%APPDATA%\Pintutienda\pintutienda.sqlite`. Las claves JWT locales se guardan junto a ella, en `secrets.json`. Cada computador mantiene su propia base; para compartir información entre varias cajas se necesita desplegar un backend central y cambiar la configuración de conexión.

## Usar en Linux

Descarga `release/Pintutienda-1.0.0-x86_64.AppImage`, dale permiso de ejecución y ábrelo:

```bash
chmod +x Pintutienda-1.0.0-x86_64.AppImage
./Pintutienda-1.0.0-x86_64.AppImage
```

En NixOS, ejecuta el AppImage con `appimage-run`:

```bash
nix shell nixpkgs#appimage-run -c appimage-run ./Pintutienda-1.0.0-x86_64.AppImage
```

La base local se guarda en `~/.config/Pintutienda/pintutienda.sqlite`.

Para crear el paquete AppImage desde Linux, ejecuta `npm run dist:linux`.

## Desarrollo

Requisitos: Node.js 22 y npm.

```bash
npm install
npm run desktop
```

## Crear ejecutables

```bash
npm run dist:win
```

Genera un ejecutable portable x64 en `release/`. Para generar un instalador NSIS en Windows:

```bash
npm run dist:win-installer
```

La interfaz actual incluye inicio/configuración inicial, gestión de categorías y productos, consulta de inventario y reposición de stock. Los flujos de mezclas y ventas todavía no tienen pantallas de escritorio.
