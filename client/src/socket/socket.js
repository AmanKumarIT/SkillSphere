import { io } from 'socket.io-client';
import { store } from '../app/store';

let socket = null;
let connectionCount = 0;

export const connectSocket = () => {
  const state = store.getState();
  const token = state.auth.token;

  if (!token) return null;

  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });
  }

  connectionCount++;
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    connectionCount--;
    if (connectionCount <= 0) {
      socket.disconnect();
      socket = null;
      connectionCount = 0;
    }
  }
};
