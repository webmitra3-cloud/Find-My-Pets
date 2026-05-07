import { Document, Schema, model } from 'mongoose';

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'PAYMENT_FAILED'
  | 'CANCELLED';

export type OrderPaymentStatus =
  | 'PENDING'
  | 'INITIATED'
  | 'COMPLETED'
  | 'FAILED'
  | 'EXPIRED'
  | 'REFUNDED'
  | 'CANCELLED';

export interface IOrderItem {
  productId: Schema.Types.ObjectId;
  vendorId: Schema.Types.ObjectId;
  name: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  changedBy?: Schema.Types.ObjectId;
  createdAt: Date;
}

export interface IOrderShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region?: string;
  postalCode?: string;
  notes?: string;
}

export interface IOrderPayment {
  method: 'KHALTI_SANDBOX';
  provider: 'KHALTI';
  status: OrderPaymentStatus;
  pidx?: string;
  paymentUrl?: string;
  transactionId?: string;
  rawStatus?: string;
  initiatedAt?: Date;
  paidAt?: Date;
  failureReason?: string;
  gatewayResponse?: Record<string, unknown>;
}

export interface IOrderTracking {
  trackingCode?: string;
  courierName?: string;
  estimatedDelivery?: Date;
  note?: string;
  updatedAt?: Date;
}

export interface IOrder extends Document {
  code: string;
  userId: Schema.Types.ObjectId;
  vendorId: Schema.Types.ObjectId;
  items: IOrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  currency: 'NPR';
  status: OrderStatus;
  statusHistory: IOrderStatusHistory[];
  shippingAddress: IOrderShippingAddress;
  payment: IOrderPayment;
  tracking: IOrderTracking;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    image: { type: String },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const orderStatusHistorySchema = new Schema<IOrderStatusHistory>(
  {
    status: {
      type: String,
      enum: [
        'PENDING_PAYMENT',
        'PAID',
        'PROCESSING',
        'PACKED',
        'SHIPPED',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'PAYMENT_FAILED',
        'CANCELLED'
      ],
      required: true
    },
    note: { type: String },
    changedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: () => new Date() }
  },
  { _id: false }
);

const orderShippingAddressSchema = new Schema<IOrderShippingAddress>(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    region: { type: String },
    postalCode: { type: String },
    notes: { type: String }
  },
  { _id: false }
);

const orderPaymentSchema = new Schema<IOrderPayment>(
  {
    method: { type: String, enum: ['KHALTI_SANDBOX'], default: 'KHALTI_SANDBOX' },
    provider: { type: String, enum: ['KHALTI'], default: 'KHALTI' },
    status: {
      type: String,
      enum: ['PENDING', 'INITIATED', 'COMPLETED', 'FAILED', 'EXPIRED', 'REFUNDED', 'CANCELLED'],
      default: 'PENDING'
    },
    pidx: { type: String },
    paymentUrl: { type: String },
    transactionId: { type: String },
    rawStatus: { type: String },
    initiatedAt: { type: Date },
    paidAt: { type: Date },
    failureReason: { type: String },
    gatewayResponse: { type: Schema.Types.Mixed }
  },
  { _id: false }
);

const orderTrackingSchema = new Schema<IOrderTracking>(
  {
    trackingCode: { type: String },
    courierName: { type: String },
    estimatedDelivery: { type: Date },
    note: { type: String },
    updatedAt: { type: Date }
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    code: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true, default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ['NPR'], default: 'NPR' },
    status: {
      type: String,
      enum: [
        'PENDING_PAYMENT',
        'PAID',
        'PROCESSING',
        'PACKED',
        'SHIPPED',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'PAYMENT_FAILED',
        'CANCELLED'
      ],
      default: 'PENDING_PAYMENT',
      index: true
    },
    statusHistory: { type: [orderStatusHistorySchema], default: [] },
    shippingAddress: { type: orderShippingAddressSchema, required: true },
    payment: { type: orderPaymentSchema, required: true },
    tracking: { type: orderTrackingSchema, default: {} }
  },
  { timestamps: true }
);

const Order = model<IOrder>('Order', orderSchema);

export default Order;
