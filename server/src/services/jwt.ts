import jwt, { Secret, SignOptions } from 'jsonwebtoken';

const accessSecret: Secret = process.env.JWT_ACCESS_SECRET || 'access-secret';
const refreshSecret: Secret = process.env.JWT_REFRESH_SECRET || 'refresh-secret';
const accessExpiresIn = (process.env.JWT_ACCESS_EXP || '15m') as SignOptions['expiresIn'];
const refreshExpiresIn = (process.env.JWT_REFRESH_EXP || '30d') as SignOptions['expiresIn'];

export const signAccessToken = (payload: Record<string, unknown>) => {
  return jwt.sign(payload, accessSecret, { expiresIn: accessExpiresIn } as SignOptions);
};

export const signRefreshToken = (payload: Record<string, unknown>) => {
  return jwt.sign(payload, refreshSecret, { expiresIn: refreshExpiresIn } as SignOptions);
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, accessSecret);
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, refreshSecret);
};
