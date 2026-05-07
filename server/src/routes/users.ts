import { Router } from 'express';
import userController from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/search', authenticate, userController.searchUsers);
router.get('/', authenticate, requireRole(['ADMIN']), userController.getAllUsers);
router.patch('/me', authenticate, userController.updateProfile);
router.patch('/:id', authenticate, requireRole(['ADMIN']), userController.updateUser);
router.delete('/:id', authenticate, requireRole(['ADMIN']), userController.deleteUser);

export default router;
