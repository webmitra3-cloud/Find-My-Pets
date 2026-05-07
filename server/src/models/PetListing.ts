import { Schema, model, Document } from 'mongoose';

export type ListingType = 'LOST' | 'ADOPT';
export type ListingStatus = 'ACTIVE' | 'RESOLVED' | 'ADOPTED';

export interface IPetListing extends Document {
  type: ListingType;
  name: string;
  species: 'dog' | 'cat' | 'other';
  breed?: string;
  gender: 'male' | 'female' | 'unknown';
  size: 'small' | 'medium' | 'large';
  color?: string;
  age?: string;
  description: string;
  images: string[];
  lostFromAddress?: string;
  shelterAddress?: string;
  lastSeenDate?: Date;
  location: {
    type: 'Point';
    coordinates: [number, number];
  };
  locationAddressText: string;
  createdBy: Schema.Types.ObjectId;
  createdByRoleSnapshot: 'USER' | 'VENDOR';
  status: ListingStatus;
  isApproved: boolean;
  approvedBy?: Schema.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
}

const petListingSchema = new Schema<IPetListing>({
  type: { type: String, enum: ['LOST', 'ADOPT'], required: true, index: true },
  name: { type: String, required: true, trim: true },
  species: { type: String, enum: ['dog', 'cat', 'other'], required: true },
  breed: { type: String },
  gender: { type: String, enum: ['male', 'female', 'unknown'], required: true },
  size: { type: String, enum: ['small', 'medium', 'large'], required: true },
  color: { type: String },
  age: { type: String },
  description: { type: String, required: true },
  images: { type: [String], required: true },
  lostFromAddress: { type: String },
  shelterAddress: { type: String },
  lastSeenDate: { type: Date },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },
  locationAddressText: { type: String, required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdByRoleSnapshot: { type: String, enum: ['USER', 'VENDOR'], required: true },
  status: { type: String, enum: ['ACTIVE', 'RESOLVED', 'ADOPTED'], default: 'ACTIVE' },
  isApproved: { type: Boolean, default: false, index: true },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
  createdAt: { type: Date, default: () => new Date() }
});

petListingSchema.index({ location: '2dsphere' });

const PetListing = model<IPetListing>('PetListing', petListingSchema);

export default PetListing;
