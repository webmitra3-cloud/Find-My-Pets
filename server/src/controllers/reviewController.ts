import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import Review from '../models/Review.js';
import PetListing from '../models/PetListing.js';
import LiveTracking from '../models/LiveTracking.js';

const reviewSchema = Joi.object({
  listingId: Joi.string().required(),
  rating: Joi.number().min(1).max(5).required(),
  comment: Joi.string().min(3).required()
});

const addReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = reviewSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const listing = await PetListing.findById(value.listingId);
    if (!listing || listing.type !== 'ADOPT') {
      return res.status(400).json({ message: 'Reviews are only available for adopt listings' });
    }

    const tracking = await LiveTracking.findOne({
      listingId: listing._id,
      adopterId: userId,
      status: 'COMPLETED'
    });

    if (!tracking) {
      return res.status(403).json({ message: 'Complete adoption tracking before leaving a review.' });
    }

    const review = await Review.create({
      listingId: listing._id,
      reviewerId: userId,
      rating: value.rating,
      comment: value.comment
    });

    return res.status(201).json({ message: 'Review added', review });
  } catch (err) {
    return next(err);
  }
};

const listReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await Review.find({ listingId: req.params.listingId })
      .populate('reviewerId', 'name avatar')
      .sort({ createdAt: -1 });
    return res.json({ reviews });
  } catch (err) {
    return next(err);
  }
};

export default { addReview, listReviews };
