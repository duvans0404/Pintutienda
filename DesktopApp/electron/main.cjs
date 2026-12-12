const { app, BrowserWindow, dialog } = require('electron');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PORT = 38427;
const HOST = '127.0.0.1';
let backend;
let mainWindow;

function resolveResources() {
  if (app.isPackaged) {
    return { backend: path.join(process.resourcesPath, 'backend', 'dist', 'index.js'), ui: path.join(process.resourcesPath, 'ui') };
  }
  return {
    backend: path.resolve(__dirname, '../../Backend/dist/index.js'),
    ui: path.resolve(__dirname, '../dist/pintutienda-desktop/browser'),
  };
}

function loadSecrets() {
  const directory = app.getPath('userData');
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, 'secrets.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const secrets = { access: crypto.randomBytes(48).toString('hex'), refresh: crypto.randomBytes(48).toString('hex') };
  fs.writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
  return secrets;
}

function startBackend() {
  const resources = resolveResources();
  if (!fs.existsSync(resources.backend) || !fs.existsSync(path.join(resources.ui, 'index.html'))) {
    throw new Error('No se encontraron los archivos de la aplicación. Reinstala Pintu Rueda.');
  }
  const secrets = loadSecrets();
  backend = spawn(process.execPath, [resources.backend], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      NODE_PATH: path.join(app.getAppPath(), 'node_modules'),
      HOST,
      PORT: String(PORT),
      DESKTOP_MODE: 'true',
      CLIENT_ORIGIN: `http://${HOST}:${PORT}`,
      DATABASE_STORAGE: path.join(app.getPath('userData'), 'pintu-rueda.sqlite'),
      WEB_DIST_DIR: resources.ui,
      JWT_ACCESS_SECRET: secrets.access,
      JWT_REFRESH_SECRET: secrets.refresh,
    },
    stdio: 'ignore',
    windowsHide: true,
  });
  backend.on('error', (error) => console.error('No se pudo iniciar el backend:', error));
}

async function waitForBackend() {
  const url = `http://${HOST}:${PORT}/health`;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (backend?.exitCode !== null && backend?.exitCode !== undefined) throw new Error('El servidor local se cerró inesperadamente.');
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch { /* El servidor todavía está iniciando. */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('El servidor local tardó demasiado en iniciar.');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#f7f8f7',
    title: 'Pintu Rueda',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, target) => {
    if (target !== `http://${HOST}:${PORT}/` && !target.startsWith(`http://${HOST}:${PORT}/`)) event.preventDefault();
  });
  mainWindow.loadURL(`http://${HOST}:${PORT}/`);
}

app.setName('Pintu Rueda');
const hasLock = app.requestSingleInstanceLock();
if (!hasLock) app.quit();
else {
  app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });
  app.whenReady().then(async () => {
    try {
      startBackend();
      await waitForBackend();
      createWindow();
    } catch (error) {
      dialog.showErrorBox('No se pudo abrir Pintu Rueda', error.message || String(error));
      app.quit();
    }
  });
}

app.on('before-quit', () => { if (backend && backend.exitCode === null) backend.kill(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
process.on('SIGTERM', () => app.quit());
