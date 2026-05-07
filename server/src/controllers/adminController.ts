import { Request, Response, NextFunction } from 'express';
import User from '../models/User.js';
import PetListing from '../models/PetListing.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';

const adminDashboard = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'USER' });
    const totalVendors = await User.countDocuments({ role: 'VENDOR' });
    const pendingVendors = await User.countDocuments({ role: 'VENDOR', isApprovedVendor: false });
    const totalLost = await PetListing.countDocuments({ type: 'LOST' });
    const totalAdopt = await PetListing.countDocuments({ type: 'ADOPT' });
    const pendingListings = await PetListing.countDocuments({ isApproved: false });
    const totalProducts = await Product.countDocuments();
    const pendingProducts = await Product.countDocuments({ isApproved: false });
    const totalOrders = await Order.countDocuments();
    const activeOrders = await Order.countDocuments({
      status: { $in: ['PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY'] }
    });

    const listingTrend = await PetListing.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const approvalTrend = await PetListing.aggregate([
      { $match: { isApproved: true, approvedAt: { $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$approvedAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const distribution = await PetListing.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    return res.json({
      totalUsers,
      totalVendors,
      pendingVendors,
      totalLost,
      totalAdopt,
      pendingListings,
      totalProducts,
      pendingProducts,
      totalOrders,
      activeOrders,
      listingTrend,
      approvalTrend,
      distribution
    });
  } catch (err) {
    return next(err);
  }
};

export default { adminDashboard };
