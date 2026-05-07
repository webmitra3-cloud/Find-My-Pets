import { Schema, model, Document } from 'mongoose';

export interface IConversation extends Document {
  participants: Schema.Types.ObjectId[];
  listingId?: Schema.Types.ObjectId;
  productId?: Schema.Types.ObjectId;
  orderId?: Schema.Types.ObjectId;
  lastMessageAt?: Date;
  createdAt: Date;
}

const conversationSchema = new Schema<IConversation>({
  participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
  listingId: { type: Schema.Types.ObjectId, ref: 'PetListing' },
  productId: { type: Schema.Types.ObjectId, ref: 'Product' },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  lastMessageAt: { type: Date },
  createdAt: { type: Date, default: () => new Date() }
});

conversationSchema.index({ participants: 1, listingId: 1, productId: 1, orderId: 1 });

const Conversation = model<IConversation>('Conversation', conversationSchema);

export default Conversation;
