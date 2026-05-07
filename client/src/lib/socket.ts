import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export const getSocket = () => {
  if (!socket) {
    const baseUrl = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:4000';
    const token = localStorage.getItem('accessToken');
    socket = io(baseUrl, {
      auth: { token }
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
