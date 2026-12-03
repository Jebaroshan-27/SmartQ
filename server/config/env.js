import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load strictly server/.env so backend never accidentally loads an unintended .env file from cwd or parent
const serverEnvPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath });
}

export const getJwtAccessSecret = () => {
  const secret = String(process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_ACCESS_SECRET (or JWT_SECRET) must be defined in production environment.');
    }
    return 'smartq_access_jwt_secret_key_dev_only';
  }
  return secret;
};

export const getJwtRefreshSecret = () => {
  const secret = String(process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_REFRESH_SECRET (or JWT_SECRET) must be defined in production environment.');
    }
    return 'smartq_refresh_jwt_secret_key_dev_only';
  }
  return secret;
};

export const normalizeOrigin = (rawUrl) => {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  try {
    return new URL(cleaned).origin;
  } catch {
    return cleaned;
  }
};

export const getAllowedClientOrigins = () => {
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (process.env.NODE_ENV !== 'production') {
    const devOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ];
    return [...new Set([...devOrigins, ...envOrigins])];
  }

  return [...new Set(envOrigins)];
};
