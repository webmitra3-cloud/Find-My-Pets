import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import LiveTracking from '../models/LiveTracking.js';
import PetListing from '../models/PetListing.js';
import { getIo } from '../services/socket.js';

const requestSchema = Joi.object({
  listingId: Joi.string().required()
});

const statusSchema = Joi.object({
  status: Joi.string().valid('REQUESTED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED').required()
});

const locationSchema = Joi.object({
  trackingId: Joi.string().required(),
  location: Joi.object({
    lat: Joi.number().required(),
    lng: Joi.number().required()
  }).required()
});

const requestAdoption = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = requestSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const listing = await PetListing.findById(value.listingId);
    if (!listing || listing.type !== 'ADOPT') {
      return res.status(400).json({ message: 'Only adopt listings can be requested' });
    }

    if (!listing.isApproved) {
      return res.status(400).json({ message: 'Listing is not approved yet' });
    }

    const existing = await LiveTracking.findOne({ listingId: listing._id, adopterId: userId });
    if (existing) return res.json({ tracking: existing, message: 'Request already exists' });

    const tracking = await LiveTracking.create({
      listingId: listing._id,
      adopterId: userId,
      vendorId: listing.createdBy,
      status: 'REQUESTED'
    });

    return res.status(201).json({ message: 'Adoption request sent', tracking });
  } catch (err) {
    return next(err);
  }
};

const approveRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = Joi.object({ approved: Joi.boolean().required() }).validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const tracking = await LiveTracking.findById(req.params.id);
    if (!tracking) return res.status(404).json({ message: 'Tracking not found' });

    if (tracking.vendorId.toString() !== userId) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    if (!value.approved) {
      await tracking.deleteOne();
      return res.json({ message: 'Request denied' });
    }

    tracking.status = 'APPROVED';
    await tracking.save();

    try {
      const io = getIo();
      io.to(`tracking:${tracking._id}`).emit('tracking:status:update', { trackingId: tracking._id, status: 'APPROVED' });
    } catch {
      // ignore socket errors
    }

    return res.json({ message: 'Request approved', tracking });
  } catch (err) {
    return next(err);
  }
};

const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = statusSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    const role = (req as Request & { user?: { role?: string } }).user?.role;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const tracking = await LiveTracking.findById(req.params.id);
    if (!tracking) return res.status(404).json({ message: 'Tracking not found' });

    if (role !== 'ADMIN' && tracking.vendorId.toString() !== userId) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    tracking.status = value.status;
    await tracking.save();

    try {
      const io = getIo();
      io.to(`tracking:${tracking._id}`).emit('tracking:status:update', { trackingId: tracking._id, status: value.status });
    } catch {
      // ignore socket errors
    }

    return res.json({ message: 'Status updated', tracking });
  } catch (err) {
    return next(err);
  }
};

const updateLocation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = locationSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const userId = (req as Request & { user?: { userId?: string } }).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const tracking = await LiveTracking.findById(value.trackingId);
    if (!tracking) return res.status(404).json({ message: 'Tracking not found' });

    if (tracking.vendorId.toString() !== userId) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    tracking.currentLocation = { type: 'Point', coordinates: [value.location.lng, value.location.lat] };
    await tracking.save();

    try {
      const io = getIo();
      io.to(`tracking:${tracking._id}`).emit('tracking:location:update', {
        trackingId: tracking._id,
        location: value.location
      });
    } catch {
      // ignore socket errors
    }

    return res.json({ message: 'Location updated', tracking });
  } catch (err) {
    return next(err);
  }
};

const getTracking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string; role?: string } }).user?.userId;
    const role = (req as Request & { user?: { role?: string } }).user?.role;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const tracking = await LiveTracking.findById(req.params.id)
      .populate('listingId', 'name type images')
      .populate('adopterId', 'name')
      .populate('vendorId', 'name');

    if (!tracking) return res.status(404).json({ message: 'Tracking not found' });

    if (
      role !== 'ADMIN' &&
      tracking.adopterId.toString() !== userId &&
      tracking.vendorId.toString() !== userId
    ) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    return res.json({ tracking });
  } catch (err) {
    return next(err);
  }
};

const listMyTracking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as Request & { user?: { userId?: string; role?: string } }).user?.userId;
    const role = (req as Request & { user?: { role?: string } }).user?.role;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const query =
      role === 'VENDOR'
        ? { vendorId: userId }
        : role === 'USER'
          ? { adopterId: userId }
          : {};

    const tracking = await LiveTracking.find(query)
      .populate('listingId', 'name type images')
      .sort({ updatedAt: -1 });
    return res.json({ tracking });
  } catch (err) {
    return next(err);
  }
};

export default { requestAdoption, approveRequest, updateStatus, updateLocation, getTracking, listMyTracking };
