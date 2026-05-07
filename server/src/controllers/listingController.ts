import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import PetListing from '../models/PetListing.js';
import LiveTracking from '../models/LiveTracking.js';
import PDFDocument from 'pdfkit';

const listingSchema = Joi.object({
  type: Joi.string().valid('LOST', 'ADOPT').required(),
  name: Joi.string().min(2).required(),
  species: Joi.string().valid('dog', 'cat', 'other').required(),
  breed: Joi.string().allow('', null).optional(),
  gender: Joi.string().valid('male', 'female', 'unknown').required(),
  size: Joi.string().valid('small', 'medium', 'large').required(),
  color: Joi.string().allow('', null).optional(),
  age: Joi.string().allow('', null).optional(),
  description: Joi.string().min(10).required(),
  images: Joi.array().items(Joi.string().uri()).min(1).required(),
  lostFromAddress: Joi.string().when('type', { is: 'LOST', then: Joi.required(), otherwise: Joi.forbidden() }),
  shelterAddress: Joi.string().when('type', { is: 'ADOPT', then: Joi.required(), otherwise: Joi.forbidden() }),
  lastSeenDate: Joi.date().optional(),
  location: Joi.object({
    lat: Joi.number().required(),
    lng: Joi.number().required()
  }).required(),
  locationAddressText: Joi.string().required(),
  status: Joi.string().valid('ACTIVE', 'RESOLVED', 'ADOPTED').optional()
});

const updateListingSchema = listingSchema.fork(
  ['type', 'name', 'species', 'gender', 'size', 'description', 'images', 'location', 'locationAddressText'],
  (schema) => schema.optional()
);

const createListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload: Record<string, unknown> = { ...req.body };
    if (payload.shelterAddress === '' || payload.shelterAddress === null) delete payload.shelterAddress;
    if (payload.lostFromAddress === '' || payload.lostFromAddress === null) delete payload.lostFromAddress;
    if (payload.lastSeenDate === '' || payload.lastSeenDate === null) delete payload.lastSeenDate;
    if (payload.type === 'LOST') delete payload.shelterAddress;
    if (payload.type === 'ADOPT') delete payload.lostFromAddress;

    const { error, value } = listingSchema.validate(payload, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const user = (req as Request & { user?: { userId?: string; role?: string } }).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const allowedStatus = value.type === 'LOST' ? ['ACTIVE', 'RESOLVED'] : ['ACTIVE', 'ADOPTED'];
    if (value.status && !allowedStatus.includes(value.status)) {
      return res.status(400).json({ message: 'Invalid status for listing type' });
    }

    const listing = await PetListing.create({
      type: value.type,
      name: value.name,
      species: value.species,
      breed: value.breed,
      gender: value.gender,
      size: value.size,
      color: value.color,
      age: value.age,
      description: value.description,
      images: value.images,
      lostFromAddress: value.lostFromAddress,
      shelterAddress: value.shelterAddress,
      lastSeenDate: value.lastSeenDate,
      location: { type: 'Point', coordinates: [value.location.lng, value.location.lat] },
      locationAddressText: value.locationAddressText,
      createdBy: user.userId,
      createdByRoleSnapshot: user.role === 'VENDOR' ? 'VENDOR' : 'USER',
      status: value.status || 'ACTIVE',
      isApproved: false
    });

    return res.status(201).json({
      message: 'Listing created. Awaiting admin approval before it appears publicly.',
      listing
    });
  } catch (err) {
    return next(err);
  }
};

const updateListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { userId?: string; role?: string } }).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const listing = await PetListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    const payload: Record<string, unknown> = { ...req.body };
    if (payload.shelterAddress === '' || payload.shelterAddress === null) delete payload.shelterAddress;
    if (payload.lostFromAddress === '' || payload.lostFromAddress === null) delete payload.lostFromAddress;
    if (payload.lastSeenDate === '' || payload.lastSeenDate === null) delete payload.lastSeenDate;

    const effectiveType = (payload.type as string | undefined) ?? listing.type;
    if (effectiveType === 'LOST') delete payload.shelterAddress;
    if (effectiveType === 'ADOPT') delete payload.lostFromAddress;

    const { error, value } = updateListingSchema.validate(payload, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    if (user.role !== 'ADMIN' && listing.createdBy.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to update this listing' });
    }

    if (value.status) {
      const effectiveType = value.type ?? listing.type;
      const allowedStatus = effectiveType === 'LOST' ? ['ACTIVE', 'RESOLVED'] : ['ACTIVE', 'ADOPTED'];
      if (!allowedStatus.includes(value.status)) {
        return res.status(400).json({ message: 'Invalid status for listing type' });
      }
    }

    if (value.location) {
      listing.location = { type: 'Point', coordinates: [value.location.lng, value.location.lat] };
    }

    Object.assign(listing, {
      type: value.type ?? listing.type,
      name: value.name ?? listing.name,
      species: value.species ?? listing.species,
      breed: value.breed ?? listing.breed,
      gender: value.gender ?? listing.gender,
      size: value.size ?? listing.size,
      color: value.color ?? listing.color,
      age: value.age ?? listing.age,
      description: value.description ?? listing.description,
      images: value.images ?? listing.images,
      lostFromAddress: value.lostFromAddress ?? listing.lostFromAddress,
      shelterAddress: value.shelterAddress ?? listing.shelterAddress,
      lastSeenDate: value.lastSeenDate ?? listing.lastSeenDate,
      locationAddressText: value.locationAddressText ?? listing.locationAddressText,
      status: value.status ?? listing.status
    });

    if (user.role !== 'ADMIN') {
      listing.isApproved = false;
      listing.approvedBy = undefined;
      listing.approvedAt = undefined;
    }

    await listing.save();

    return res.json({
      message: user.role !== 'ADMIN' ? 'Listing updated. Pending admin approval again.' : 'Listing updated.',
      listing
    });
  } catch (err) {
    return next(err);
  }
};

const deleteListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { userId?: string; role?: string } }).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const listing = await PetListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (user.role !== 'ADMIN' && listing.createdBy.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to delete this listing' });
    }

    await listing.deleteOne();
    return res.json({ message: 'Listing deleted' });
  } catch (err) {
    return next(err);
  }
};

const listPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      type,
      search,
      gender,
      size,
      species,
      sort = 'newest',
      lat,
      lng,
      radiusKm
    } = req.query as Record<string, string>;

    const query: Record<string, unknown> = { isApproved: true };
    if (type) query.type = type;
    if (gender) query.gender = gender;
    if (size) query.size = size;
    if (species) query.species = species;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { breed: { $regex: search, $options: 'i' } },
        { species: { $regex: search, $options: 'i' } }
      ];
    }

    if (lat && lng && radiusKm) {
      const radius = Number(radiusKm) / 6378.1;
      query.location = {
        $geoWithin: {
          $centerSphere: [[Number(lng), Number(lat)], radius]
        }
      };
    }

    const sortOption = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const listings = await PetListing.find(query).populate('createdBy', 'name role isApprovedVendor address');

    const filtered = listings.filter((listing) => {
      if (listing.createdByRoleSnapshot === 'VENDOR') {
        const creator = listing.createdBy as unknown as { isApprovedVendor?: boolean };
        return Boolean(creator?.isApprovedVendor);
      }
      return true;
    });

    const sorted = filtered.sort((a, b) => {
      if (sortOption.createdAt === 1) return a.createdAt.getTime() - b.createdAt.getTime();
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    return res.json({ listings: sorted });
  } catch (err) {
    return next(err);
  }
};

const listMine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { userId?: string } }).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });
    const listings = await PetListing.find({ createdBy: user.userId }).sort({ createdAt: -1 });
    return res.json({ listings });
  } catch (err) {
    return next(err);
  }
};

const getListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const listing = await PetListing.findById(req.params.id).populate('createdBy', 'name role isApprovedVendor');
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (listing.isApproved) {
      return res.json({ listing });
    }

    const user = (req as Request & { user?: { userId?: string; role?: string } }).user;
    if (user?.role === 'ADMIN' || listing.createdBy.toString() === user?.userId) {
      return res.json({ listing });
    }

    return res.status(403).json({ message: 'Not authorized to view this listing' });
  } catch (err) {
    return next(err);
  }
};

const listPending = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type } = req.query as Record<string, string>;
    const query: Record<string, unknown> = { isApproved: false };
    if (type) query.type = type;
    const listings = await PetListing.find(query).sort({ createdAt: -1 });
    return res.json({ listings });
  } catch (err) {
    return next(err);
  }
};

const approveListing = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const schema = Joi.object({ approved: Joi.boolean().required() });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const listing = await PetListing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });

    if (value.approved) {
      listing.isApproved = true;
      listing.approvedBy = (req as Request & { user?: { userId?: string } }).user?.userId as any;
      listing.approvedAt = new Date();
    } else {
      listing.isApproved = false;
      listing.approvedBy = undefined;
      listing.approvedAt = undefined;
    }

    await listing.save();
    return res.json({ message: value.approved ? 'Listing approved' : 'Listing rejected', listing });
  } catch (err) {
    return next(err);
  }
};

const adminSummary = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const totalLost = await PetListing.countDocuments({ type: 'LOST' });
    const totalAdopt = await PetListing.countDocuments({ type: 'ADOPT' });
    const pendingApprovals = await PetListing.countDocuments({ isApproved: false });
    return res.json({ totalLost, totalAdopt, pendingApprovals });
  } catch (err) {
    return next(err);
  }
};

const vendorReports = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as Request & { user?: { userId?: string } }).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });
    const listings = await PetListing.find({ createdBy: user.userId, type: 'ADOPT' });
    const tracking = await LiveTracking.find({ vendorId: user.userId }).populate('listingId', 'name');
    const total = listings.length;
    const adopted = listings.filter((l) => l.status === 'ADOPTED').length;
    const active = listings.filter((l) => l.status === 'ACTIVE').length;
    const pending = listings.filter((l) => !l.isApproved).length;

    const format = (req.query.format as string | undefined)?.toLowerCase();

    if (format === 'csv') {
      const headers = ['Listing', 'Status', 'Approved', 'Tracking Requests'];
      const rows = listings.map((listing) => {
        const trackCount = tracking.filter((t) => t.listingId?.toString() === listing._id.toString()).length;
        return [
          `"${listing.name}"`,
          listing.status,
          listing.isApproved ? 'YES' : 'NO',
          trackCount.toString()
        ].join(',');
      });
      const csv = [headers.join(','), ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="vendor-report.csv"');
      return res.send(csv);
    }

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="vendor-report.pdf"');
      const doc = new PDFDocument();
      doc.pipe(res);
      doc.fontSize(18).text('Vendor Report', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(`Total adopt listings: ${total}`);
      doc.text(`Active: ${active}`);
      doc.text(`Adopted: ${adopted}`);
      doc.text(`Pending approvals: ${pending}`);
      doc.moveDown();
      doc.text('Tracking Requests:', { underline: true });
      tracking.forEach((item) => {
        const listingName = (item.listingId as unknown as { name?: string })?.name ?? 'Listing';
        doc.text(`${listingName} - ${item.status}`);
      });
      doc.end();
      return;
    }

    return res.json({ total, adopted, active, pending, tracking });
  } catch (err) {
    return next(err);
  }
};

export default {
  createListing,
  updateListing,
  deleteListing,
  listPublic,
  listMine,
  getListing,
  listPending,
  approveListing,
  adminSummary,
  vendorReports
};
