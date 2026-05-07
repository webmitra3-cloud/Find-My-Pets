import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { formatNpr } from '../../lib/currency';
import { getSocket } from '../../lib/socket';
import { useAuth } from '../../contexts/AuthContext';

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [liveOrder, setLiveOrder] = useState<any | null>(null);

  const orderQuery = useQuery({
    queryKey: ['store-order', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/store/orders/${id}`);
      return res.data.order;
    }
  });

  useEffect(() => {
    if (orderQuery.data) {
      setLiveOrder(orderQuery.data);
    }
  }, [orderQuery.data]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    socket.emit('order:join', id);
    socket.on('order:update', (payload: any) => {
      if (payload.order?._id === id) {
        setLiveOrder(payload.order);
      }
    });
    return () => {
      socket.off('order:update');
    };
  }, [id]);

  const verifyMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/store/orders/${id}/payments/khalti/verify`, {});
      return res.data.order;
    },
    onSuccess: (order) => {
      setLiveOrder(order);
      toast.success('Payment status updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to refresh payment')
  });

  const messageMutation = useMutation({
    mutationFn: async () => {
      const vendorId = typeof liveOrder?.vendorId === 'string' ? liveOrder.vendorId : liveOrder?.vendorId?._id;
      const res = await apiClient.post('/chat/conversations', {
        participantId: vendorId,
        orderId: id
      });
      return res.data.conversation;
    },
    onSuccess: (conversation) => navigate(`/messages?conversation=${conversation._id}`),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to start chat')
  });

  if (orderQuery.isLoading) return <p>Loading order...</p>;

  const order = liveOrder;
  if (!order) return <p>Order not found</p>;

  const canMessageVendor = Boolean(user?.role === 'USER' && order.vendorId);
  const needsPaymentRefresh = order.payment?.status !== 'COMPLETED';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-black/40 dark:text-white/50">{order.code}</p>
          <h1 className="mt-2 text-3xl font-semibold">Order Tracking</h1>
          <p className="mt-2 text-sm text-black/60 dark:text-white/60">
            Vendor: {order.vendorId?.name || 'Vendor'} | Payment: {order.payment?.status}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Badge tone={order.status === 'DELIVERED' ? 'success' : 'warning'}>{order.status}</Badge>
          {needsPaymentRefresh && (
            <Button variant="outline" onClick={() => verifyMutation.mutate()} disabled={verifyMutation.isPending}>
              Refresh Payment
            </Button>
          )}
          {canMessageVendor && (
            <Button variant="outline" onClick={() => messageMutation.mutate()}>
              Message Vendor
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-xl font-semibold">Items</h2>
            <div className="mt-4 space-y-4">
              {order.items.map((item: any) => (
                <div
                  key={item.productId}
                  className="flex flex-col gap-4 rounded-2xl border border-black/5 p-4 dark:border-white/10 md:flex-row md:items-center"
                >
                  {item.image && <img src={item.image} alt={item.name} className="h-24 w-full rounded-2xl object-cover md:w-28" />}
                  <div className="flex-1">
                    <Link to={`/store/products/${item.productId}`} className="text-lg font-semibold">
                      {item.name}
                    </Link>
                    <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                      {item.quantity} x {formatNpr(item.unitPrice)}
                    </p>
                    {order.status === 'DELIVERED' && user?.role === 'USER' && (
                      <Link to={`/store/products/${item.productId}`} className="mt-2 inline-flex text-sm font-semibold text-primary">
                        Review product
                      </Link>
                    )}
                  </div>
                  <div className="text-lg font-semibold text-primary">{formatNpr(item.lineTotal)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-xl font-semibold">Status Timeline</h2>
            <div className="mt-4 space-y-4">
              {(order.statusHistory ?? []).slice().reverse().map((entry: any, index: number) => (
                <div key={`${entry.status}-${index}`} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{entry.status}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-black/40 dark:text-white/50">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {entry.note && <p className="mt-2 text-sm text-black/60 dark:text-white/60">{entry.note}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-xl font-semibold">Delivery Details</h2>
            <div className="mt-4 space-y-2 text-sm text-black/70 dark:text-white/70">
              <p>Courier: {order.tracking?.courierName || 'Pending vendor update'}</p>
              <p>Tracking code: {order.tracking?.trackingCode || 'Pending vendor update'}</p>
              <p>
                Estimated delivery:{' '}
                {order.tracking?.estimatedDelivery
                  ? new Date(order.tracking.estimatedDelivery).toLocaleString()
                  : 'Pending vendor update'}
              </p>
              <p>Latest note: {order.tracking?.note || 'Pending vendor update'}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-xl font-semibold">Billing</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-black/60 dark:text-white/60">Subtotal</span>
                <span>{formatNpr(order.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-black/60 dark:text-white/60">Shipping</span>
                <span>{formatNpr(order.shippingFee)}</span>
              </div>
              <div className="flex items-center justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{formatNpr(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h2 className="text-xl font-semibold">Shipping Address</h2>
            <div className="mt-4 space-y-1 text-sm text-black/70 dark:text-white/70">
              <p>{order.shippingAddress?.fullName}</p>
              <p>{order.shippingAddress?.email}</p>
              <p>{order.shippingAddress?.phone}</p>
              <p>{order.shippingAddress?.addressLine1}</p>
              {order.shippingAddress?.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
              <p>
                {order.shippingAddress?.city}
                {order.shippingAddress?.region ? `, ${order.shippingAddress.region}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
