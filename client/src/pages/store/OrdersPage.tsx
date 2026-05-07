import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';
import Badge from '../../components/ui/Badge';
import { formatNpr } from '../../lib/currency';

const OrdersPage = () => {
  const ordersQuery = useQuery({
    queryKey: ['store-orders'],
    queryFn: async () => {
      const res = await apiClient.get('/store/orders/mine');
      return res.data.orders;
    }
  });

  if (ordersQuery.isLoading) return <p>Loading orders...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">My Orders</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          Track payment, fulfillment, and delivery updates from approved shelter stores.
        </p>
      </div>

      <div className="space-y-4">
        {(ordersQuery.data ?? []).map((order: any) => (
          <Link
            key={order._id}
            to={`/store/orders/${order._id}`}
            className="block rounded-3xl border border-black/5 bg-white/80 p-6 transition hover:-translate-y-1 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-black/40 dark:text-white/50">{order.code}</p>
                <h2 className="mt-2 text-xl font-semibold">{order.vendorId?.name || 'Vendor Order'}</h2>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <Badge tone={order.status === 'DELIVERED' ? 'success' : 'warning'}>{order.status}</Badge>
                <span className="text-lg font-semibold text-primary">{formatNpr(order.totalAmount)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default OrdersPage;
