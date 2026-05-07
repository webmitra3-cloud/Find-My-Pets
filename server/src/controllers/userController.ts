import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import User from '../models/User.js';

const updateProfileSchema = Joi.object({
  name: Joi.string().min(2).optional(),
  phone: Joi.string().optional(),
  address: Joi.string().optional(),
  avatar: Joi.string().uri().optional(),
  themePreference: Joi.string().valid('light', 'dark').optional()
});

const adminUpdateSchema = Joi.object({
  name: Joi.string().min(2).optional(),
  email: Joi.string().email().optional(),
  role: Joi.string().valid('USER', 'VENDOR', 'ADMIN').optional(),
  isApprovedVendor: Joi.boolean().optional(),
  phone: Joi.string().optional(),
  address: Joi.string().optional()
});

const getAllUsers = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
};

const searchUsers = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = (req.query.q as string) || '';
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!query) return res.json({ users: [] });
    const users = await User.find({
      _id: { $ne: userId },
      $or: [{ name: { $regex: query, $options: 'i' } }, { email: { $regex: query, $options: 'i' } }]
    })
      .select('name email role')
      .limit(10);
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
};

const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = updateProfileSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const user = await User.findByIdAndUpdate(userId, value, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
};

const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User deleted' });
  } catch (err) {
    return next(err);
  }
};

const updateUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = adminUpdateSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });
    const user = await User.findByIdAndUpdate(req.params.id, value, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
};

export default { getAllUsers, updateProfile, deleteUser, updateUser, searchUsers };
