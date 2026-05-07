import bcrypt from 'bcrypt';
import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../services/jwt.js';
import { hashToken } from '../utils/hash.js';

const duplicateEmailMessage = 'Email already registered';

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).required(),
  phone: Joi.string().trim().optional(),
  address: Joi.string().trim().optional()
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required()
});

const isDuplicateKeyError = (err: unknown): err is { code: number } =>
  typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000;

const sanitizeUser = (user: typeof User.prototype) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  address: user.address,
  role: user.role,
  isApprovedVendor: user.isApprovedVendor,
  avatar: user.avatar,
  themePreference: user.themePreference,
  createdAt: user.createdAt
});

const setRefreshCookie = (res: Response, token: string) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
};

const registerUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const { name, email, password, phone, address } = value;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: duplicateEmailMessage });

    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email,
      passwordHash,
      phone,
      address,
      role: 'USER',
      isApprovedVendor: false
    });

    return res.status(201).json({ message: 'Registration complete. You can now log in.' });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ message: duplicateEmailMessage });
    }
    return next(err);
  }
};

const registerVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const { name, email, password, phone, address } = value;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: duplicateEmailMessage });

    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email,
      passwordHash,
      phone,
      address,
      role: 'VENDOR',
      isApprovedVendor: false
    });

    return res.status(201).json({
      message: 'Vendor registration submitted. Await admin approval before publishing listings.'
    });
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ message: duplicateEmailMessage });
    }
    return next(err);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Invalid credentials' });

    const { email, password } = value;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) return res.status(401).json({ message: 'Invalid credentials' });

    // Vendors can log in while awaiting approval; publishing stays gated by approvals.

    const payload = { userId: user._id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    const hashed = hashToken(refreshToken);

    await RefreshToken.create({
      userId: user._id,
      tokenHash: hashed,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    setRefreshCookie(res, refreshToken);

    return res.json({ accessToken, user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
};

const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) return res.status(401).json({ message: 'Missing refresh token' });

    const decoded = verifyRefreshToken(refreshToken) as { userId: string; role: string };
    const hashed = hashToken(refreshToken);
    const dbToken = await RefreshToken.findOne({ userId: decoded.userId, tokenHash: hashed, revoked: false });

    if (!dbToken) return res.status(401).json({ message: 'Refresh token revoked' });

    dbToken.revoked = true;
    await dbToken.save();

    const payload = { userId: decoded.userId, role: decoded.role };
    const newAccess = signAccessToken(payload);
    const newRefresh = signRefreshToken(payload);
    const newHash = hashToken(newRefresh);

    await RefreshToken.create({
      userId: decoded.userId,
      tokenHash: newHash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    setRefreshCookie(res, newRefresh);
    return res.json({ accessToken: newAccess });
  } catch (err) {
    return next(err);
  }
};

const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.cookies;
    if (refreshToken) {
      const hashed = hashToken(refreshToken);
      await RefreshToken.updateMany({ tokenHash: hashed }, { revoked: true });
    }

    res.clearCookie('refreshToken');
    return res.json({ message: 'Logged out' });
  } catch (err) {
    return next(err);
  }
};

const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return next(err);
  }
};

export default { registerUser, registerVendor, login, refresh, logout, me };
