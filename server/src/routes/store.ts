import { Router } from 'express';
import storeController from '../controllers/storeController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/products', storeController.listPublicProducts);
router.get('/products/mine', authenticate, requireRole(['VENDOR']), storeController.listVendorProducts);
router.get('/products/admin', authenticate, requireRole(['ADMIN']), storeController.listAdminProducts);
router.get('/products/:id', storeController.getProduct);
router.get('/products/:id/reviews', storeController.listProductReviews);
router.get(
  '/products/:id/review-eligibility',
  authenticate,
  requireRole(['USER']),
  storeController.getReviewEligibility
);
router.post('/products', authenticate, requireRole(['VENDOR']), storeController.createProduct);
router.post(
  '/products/:id/reviews',
  authenticate,
  requireRole(['USER']),
  storeController.createProductReview
);
router.patch(
  '/products/:id',
  authenticate,
  requireRole(['VENDOR', 'ADMIN']),
  storeController.updateProduct
);
router.delete(
  '/products/:id',
  authenticate,
  requireRole(['VENDOR', 'ADMIN']),
  storeController.deleteProduct
);
router.patch(
  '/products/:id/approve',
  authenticate,
  requireRole(['ADMIN']),
  storeController.approveProduct
);

router.post('/orders/checkout', authenticate, requireRole(['USER']), storeController.checkout);
router.get('/orders/mine', authenticate, requireRole(['USER']), storeController.listMyOrders);
router.get('/orders/vendor', authenticate, requireRole(['VENDOR']), storeController.listVendorOrders);
router.get('/orders/:id', authenticate, storeController.getOrder);
router.post('/orders/:id/payments/khalti/verify', authenticate, storeController.verifyKhaltiPayment);
router.patch(
  '/orders/:id/tracking',
  authenticate,
  requireRole(['VENDOR', 'ADMIN']),
  storeController.updateOrderTracking
);

export default router;
