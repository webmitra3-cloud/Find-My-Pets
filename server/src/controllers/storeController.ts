import { NextFunction, Request, Response } from 'express';
import Joi from 'joi';
import { Types } from 'mongoose';
import Product from '../models/Product.js';
import ProductReview from '../models/ProductReview.js';
import Order, { IOrder, OrderPaymentStatus, OrderStatus } from '../models/Order.js';
import User from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';
import { getIo } from '../services/socket.js';

type KhaltiLookupResponse = {
  pidx?: string;
  status?: string;
  transaction_id?: string;
  total_amount?: number;
  fee?: number;
};

const productSchema = Joi.object({
  name: Joi.string().trim().min(2).required(),
  description: Joi.string().trim().min(10).required(),
  category: Joi.string().valid('FOOD', 'ACCESSORIES', 'MEDICINE', 'GROOMING', 'TOYS', 'OTHER').required(),
  price: Joi.number().min(0).required(),
  compareAtPrice: Joi.number().min(0).allow(null).optional(),
  stock: Joi.number().integer().min(0).required(),
  images: Joi.array().items(Joi.string().uri()).min(1).required(),
  sku: Joi.string().allow('', null).optional(),
  tags: Joi.array().items(Joi.string().trim()).optional(),
  status: Joi.string().valid('ACTIVE', 'OUT_OF_STOCK', 'ARCHIVED').optional()
});

const updateProductSchema = productSchema.fork(
  ['name', 'description', 'category', 'price', 'stock', 'images'],
  (schema) => schema.optional()
);

const approveSchema = Joi.object({
  approved: Joi.boolean().required()
});

const checkoutSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string().required(),
        quantity: Joi.number().integer().min(1).required()
      })
    )
    .min(1)
    .required(),
  shippingAddress: Joi.object({
    fullName: Joi.string().trim().min(2).required(),
    email: Joi.string().trim().email().required(),
    phone: Joi.string().trim().min(7).required(),
    addressLine1: Joi.string().trim().min(3).required(),
    addressLine2: Joi.string().trim().allow('', null).optional(),
    city: Joi.string().trim().min(2).required(),
    region: Joi.string().trim().allow('', null).optional(),
    postalCode: Joi.string().trim().allow('', null).optional(),
    notes: Joi.string().trim().allow('', null).optional()
  }).required()
});

const orderTrackingSchema = Joi.object({
  status: Joi.string()
    .valid('PAID', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')
    .optional(),
  trackingCode: Joi.string().trim().allow('', null).optional(),
  courierName: Joi.string().trim().allow('', null).optional(),
  estimatedDelivery: Joi.date().allow(null).optional(),
  note: Joi.string().trim().allow('', null).optional()
}).or('status', 'trackingCode', 'courierName', 'estimatedDelivery', 'note');

const productReviewSchema = Joi.object({
  rating: Joi.number().min(1).max(5).required(),
  comment: Joi.string().trim().min(3).required()
});

const normalizeNumber = (value: number) => Number(value.toFixed(2));

const serializeStatusHistoryEntry = (status: OrderStatus, changedBy: string | undefined, note?: string) => ({
  status,
  changedBy: changedBy ? (new Types.ObjectId(changedBy) as any) : undefined,
  note,
  createdAt: new Date()
});

const emitOrderUpdate = (order: IOrder) => {
  try {
    const io = getIo();
    io.to(`order:${order._id}`).emit('order:update', { order });
  } catch {
    // ignore socket errors in non-live contexts
  }
};

const getApprovedVendorIds = async () => User.find({ role: 'VENDOR', isApprovedVendor: true }).distinct('_id');

const getKhaltiBaseUrl = () => process.env.KHALTI_BASE_URL || 'https://dev.khalti.com/api/v2';

const khaltiRequest = async <T>(path: string, body: Record<string, unknown>) => {
  const secretKey = process.env.KHALTI_SECRET_KEY;
  if (!secretKey) {
    throw new Error('KHALTI_SECRET_KEY is not configured');
  }

  const response = await fetch(`${getKhaltiBaseUrl()}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${secretKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const raw = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    parsed = { message: raw };
  }

  if (!response.ok) {
    const message =
      (typeof parsed.detail === 'string' && parsed.detail) ||
      (typeof parsed.message === 'string' && parsed.message) ||
      'Khalti request failed';
    throw new Error(message);
  }

  return parsed as T;
};

const initiateKhaltiPayment = async (order: IOrder) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const purchaseOrderName =
    order.items.length === 1 ? order.items[0].name : `${order.items[0].name} + ${order.items.length - 1} more item(s)`;

  return khaltiRequest<{
    pidx: string;
    payment_url: string;
  }>('/epayment/initiate/', {
    return_url: `${clientUrl}/store/checkout/result?orderId=${order._id}`,
    website_url: clientUrl,
    amount: Math.round(order.totalAmount * 100),
    purchase_order_id: order.code,
    purchase_order_name: purchaseOrderName,
    customer_info: {
      name: order.shippingAddress.fullName,
      email: order.shippingAddress.email,
      phone: order.shippingAddress.phone
    }
  });
};

const lookupKhaltiPayment = async (pidx: string) => khaltiRequest<KhaltiLookupResponse>('/epayment/lookup/', { pidx });

const listPublicProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, category, sort = 'newest' } = req.query as Record<string, string>;
    const approvedVendorIds = await getApprovedVendorIds();
    const query: Record<string, unknown> = {
      isApproved: true,
      vendorId: { $in: approvedVendorIds },
      status: { $ne: 'ARCHIVED' }
    };

    if (category) query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    const sortOption: Record<string, 1 | -1> =
      sort === 'price-asc'
        ? { price: 1, createdAt: -1 }
        : sort === 'price-desc'
          ? { price: -1, createdAt: -1 }
          : { createdAt: -1 };

    const products = await Product.find(query)
      .populate('vendorId', 'name avatar address isApprovedVendor')
      .sort(sortOption);

    return res.json({ products });
  } catch (err) {
    return next(err);
  }
};

const getProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await Product.findById(req.params.id).populate('vendorId', 'name avatar address isApprovedVendor');
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const authReq = req as AuthRequest;
    const canViewUnapproved = authReq.user?.role === 'ADMIN' || product.vendorId.toString() === authReq.user?.userId;

    if (!product.isApproved && !canViewUnapproved) {
      return res.status(403).json({ message: 'Product is not available yet' });
    }

    const reviewSummary = await ProductReview.aggregate([
      { $match: { productId: new Types.ObjectId(req.params.id) } },
      {
        $group: {
          _id: '$productId',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);

    return res.json({
      product,
      reviewSummary: reviewSummary[0] || { averageRating: 0, totalReviews: 0 }
    });
  } catch (err) {
    return next(err);
  }
};

const listVendorProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as AuthRequest).user?.userId;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const products = await Product.find({ vendorId: userId }).sort({ createdAt: -1 });
    return res.json({ products });
  } catch (err) {
    return next(err);
  }
};

const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = productSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const product = await Product.create({
      vendorId: user.userId,
      name: value.name,
      description: value.description,
      category: value.category,
      price: normalizeNumber(value.price),
      compareAtPrice: typeof value.compareAtPrice === 'number' ? normalizeNumber(value.compareAtPrice) : undefined,
      stock: value.stock,
      images: value.images,
      sku: value.sku || undefined,
      tags: (value.tags ?? []).filter(Boolean),
      status: value.status || (value.stock > 0 ? 'ACTIVE' : 'OUT_OF_STOCK'),
      isApproved: false
    });

    return res.status(201).json({
      message: 'Product created. Awaiting admin approval before it appears in the store.',
      product
    });
  } catch (err) {
    return next(err);
  }
};

const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (user.role !== 'ADMIN' && product.vendorId.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to update this product' });
    }

    const { error, value } = updateProductSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    Object.assign(product, {
      name: value.name ?? product.name,
      description: value.description ?? product.description,
      category: value.category ?? product.category,
      price: typeof value.price === 'number' ? normalizeNumber(value.price) : product.price,
      compareAtPrice:
        typeof value.compareAtPrice === 'number'
          ? normalizeNumber(value.compareAtPrice)
          : value.compareAtPrice === null
            ? undefined
            : product.compareAtPrice,
      stock: value.stock ?? product.stock,
      images: value.images ?? product.images,
      sku: value.sku === null || value.sku === '' ? undefined : value.sku ?? product.sku,
      tags: value.tags ?? product.tags,
      status:
        value.status ??
        (value.stock === 0
          ? 'OUT_OF_STOCK'
          : product.status === 'OUT_OF_STOCK' && (value.stock ?? product.stock) > 0
            ? 'ACTIVE'
            : product.status)
    });

    if (user.role !== 'ADMIN') {
      product.isApproved = false;
      product.approvedAt = undefined;
      product.approvedBy = undefined;
    }

    await product.save();

    return res.json({
      message: user.role === 'ADMIN' ? 'Product updated' : 'Product updated and sent for approval again.',
      product
    });
  } catch (err) {
    return next(err);
  }
};

const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (user.role !== 'ADMIN' && product.vendorId.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to delete this product' });
    }

    await product.deleteOne();
    return res.json({ message: 'Product deleted' });
  } catch (err) {
    return next(err);
  }
};

const approveProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { error, value } = approveSchema.validate(req.body);
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    if (value.approved) {
      product.isApproved = true;
      product.approvedBy = (req as AuthRequest).user?.userId as any;
      product.approvedAt = new Date();
      if (product.stock === 0 && product.status !== 'ARCHIVED') {
        product.status = 'OUT_OF_STOCK';
      }
    } else {
      product.isApproved = false;
      product.approvedBy = undefined;
      product.approvedAt = undefined;
    }

    await product.save();
    return res.json({ message: value.approved ? 'Product approved' : 'Product rejected', product });
  } catch (err) {
    return next(err);
  }
};

const listAdminProducts = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const products = await Product.find().populate('vendorId', 'name email isApprovedVendor').sort({ createdAt: -1 });
    return res.json({ products });
  } catch (err) {
    return next(err);
  }
};

const syncOrderPaymentAndInventory = async (order: IOrder, lookup: KhaltiLookupResponse, userId: string | undefined) => {
  const paymentStatus = lookup.status || 'Pending';

  const setFailure = (status: OrderPaymentStatus, orderStatus: OrderStatus, reason?: string) => {
    order.payment.status = status;
    order.payment.rawStatus = paymentStatus;
    order.payment.failureReason = reason;
    order.status = orderStatus;
  };

  if (paymentStatus === 'Completed') {
    const wasAlreadyCompleted = order.payment.status === 'COMPLETED';
    order.payment.status = 'COMPLETED';
    order.payment.rawStatus = paymentStatus;
    order.payment.transactionId = lookup.transaction_id;
    order.payment.paidAt = new Date();
    order.payment.gatewayResponse = lookup;
    order.status = order.status === 'DELIVERED' ? 'DELIVERED' : 'PAID';

    if (!wasAlreadyCompleted) {
      const productIds = order.items.map((item) => item.productId);
      const products = await Product.find({ _id: { $in: productIds } });
      const productMap = new Map(products.map((product) => [product._id.toString(), product]));

      for (const item of order.items) {
        const product = productMap.get(item.productId.toString());
        if (!product) continue;
        product.stock = Math.max(0, product.stock - item.quantity);
        if (product.status !== 'ARCHIVED') {
          product.status = product.stock > 0 ? 'ACTIVE' : 'OUT_OF_STOCK';
        }
        await product.save();
      }

      order.statusHistory.push(serializeStatusHistoryEntry('PAID', userId, 'Payment confirmed via Khalti sandbox.'));
    }
  } else if (paymentStatus === 'Pending' || paymentStatus === 'Initiated') {
    order.payment.status = 'INITIATED';
    order.payment.rawStatus = paymentStatus;
    order.payment.gatewayResponse = lookup;
    if (order.status !== 'PENDING_PAYMENT') {
      order.status = 'PENDING_PAYMENT';
    }
  } else if (paymentStatus === 'Refunded') {
    setFailure('REFUNDED', 'CANCELLED', 'Payment was refunded');
  } else if (paymentStatus === 'Expired') {
    setFailure('EXPIRED', 'PAYMENT_FAILED', 'Payment session expired');
  } else if (paymentStatus === 'User canceled') {
    setFailure('CANCELLED', 'CANCELLED', 'Payment was cancelled by the user');
  } else {
    setFailure('FAILED', 'PAYMENT_FAILED', `Payment status: ${paymentStatus}`);
  }

  await order.save();
  emitOrderUpdate(order);
};

const checkout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = checkoutSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const productIds = value.items.map((item: { productId: string }) => item.productId);
    const products = await Product.find({ _id: { $in: productIds } }).populate('vendorId', 'name isApprovedVendor');

    if (products.length !== productIds.length) {
      return res.status(400).json({ message: 'Some products no longer exist' });
    }

    const productMap = new Map(products.map((product) => [product._id.toString(), product]));
    const vendorIds = new Set<string>();
    const items = value.items.map((item: { productId: string; quantity: number }) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new Error('Product lookup failed');
      }
      const vendor = product.vendorId as unknown as { isApprovedVendor?: boolean };
      if (!product.isApproved || product.status === 'ARCHIVED') {
        throw new Error(`${product.name} is not available for purchase`);
      }
      if (!vendor?.isApprovedVendor) {
        throw new Error(`${product.name} vendor is not approved`);
      }
      if (product.stock < item.quantity) {
        throw new Error(`Only ${product.stock} item(s) available for ${product.name}`);
      }
      vendorIds.add(product.vendorId.toString());

      return {
        productId: product._id,
        vendorId: product.vendorId,
        name: product.name,
        image: product.images[0],
        unitPrice: product.price,
        quantity: item.quantity,
        lineTotal: normalizeNumber(product.price * item.quantity)
      };
    });

    if (vendorIds.size !== 1) {
      return res.status(400).json({ message: 'Checkout currently supports one vendor at a time.' });
    }

    const subtotal = normalizeNumber(items.reduce((sum: number, item: { lineTotal: number }) => sum + item.lineTotal, 0));
    const shippingFee = subtotal >= 5000 ? 0 : 150;
    const totalAmount = normalizeNumber(subtotal + shippingFee);
    const vendorId = Array.from(vendorIds)[0];
    const code = `ORD-${Date.now().toString(36).toUpperCase()}`;

    const order = await Order.create({
      code,
      userId: user.userId,
      vendorId,
      items,
      subtotal,
      shippingFee,
      totalAmount,
      currency: 'NPR',
      status: 'PENDING_PAYMENT',
      statusHistory: [serializeStatusHistoryEntry('PENDING_PAYMENT', user.userId, 'Order created and waiting for payment.')],
      shippingAddress: {
        ...value.shippingAddress,
        addressLine2: value.shippingAddress.addressLine2 || undefined,
        region: value.shippingAddress.region || undefined,
        postalCode: value.shippingAddress.postalCode || undefined,
        notes: value.shippingAddress.notes || undefined
      },
      payment: {
        method: 'KHALTI_SANDBOX',
        provider: 'KHALTI',
        status: 'PENDING'
      },
      tracking: {}
    });

    try {
      const khalti = await initiateKhaltiPayment(order);
      order.payment = {
        ...order.payment,
        method: 'KHALTI_SANDBOX',
        provider: 'KHALTI',
        status: 'INITIATED',
        pidx: khalti.pidx,
        paymentUrl: khalti.payment_url,
        initiatedAt: new Date()
      };
      await order.save();
    } catch (paymentError) {
      order.status = 'PAYMENT_FAILED';
      order.payment = {
        ...order.payment,
        method: 'KHALTI_SANDBOX',
        provider: 'KHALTI',
        status: 'FAILED',
        failureReason: paymentError instanceof Error ? paymentError.message : 'Payment initiation failed'
      };
      order.statusHistory.push(
        serializeStatusHistoryEntry(
          'PAYMENT_FAILED',
          user.userId,
          paymentError instanceof Error ? paymentError.message : 'Payment initiation failed'
        )
      );
      await order.save();
      return res.status(500).json({
        message: paymentError instanceof Error ? paymentError.message : 'Unable to start Khalti sandbox payment'
      });
    }

    return res.status(201).json({
      message: 'Checkout created. Continue to Khalti sandbox.',
      order
    });
  } catch (err) {
    return next(err);
  }
};

const verifyKhaltiPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (user.role !== 'ADMIN' && order.userId.toString() !== user.userId && order.vendorId.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to access this order' });
    }

    const pidx = typeof req.body?.pidx === 'string' ? req.body.pidx : order.payment.pidx;
    if (!pidx) return res.status(400).json({ message: 'Missing Khalti payment identifier' });

    const lookup = await lookupKhaltiPayment(pidx);
    await syncOrderPaymentAndInventory(order, lookup, user.userId);

    return res.json({ message: 'Payment status refreshed', order, payment: lookup });
  } catch (err) {
    return next(err);
  }
};

const listMyOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const orders = await Order.find({ userId: user.userId }).populate('vendorId', 'name avatar').sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
};

const listVendorOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const orders = await Order.find({ vendorId: user.userId }).populate('userId', 'name email phone').sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
};

const getOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const order = await Order.findById(req.params.id)
      .populate('userId', 'name email phone')
      .populate('vendorId', 'name email phone avatar');

    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (user.role !== 'ADMIN' && order.userId.toString() !== user.userId && order.vendorId.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to access this order' });
    }

    return res.json({ order });
  } catch (err) {
    return next(err);
  }
};

const updateOrderTracking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = orderTrackingSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (user.role !== 'ADMIN' && order.vendorId.toString() !== user.userId) {
      return res.status(403).json({ message: 'Not allowed to update this order' });
    }

    if (value.status) {
      order.status = value.status;
      order.statusHistory.push(serializeStatusHistoryEntry(value.status, user.userId, value.note || 'Order updated'));
    } else if (value.note) {
      order.statusHistory.push(serializeStatusHistoryEntry(order.status, user.userId, value.note));
    }

    order.tracking = {
      trackingCode: value.trackingCode || undefined,
      courierName: value.courierName || undefined,
      estimatedDelivery: value.estimatedDelivery || undefined,
      note: value.note || undefined,
      updatedAt: new Date()
    };

    await order.save();
    emitOrderUpdate(order);

    return res.json({ message: 'Order tracking updated', order });
  } catch (err) {
    return next(err);
  }
};

const listProductReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await ProductReview.find({ productId: req.params.id }).populate('reviewerId', 'name avatar').sort({ createdAt: -1 });
    return res.json({ reviews });
  } catch (err) {
    return next(err);
  }
};

const getReviewEligibility = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    if (!Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const orders = await Order.find({
      userId: user.userId,
      status: 'DELIVERED',
      'payment.status': 'COMPLETED',
      'items.productId': new Types.ObjectId(req.params.id)
    }).sort({ updatedAt: -1 });

    const reviewedOrderIds = await ProductReview.find({
      reviewerId: user.userId,
      productId: new Types.ObjectId(req.params.id),
      orderId: { $in: orders.map((order) => order._id) }
    }).distinct('orderId');

    const eligibleOrder = orders.find(
      (order) => !reviewedOrderIds.some((reviewedOrderId) => reviewedOrderId.toString() === order._id.toString())
    );

    return res.json({ canReview: Boolean(eligibleOrder), orderId: eligibleOrder?._id || null });
  } catch (err) {
    return next(err);
  }
};

const createProductReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as AuthRequest).user;
    if (!user?.userId) return res.status(401).json({ message: 'Unauthorized' });

    const { error, value } = productReviewSchema.validate(req.body, { abortEarly: false });
    if (error) return res.status(400).json({ message: 'Validation failed', details: error.details });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const orders = await Order.find({
      userId: user.userId,
      status: 'DELIVERED',
      'payment.status': 'COMPLETED',
      'items.productId': product._id
    }).sort({ updatedAt: -1 });

    const existingReviews = await ProductReview.find({
      reviewerId: user.userId,
      productId: product._id,
      orderId: { $in: orders.map((order) => order._id) }
    }).select('orderId');

    const eligibleOrder = orders.find(
      (order) => !existingReviews.some((review) => review.orderId.toString() === order._id.toString())
    );

    if (!eligibleOrder) {
      return res.status(403).json({ message: 'You can review this product only after delivery.' });
    }

    const review = await ProductReview.create({
      productId: product._id,
      orderId: eligibleOrder._id,
      reviewerId: user.userId,
      vendorId: product.vendorId,
      rating: value.rating,
      comment: value.comment
    });

    const populated = await review.populate('reviewerId', 'name avatar');
    return res.status(201).json({ message: 'Review submitted', review: populated });
  } catch (err) {
    return next(err);
  }
};

export default {
  listPublicProducts,
  getProduct,
  listVendorProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  approveProduct,
  listAdminProducts,
  checkout,
  verifyKhaltiPayment,
  listMyOrders,
  listVendorOrders,
  getOrder,
  updateOrderTracking,
  listProductReviews,
  getReviewEligibility,
  createProductReview
};
