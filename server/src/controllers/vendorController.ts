import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import User from '../models/User.js';

const approveSchema = Joi.object({
  approved: Joi.boolean().required()
});

const listPendingVendors = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const vendors = await User.find({ role: 'VENDOR', isApprovedVendor: false }).sort({ createdAt: -1 });
    return res.json({ vendors });
  } catch (err) {
    return next(err);
  }
};

const approveVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = approveSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const vendor = await User.findById(req.params.id);
    if (!vendor || vendor.role !== 'VENDOR') {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.isApprovedVendor = value.approved;
    await vendor.save();
    return res.json({ message: value.approved ? 'Vendor approved' : 'Vendor rejected', vendor });
  } catch (err) {
    return next(err);
  }
};

const updateVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vendor = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'VENDOR' },
      req.body,
      { new: true }
    );
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });
    return res.json({ vendor });
  } catch (err) {
    return next(err);
  }
};

const deleteVendor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const vendor = await User.findOneAndDelete({ _id: req.params.id, role: 'VENDOR' });
    if (!vendor) return res.status(404).json({ message: 'Vendor not found' });
    return res.json({ message: 'Vendor deleted' });
  } catch (err) {
    return next(err);
  }
};

export default { listPendingVendors, approveVendor, updateVendor, deleteVendor };
