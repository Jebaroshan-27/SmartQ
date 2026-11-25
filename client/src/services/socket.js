import { io } from 'socket.io-client';

let socket = null;

const getSocketUrl = () => {
  const explicitSocketUrl = String(import.meta.env.VITE_SOCKET_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (explicitSocketUrl) {
    return explicitSocketUrl;
  }

  const apiUrl = String(import.meta.env.VITE_API_URL || '').trim();
  if (apiUrl && /^https?:\/\//i.test(apiUrl)) {
    try {
      return new URL(apiUrl).origin;
    } catch {
      // Fallback to window origin
    }
  }
  return window.location.origin;
};

export const initSocketClient = () => {
  if (socket) return socket;

  const token = localStorage.getItem('smartq_token');

  socket = io(getSocketUrl(), {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: {
      token,
    },
    autoConnect: true,
  });

  socket.on('connect', () => {
    // console.log('[Socket] Connected to real-time server:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    // console.log('[Socket] Disconnected:', reason);
  });

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    return initSocketClient();
  }
  return socket;
};

export const joinBranchQueue = (branchId) => {
  const s = getSocket();
  if (s && branchId) {
    s.emit('join:branch', branchId);
  }
};

export const leaveBranchQueue = (branchId) => {
  const s = getSocket();
  if (s && branchId) {
    s.emit('leave:branch', branchId);
  }
};

export const joinTokenRoom = (tokenId) => {
  const s = getSocket();
  if (s && tokenId) {
    s.emit('join:token', tokenId);
  }
};

export const leaveTokenRoom = (tokenId) => {
  const s = getSocket();
  if (s && tokenId) {
    s.emit('leave:token', tokenId);
  }
};

export default {
  initSocketClient,
  getSocket,
  joinBranchQueue,
  leaveBranchQueue,
  joinTokenRoom,
  leaveTokenRoom,
};
