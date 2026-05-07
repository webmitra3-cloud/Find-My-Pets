import { Router } from 'express';
import listingController from '../controllers/listingController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/public', listingController.listPublic);
router.get('/mine', authenticate, listingController.listMine);
router.get('/admin/pending', authenticate, requireRole(['ADMIN']), listingController.listPending);
router.get('/admin/summary', authenticate, requireRole(['ADMIN']), listingController.adminSummary);
router.get('/vendor/reports', authenticate, requireRole(['VENDOR']), listingController.vendorReports);
router.get('/:id', listingController.getListing);
router.post('/', authenticate, listingController.createListing);
router.patch('/:id', authenticate, listingController.updateListing);
router.delete('/:id', authenticate, listingController.deleteListing);
router.patch('/:id/approve', authenticate, requireRole(['ADMIN']), listingController.approveListing);

export default router;
