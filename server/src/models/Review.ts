import { Schema, model, Document } from 'mongoose';

export interface IReview extends Document {
  listingId: Schema.Types.ObjectId;
  reviewerId: Schema.Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>({
  listingId: { type: Schema.Types.ObjectId, ref: 'PetListing', required: true, index: true },
  reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: () => new Date() }
});

reviewSchema.index({ listingId: 1, reviewerId: 1 }, { unique: true });

const Review = model<IReview>('Review', reviewSchema);

export default Review;
