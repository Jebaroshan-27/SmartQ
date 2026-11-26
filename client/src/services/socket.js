import { io } from 'socket.io-client';

let socket = null;
const joinedBranchIds = new Set();
const joinedTokenIds = new Set();
const joinedCounterIds = new Set();

const isAbsoluteHttpUrl = (value) => /^https?:\/\//i.test(String(value || '').trim());

export const getSocketUrl = ({ isProd = import.meta.env.PROD } = {}) => {
  const explicitSocketUrl = String(import.meta.env.VITE_SOCKET_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (explicitSocketUrl && isAbsoluteHttpUrl(explicitSocketUrl)) {
    try {
      return new URL(explicitSocketUrl).origin;
    } catch {
      return explicitSocketUrl;
    }
  }

  const apiUrl = String(import.meta.env.VITE_API_URL || '').trim();
  if (apiUrl && isAbsoluteHttpUrl(apiUrl)) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      // Invalid URL format
    }
  }

  if (isProd) {
    console.error(
      '[SmartQ Socket] Cannot connect Socket.IO in production without an absolute VITE_API_URL or VITE_SOCKET_URL.'
    );
    return null;
  }

  return typeof window !== 'undefined' ? window.location.origin : null;
};

const rejoinTrackedRooms = (activeSocket) => {
  if (!activeSocket) return;
  joinedBranchIds.forEach((branchId) => activeSocket.emit('join:branch', branchId));
  joinedTokenIds.forEach((tokenId) => activeSocket.emit('join:token', tokenId));
  joinedCounterIds.forEach((counterId) => activeSocket.emit('join:counter', counterId));
};

export const initSocketClient = () => {
  const socketUrl = getSocketUrl();
  if (!socketUrl) return null;

  const token = localStorage.getItem('smartq_token') || null;

  if (socket) {
    if ((socket.auth?.token || null) !== token) {
      socket.auth = { token };
      if (socket.connected) {
        socket.disconnect();
      }
      socket.connect();
    }
    return socket;
  }

  socket = io(socketUrl, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    tryAllTransports: true,
    withCredentials: true,
    auth: {
      token,
    },
    autoConnect: true,
    reconnection: true,
  });

  socket.on('connect', () => {
    rejoinTrackedRooms(socket);
  });

  socket.on('connect_error', (err) => {
    if (import.meta.env.DEV) {
      console.warn('[Socket] Connection notice:', err.message);
    }
  });

  return socket;
};

export const refreshSocketAuth = () => {
  if (!socket) {
    return initSocketClient();
  }
  const token = localStorage.getItem('smartq_token') || null;
  if ((socket.auth?.token || null) !== token) {
    socket.auth = { token };
    if (socket.connected) {
      socket.disconnect();
    }
    socket.connect();
  } else if (!socket.connected) {
    socket.connect();
  }
  return socket;
};

export const disconnectSocket = () => {
  joinedBranchIds.clear();
  joinedTokenIds.clear();
  joinedCounterIds.clear();
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => {
  if (!socket) {
    return initSocketClient();
  }
  return socket;
};

export const joinBranchQueue = (branchId) => {
  if (!branchId) return;
  const idStr = String(branchId);
  joinedBranchIds.add(idStr);
  const s = getSocket();
  if (s && s.connected) {
    s.emit('join:branch', idStr);
  }
};

export const leaveBranchQueue = (branchId) => {
  if (!branchId) return;
  const idStr = String(branchId);
  joinedBranchIds.delete(idStr);
  if (socket && socket.connected) {
    socket.emit('leave:branch', idStr);
  }
};

export const joinTokenRoom = (tokenId) => {
  if (!tokenId) return;
  const idStr = String(tokenId);
  joinedTokenIds.add(idStr);
  const s = getSocket();
  if (s && s.connected) {
    s.emit('join:token', idStr);
  }
};

export const leaveTokenRoom = (tokenId) => {
  if (!tokenId) return;
  const idStr = String(tokenId);
  joinedTokenIds.delete(idStr);
  if (socket && socket.connected) {
    socket.emit('leave:token', idStr);
  }
};

export const joinCounterRoom = (counterId) => {
  if (!counterId) return;
  const idStr = String(counterId);
  joinedCounterIds.add(idStr);
  const s = getSocket();
  if (s && s.connected) {
    s.emit('join:counter', idStr);
  }
};

export const leaveCounterRoom = (counterId) => {
  if (!counterId) return;
  const idStr = String(counterId);
  joinedCounterIds.delete(idStr);
  if (socket && socket.connected) {
    socket.emit('leave:counter', idStr);
  }
};

export default {
  getSocketUrl,
  initSocketClient,
  refreshSocketAuth,
  disconnectSocket,
  getSocket,
  joinBranchQueue,
  leaveBranchQueue,
  joinTokenRoom,
  leaveTokenRoom,
  joinCounterRoom,
  leaveCounterRoom,
};
