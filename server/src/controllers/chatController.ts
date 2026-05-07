import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { getIo } from '../services/socket.js';

const createConversationSchema = Joi.object({
  participantId: Joi.string().required(),
  listingId: Joi.string().optional(),
  productId: Joi.string().optional(),
  orderId: Joi.string().optional()
});

const sendMessageSchema = Joi.object({
  conversationId: Joi.string().required(),
  text: Joi.string().min(1).required()
});

const getConversations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name avatar role')
      .populate('listingId', 'name')
      .populate('productId', 'name')
      .populate('orderId', 'code status')
      .sort({ lastMessageAt: -1, createdAt: -1 });
    return res.json({ conversations });
  } catch (err) {
    return next(err);
  }
};

const createConversation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = createConversationSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const participants = [userId, value.participantId];
    const query: Record<string, unknown> = {
      participants: { $all: participants, $size: participants.length },
      listingId: value.listingId ? value.listingId : { $exists: false },
      productId: value.productId ? value.productId : { $exists: false },
      orderId: value.orderId ? value.orderId : { $exists: false }
    };

    const existing = await Conversation.findOne(query)
      .populate('participants', 'name avatar role')
      .populate('listingId', 'name')
      .populate('productId', 'name')
      .populate('orderId', 'code status');

    if (existing) return res.json({ conversation: existing });

    const conversation = await Conversation.create({
      participants,
      listingId: value.listingId,
      productId: value.productId,
      orderId: value.orderId
    });

    await conversation.populate('participants', 'name avatar role');
    await conversation.populate('listingId', 'name');
    await conversation.populate('productId', 'name');
    await conversation.populate('orderId', 'code status');
    const populated = conversation;
    return res.status(201).json({ conversation: populated });
  } catch (err) {
    return next(err);
  }
};

const getMessages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });

    if (!conversation.participants.map((p) => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const messages = await Message.find({ conversationId: conversation._id })
      .populate('senderId', 'name role')
      .sort({ createdAt: 1 });
    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
};

const sendMessage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = sendMessageSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const conversation = await Conversation.findById(value.conversationId);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found' });

    if (!conversation.participants.map((p) => p.toString()).includes(userId)) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const message = await Message.create({
      conversationId: conversation._id,
      senderId: userId,
      text: value.text
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populatedMessage = await message.populate('senderId', 'name role');

    try {
      const io = getIo();
      io.to(`conversation:${conversation._id}`).emit('message:new', { message: populatedMessage });
    } catch {
      // socket not initialized in some test contexts
    }

    return res.status(201).json({ message: populatedMessage });
  } catch (err) {
    return next(err);
  }
};

export default { getConversations, createConversation, getMessages, sendMessage };
