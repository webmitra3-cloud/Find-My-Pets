import { Schema, model, Document } from 'mongoose';

export interface ILiveTracking extends Document {
  listingId: Schema.Types.ObjectId;
  adopterId: Schema.Types.ObjectId;
  vendorId: Schema.Types.ObjectId;
  status: 'REQUESTED' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED';
  currentLocation?: {
    type: 'Point';
    coordinates: [number, number];
  };
  createdAt: Date;
  updatedAt: Date;
}

const liveTrackingSchema = new Schema<ILiveTracking>(
  {
    listingId: { type: Schema.Types.ObjectId, ref: 'PetListing', required: true },
    adopterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['REQUESTED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED'],
      default: 'REQUESTED'
    },
    currentLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] }
    }
  },
  { timestamps: true }
);

liveTrackingSchema.index({ currentLocation: '2dsphere' });
liveTrackingSchema.index({ listingId: 1, adopterId: 1 }, { unique: true });

const LiveTracking = model<ILiveTracking>('LiveTracking', liveTrackingSchema);

export default LiveTracking;
