import { Router } from 'express';
import trackingController from '../controllers/trackingController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.post('/request', authenticate, requireRole(['USER']), trackingController.requestAdoption);
router.patch('/:id/approve', authenticate, requireRole(['VENDOR']), trackingController.approveRequest);
router.patch('/:id/status', authenticate, requireRole(['VENDOR', 'ADMIN']), trackingController.updateStatus);
router.post('/location', authenticate, requireRole(['VENDOR']), trackingController.updateLocation);
router.get('/mine', authenticate, trackingController.listMyTracking);
router.get('/:id', authenticate, trackingController.getTracking);

export default router;
