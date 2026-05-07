import { Document, Schema, model } from 'mongoose';

export type ProductCategory = 'FOOD' | 'ACCESSORIES' | 'MEDICINE' | 'GROOMING' | 'TOYS' | 'OTHER';
export type ProductStatus = 'ACTIVE' | 'OUT_OF_STOCK' | 'ARCHIVED';

export interface IProduct extends Document {
  vendorId: Schema.Types.ObjectId;
  name: string;
  description: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  stock: number;
  images: string[];
  sku?: string;
  tags: string[];
  status: ProductStatus;
  isApproved: boolean;
  approvedBy?: Schema.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['FOOD', 'ACCESSORIES', 'MEDICINE', 'GROOMING', 'TOYS', 'OTHER'],
      default: 'OTHER',
      index: true
    },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0 },
    images: { type: [String], required: true, default: [] },
    sku: { type: String, trim: true },
    tags: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['ACTIVE', 'OUT_OF_STOCK', 'ARCHIVED'],
      default: 'ACTIVE',
      index: true
    },
    isApproved: { type: Boolean, default: false, index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date }
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', category: 'text', tags: 'text' });

const Product = model<IProduct>('Product', productSchema);

export default Product;
