import { Router } from 'express';
import reviewController from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.get('/:listingId', reviewController.listReviews);
router.post('/', authenticate, requireRole(['USER']), reviewController.addReview);

export default router;
