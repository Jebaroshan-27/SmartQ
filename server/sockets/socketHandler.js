import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtAccessSecret, getAllowedClientOrigins, normalizeOrigin } from '../config/env.js';

let ioInstance = null;

export const initSocket = (httpServer, clientOrigin) => {
  const allowedOrigins = getAllowedClientOrigins();
  const extraOrigins = clientOrigin
    ? (Array.isArray(clientOrigin) ? clientOrigin : [clientOrigin]).map(normalizeOrigin).filter(Boolean)
    : [];
  const originsList = [...new Set([...extraOrigins, ...allowedOrigins])];

  const io = new Server(httpServer, {
    transports: ['polling', 'websocket'],
    allowUpgrades: true,
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const cleanOrigin = normalizeOrigin(origin);
        if (originsList.includes(cleanOrigin) || process.env.NODE_ENV !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by Socket.IO CORS'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Optional socket authentication
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      if (token) {
        const decoded = jwt.verify(token, getJwtAccessSecret());
        const user = await User.findById(decoded.id).select('_id name email role organizationId');
        if (user) {
          socket.user = user;
        }
      }
      next();
    } catch {
      // Allow unauthenticated connection for public token display screens
      next();
    }
  });

  io.on('connection', (socket) => {
    // If authenticated, join user-specific room
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
      if (socket.user.organizationId) {
        socket.join(`org:${socket.user.organizationId}`);
      }
    }

    // Join branch room for live queue updates
    socket.on('join:branch', (branchId) => {
      if (branchId) {
        socket.join(`branch:${branchId}`);
      }
    });

    socket.on('leave:branch', (branchId) => {
      if (branchId) {
        socket.leave(`branch:${branchId}`);
      }
    });

    // Join token room for live individual token updates
    socket.on('join:token', (tokenId) => {
      if (tokenId) {
        socket.join(`token:${tokenId}`);
      }
    });

    socket.on('leave:token', (tokenId) => {
      if (tokenId) {
        socket.leave(`token:${tokenId}`);
      }
    });

    // Join counter room for staff counter operations
    socket.on('join:counter', (counterId) => {
      if (counterId) {
        socket.join(`counter:${counterId}`);
      }
    });

    socket.on('leave:counter', (counterId) => {
      if (counterId) {
        socket.leave(`counter:${counterId}`);
      }
    });
  });

  ioInstance = io;
  return io;
};

export const getIO = () => {
  return ioInstance;
};

// Real-time emission helpers
export const emitToUser = (userId, event, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
};

export const emitToBranch = (branchId, event, payload) => {
  if (ioInstance && branchId) {
    ioInstance.to(`branch:${branchId}`).emit(event, payload);
  }
};

export const emitToOrg = (orgId, event, payload) => {
  if (ioInstance && orgId) {
    ioInstance.to(`org:${orgId}`).emit(event, payload);
  }
};

export const emitToToken = (tokenId, event, payload) => {
  if (ioInstance && tokenId) {
    ioInstance.to(`token:${tokenId}`).emit(event, payload);
  }
};

export const broadcastEvent = (event, payload) => {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
};
