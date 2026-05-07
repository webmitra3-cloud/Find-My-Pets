import { Router } from 'express';
import vendorController from '../controllers/vendorController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/pending', authenticate, requireRole(['ADMIN']), vendorController.listPendingVendors);
router.patch('/:id/approve', authenticate, requireRole(['ADMIN']), vendorController.approveVendor);
router.patch('/:id', authenticate, requireRole(['ADMIN']), vendorController.updateVendor);
router.delete('/:id', authenticate, requireRole(['ADMIN']), vendorController.deleteVendor);

export default router;
