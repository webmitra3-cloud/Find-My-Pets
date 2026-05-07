import { Document, Schema, model } from 'mongoose';

export interface IProductReview extends Document {
  productId: Schema.Types.ObjectId;
  orderId: Schema.Types.ObjectId;
  reviewerId: Schema.Types.ObjectId;
  vendorId: Schema.Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
}

const productReviewSchema = new Schema<IProductReview>({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: () => new Date() }
});

productReviewSchema.index({ productId: 1, orderId: 1, reviewerId: 1 }, { unique: true });

const ProductReview = model<IProductReview>('ProductReview', productReviewSchema);

export default ProductReview;
