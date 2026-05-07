import { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { verifyAccessToken } from './jwt.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import LiveTracking from '../models/LiveTracking.js';

let io: Server | null = null;

export const initSocket = (server: HttpServer) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.toString().replace('Bearer ', '');

    if (token) {
      try {
        const decoded = verifyAccessToken(token) as { userId: string; role: string };
        socket.data.userId = decoded.userId;
        socket.join(`user:${decoded.userId}`);
      } catch {
        // ignore invalid token
      }
    }

    socket.on('chat:join', (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('message:send', async (payload: { conversationId: string; text: string }) => {
      if (!payload?.conversationId || !payload?.text) return;
      const userId = socket.data.userId;
      if (!userId) return;

      const conversation = await Conversation.findById(payload.conversationId);
      if (!conversation) return;
      if (!conversation.participants.map((p) => p.toString()).includes(userId)) return;

      const message = await Message.create({
        conversationId: conversation._id,
        senderId: userId,
        text: payload.text
      });

      conversation.lastMessageAt = new Date();
      await conversation.save();

      const populatedMessage = await message.populate('senderId', 'name role');
      io?.to(`conversation:${conversation._id}`).emit('message:new', { message: populatedMessage });
    });

    socket.on(
      'tracking:location:update',
      async (payload: { trackingId: string; location: { lat: number; lng: number } }) => {
        const userId = socket.data.userId;
        if (!userId || !payload?.trackingId) return;
        const tracking = await LiveTracking.findById(payload.trackingId);
        if (!tracking || tracking.vendorId.toString() !== userId) return;
        tracking.currentLocation = {
          type: 'Point',
          coordinates: [payload.location.lng, payload.location.lat]
        };
        await tracking.save();
        io?.to(`tracking:${tracking._id}`).emit('tracking:location:update', {
          trackingId: tracking._id,
          location: payload.location
        });
      }
    );

    socket.on('tracking:join', (trackingId: string) => {
      socket.join(`tracking:${trackingId}`);
    });

    socket.on('order:join', (orderId: string) => {
      socket.join(`order:${orderId}`);
    });

    socket.on('disconnect', () => {
      // optional: emit offline
    });
  });

  return io;
};

export const getIo = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};
