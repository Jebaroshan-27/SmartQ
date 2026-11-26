import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { getAllowedClientOrigins, normalizeOrigin } from './config/env.js';
import { isDBConnected } from './config/db.js';

// Routes
import authRoutes from './routes/auth.routes.js';
import organizationRoutes from './routes/organization.routes.js';
import branchRoutes from './routes/branch.routes.js';
import serviceRoutes from './routes/service.routes.js';
import counterRoutes from './routes/counter.routes.js';
import staffRoutes from './routes/staff.routes.js';
import tokenRoutes from './routes/token.routes.js';
import queueRoutes from './routes/queue.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import supportRoutes from './routes/support.routes.js';
import reportRoutes from './routes/report.routes.js';
import settingsRoutes from './routes/settings.routes.js';
import activityRoutes from './routes/activity.routes.js';
import migrationRoutes from './routes/migration.routes.js';
import subscriptionRoutes from './routes/subscription.routes.js';

import { errorHandler } from './middleware/errorHandler.js';
import { errorResponse, successResponse } from './utils/apiResponse.js';

const app = express();

// Trust first reverse proxy (Render, Railway, Nginx, Cloudflare) for accurate IPs & secure cookies
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration supporting development & production CLIENT_URL without wildcard credentials
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    const cleanOrigin = normalizeOrigin(origin);
    const allowedOrigins = getAllowedClientOrigins();

    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }

    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }

    const corsError = new Error(`Origin ${origin} is not allowed by CORS policy.`);
    corsError.statusCode = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-refresh-token'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Body and cookie parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Rate limiting for auth and API
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api/', generalLimiter);

// Health check endpoint (always accessible for container/load-balancer readiness probes)
app.get('/api/health', (req, res) => {
  const dbReady = isDBConnected();
  return successResponse(
    res,
    dbReady ? 200 : 503,
    dbReady
      ? 'SmartQ Backend Service is healthy and connected to MongoDB Atlas'
      : 'SmartQ Backend Service is running but database is reconnecting',
    {
      uptime: process.uptime(),
      database: dbReady ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    }
  );
});

// Ensure database connection is active before handling API routes
app.use('/api/', (req, res, next) => {
  if (!isDBConnected()) {
    return errorResponse(
      res,
      503,
      'Database connection is temporarily unavailable. Please try again shortly.'
    );
  }
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/counters', counterRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/migration', migrationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// Catch-all 404 for unknown API routes
app.use('/api/*', (req, res) => {
  return errorResponse(res, 404, `Endpoint ${req.originalUrl} not found on SmartQ server.`);
});

// Centralized error handling
app.use(errorHandler);

export default app;
