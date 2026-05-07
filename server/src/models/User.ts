import { Schema, model, Document } from 'mongoose';

export type UserRole = 'USER' | 'VENDOR' | 'ADMIN';
export type ThemePreference = 'light' | 'dark';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  phone?: string;
  address?: string;
  role: UserRole;
  isApprovedVendor: boolean;
  avatar?: string;
  themePreference: ThemePreference;
  createdAt: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  phone: { type: String },
  address: { type: String },
  role: { type: String, enum: ['USER', 'VENDOR', 'ADMIN'], default: 'USER' },
  isApprovedVendor: { type: Boolean, default: false },
  avatar: { type: String },
  themePreference: { type: String, enum: ['light', 'dark'], default: 'light' },
  createdAt: { type: Date, default: () => new Date() }
});

const User = model<IUser>('User', userSchema);

export default User;
