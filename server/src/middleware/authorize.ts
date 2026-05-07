import { NextFunction, Response } from 'express';
import { AuthRequest } from './auth.js';

export const requireRole = (roles: Array<'USER' | 'VENDOR' | 'ADMIN'>) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user || !roles.includes(user.role as 'USER' | 'VENDOR' | 'ADMIN')) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    return next();
  };
};

export default requireRole;
