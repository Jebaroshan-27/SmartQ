import './config/env.js';
import http from 'http';
import app from './app.js';
import connectDB, { disconnectDB, maskMongoUri } from './config/db.js';
import { getAllowedClientOrigins, getJwtAccessSecret, getJwtRefreshSecret } from './config/env.js';
import { getEmailTransportMode } from './utils/emailService.js';
import { initSocket } from './sockets/socketHandler.js';
import { initSubscriptionScheduler } from './jobs/subscriptionRenewalJob.js';

const PORT = process.env.PORT || 5000;

let httpServer = null;

async function startServer() {
  // 0. Validate required security secrets in production before accepting traffic
  getJwtAccessSecret();
  getJwtRefreshSecret();

  // 1. Wait for MongoDB Atlas connection before accepting traffic or running jobs
  await connectDB();

  // 2. Initialize Monthly Subscription Renewal Scheduler
  initSubscriptionScheduler();

  // 3. Create HTTP server & attach Socket.IO
  httpServer = http.createServer(app);
  initSocket(httpServer);

  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is already in use. Please wait a few seconds or terminate the conflicting process.`
      );
      process.exit(1);
    } else {
      console.error('Server error:', err);
    }
  });

  httpServer.listen(PORT, () => {
    const allowedOrigins = getAllowedClientOrigins();
    if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) {
      console.warn(
        '[Server] WARNING: CLIENT_URL is not configured in production. Browser CORS and Socket.IO requests will be rejected.'
      );
    }
    console.log(`\n=================================================`);
    console.log(`  SmartQ Backend Server running on port ${PORT}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`  Allowed Origins: ${allowedOrigins.join(', ') || '(none)'}`);
    console.log(`  Email Transport: ${getEmailTransportMode()}`);
    console.log(`  MongoDB: ${maskMongoUri(process.env.MONGODB_URI)}`);
    console.log(`  Socket.IO: Active and listening`);
    console.log(`=================================================\n`);
  });
}

const gracefulShutdown = async () => {
  console.log('Received shutdown signal, closing HTTP server and MongoDB connection...');
  if (httpServer) {
    httpServer.close(async () => {
      await disconnectDB();
      console.log('Closed out remaining connections cleanly.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
process.on('SIGUSR2', () => {
  if (httpServer) {
    httpServer.close(async () => {
      await disconnectDB();
      process.kill(process.pid, 'SIGUSR2');
    });
  } else {
    process.kill(process.pid, 'SIGUSR2');
  }
});

startServer().catch((err) => {
  console.error('[Server] Fatal startup failure:', err.message);
  process.exit(1);
});
