import dns from 'dns';
import mongoose from 'mongoose';

let listenersRegistered = false;
let isShuttingDown = false;

/**
 * Configure reliable DNS servers for Node.js DNS resolution.
 * On Windows and certain networks, Node's c-ares resolver can default to 127.0.0.1,
 * causing 'querySrv ECONNREFUSED' errors on MongoDB Atlas SRV lookups.
 */
const configureDns = () => {
  try {
    const servers = dns.getServers();
    if (!servers || servers.length === 0 || servers.includes('127.0.0.1')) {
      dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
    }
  } catch {
    // Non-fatal; continue with system DNS
  }
};

/**
 * Mask database credentials for safe terminal logging.
 */
export const maskMongoUri = (uri) => {
  if (!uri) return 'NOT CONFIGURED';
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)(@)/, '$1****$3');
};

/**
 * Safely encode unencoded '@' or '#' characters in the password portion of the URI
 * so standard URL / MongoDB URI parsers never misinterpret part of the password as the hostname.
 */
const sanitizeMongoUri = (rawUri) => {
  if (!rawUri || typeof rawUri !== 'string') return rawUri;

  const trimmed = rawUri.trim();
  const srvPrefix = trimmed.startsWith('mongodb+srv://')
    ? 'mongodb+srv://'
    : trimmed.startsWith('mongodb://')
    ? 'mongodb://'
    : '';

  if (!srvPrefix) return trimmed;

  const afterPrefix = trimmed.slice(srvPrefix.length);
  const slashIndex = afterPrefix.indexOf('/');
  const authorityPart = slashIndex === -1 ? afterPrefix : afterPrefix.slice(0, slashIndex);
  const pathAndQuery = slashIndex === -1 ? '' : afterPrefix.slice(slashIndex);

  const lastAtIndex = authorityPart.lastIndexOf('@');
  if (lastAtIndex === -1) return trimmed;

  const userInfo = authorityPart.slice(0, lastAtIndex);
  const hostPart = authorityPart.slice(lastAtIndex + 1);

  const firstColonIndex = userInfo.indexOf(':');
  if (firstColonIndex === -1) return trimmed;

  const username = userInfo.slice(0, firstColonIndex);
  let password = userInfo.slice(firstColonIndex + 1);

  // Encode unencoded reserved delimiter characters inside password
  if (password.includes('@') || password.includes('#') || password.includes('?')) {
    password = password
      .replace(/#/g, '%23')
      .replace(/\?/g, '%3F')
      .replace(/@/g, '%40');
    return `${srvPrefix}${username}:${password}@${hostPart}${pathAndQuery}`;
  }

  return trimmed;
};

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    if (!isShuttingDown) {
      console.warn('[MongoDB] Connection lost. Waiting for automatic reconnection to Atlas...');
    }
  });

  mongoose.connection.on('reconnected', () => {
    console.log(`[MongoDB] Reconnected to Atlas host: ${mongoose.connection.host}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Runtime connection error: ${err.message}`);
  });
};

export const isDBConnected = () => mongoose.connection.readyState === 1;

export const connectDB = async () => {
  // Reuse existing active connection cleanly
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  configureDns();
  registerConnectionListeners();

  const rawUri = process.env.MONGODB_URI;
  if (!rawUri || !rawUri.trim()) {
    console.error('[MongoDB] FATAL: MONGODB_URI environment variable is missing.');
    process.exit(1);
  }

  const sanitizedUri = sanitizeMongoUri(rawUri);

  // Guard against silent local MongoDB usage/fallbacks
  if (/(mongodb(?:\+srv)?:\/\/[^/]*(localhost|127\.0\.0\.1))/i.test(sanitizedUri)) {
    console.error(
      '[MongoDB] FATAL: Local MongoDB URI detected. SmartQ requires a valid MongoDB Atlas connection string in MONGODB_URI.'
    );
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(sanitizedUri, {
      autoIndex: true,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 20,
    });

    console.log(
      `[MongoDB] Connected successfully to Atlas host: ${conn.connection.host}, database: ${conn.connection.name}`
    );
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);

    if (error.message.includes('querySrv') || error.code === 'ECONNREFUSED') {
      console.error(
        '[MongoDB Diagnostic] DNS SRV resolution failed. Ensure password special characters are URL-encoded and outbound DNS queries are permitted.'
      );
    } else if (error.message.includes('bad auth') || error.message.includes('Authentication failed')) {
      console.error(
        '[MongoDB Diagnostic] Authentication failed. Verify the Atlas database username and password in MONGODB_URI.'
      );
    } else if (
      error.name === 'MongooseServerSelectionError' ||
      error.message.includes('timed out') ||
      error.message.includes('whitelist')
    ) {
      console.error(
        '[MongoDB Diagnostic] Unable to reach Atlas cluster. Ensure the cluster is active and your deployment IP (or 0.0.0.0/0) is permitted under MongoDB Atlas -> Network Access.'
      );
    }

    process.exit(1);
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    isShuttingDown = true;
    await mongoose.connection.close();
    console.log('[MongoDB] Disconnected cleanly from Atlas.');
  }
};

export default connectDB;
