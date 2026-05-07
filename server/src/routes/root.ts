import { Router } from 'express';
import authRouter from './auth.js';
import usersRouter from './users.js';
import vendorsRouter from './vendors.js';
import listingsRouter from './listings.js';
import reviewsRouter from './reviews.js';
import chatRouter from './chat.js';
import trackingRouter from './tracking.js';
import uploadsRouter from './uploads.js';
import adminRouter from './admin.js';
import storeRouter from './store.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ status: 'ok', message: 'Pet Platform API is running' });
});

router.use('/auth', authRouter);
router.use('/users', usersRouter);
router.use('/vendors', vendorsRouter);
router.use('/listings', listingsRouter);
router.use('/reviews', reviewsRouter);
router.use('/chat', chatRouter);
router.use('/tracking', trackingRouter);
router.use('/uploads', uploadsRouter);
router.use('/admin', adminRouter);
router.use('/store', storeRouter);

export default router;
