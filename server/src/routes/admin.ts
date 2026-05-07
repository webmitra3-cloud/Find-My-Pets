import { Router } from 'express';
import adminController from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/dashboard', authenticate, requireRole(['ADMIN']), adminController.adminDashboard);

export default router;
