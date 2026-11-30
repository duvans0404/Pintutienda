import { Sequelize } from 'sequelize';
import fs from 'node:fs';
import path from 'node:path';

const backendRoot = path.resolve(__dirname, '../..');
const configuredStorage = process.env.DATABASE_STORAGE ?? './database.sqlite';
const storage = path.isAbsolute(configuredStorage)
  ? configuredStorage
  : path.resolve(backendRoot, configuredStorage);

fs.mkdirSync(path.dirname(storage), { recursive: true });

export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: process.env.NODE_ENV === 'development' ? false : false,
});
