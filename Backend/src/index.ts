import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/env';
import { sequelize } from './config/database';
import { syncDatabase } from './config/syncDatabase';
import './models';
import authRoutes from './routes/authRoutes';
import inventoryRoutes from './routes/inventoryRoutes';
import mixRoutes from './routes/mixRoutes';
import saleRoutes from './routes/saleRoutes';
import { errorHandler } from './middlewares/errorHandler';

const app = express();
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/inventario', inventoryRoutes);
app.use('/api/mezclas', mixRoutes);
app.use('/api/ventas', saleRoutes);
if (config.webDistDir) {
  app.use(express.static(config.webDistDir));
  app.get('/', (_req, res) => res.sendFile('index.html', { root: config.webDistDir }));
}
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));
app.use(errorHandler);

void sequelize.authenticate().then(syncDatabase).then(() => {
  app.listen(config.port, config.host, () => console.info(`API escuchando en http://${config.host}:${config.port}`));
}).catch((error: unknown) => { console.error('No se pudo iniciar el servidor:', error); process.exitCode = 1; });
