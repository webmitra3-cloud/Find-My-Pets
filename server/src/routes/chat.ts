import { Router } from 'express';
import chatController from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/conversations', authenticate, chatController.getConversations);
router.post('/conversations', authenticate, chatController.createConversation);
router.get('/messages/:conversationId', authenticate, chatController.getMessages);
router.post('/messages', authenticate, chatController.sendMessage);

export default router;
