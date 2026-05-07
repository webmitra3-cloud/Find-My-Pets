import { Schema, model, Document } from 'mongoose';

export interface IMessage extends Document {
  conversationId: Schema.Types.ObjectId;
  senderId: Schema.Types.ObjectId;
  text: string;
  createdAt: Date;
  readBy: Schema.Types.ObjectId[];
}

const messageSchema = new Schema<IMessage>({
  conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
  senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: () => new Date() },
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }]
});

const Message = model<IMessage>('Message', messageSchema);

export default Message;
