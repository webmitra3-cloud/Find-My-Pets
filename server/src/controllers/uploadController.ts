import { Request, Response, NextFunction } from 'express';

const uploadImages = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const files = (req as Request & { files?: Express.Multer.File[] }).files || [];
    if (!files.length) return res.status(400).json({ message: 'No files uploaded' });
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const urls = files.map((file) => `${baseUrl}/uploads/${file.filename}`);
    return res.status(201).json({ urls });
  } catch (err) {
    return next(err);
  }
};

export default { uploadImages };
