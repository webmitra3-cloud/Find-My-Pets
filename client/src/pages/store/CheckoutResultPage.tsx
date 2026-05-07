import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import { useCartStore } from '../../stores/cartStore';

const CheckoutResultPage = () => {
  const [searchParams] = useSearchParams();
  const clearCart = useCartStore((state) => state.clearCart);
  const orderId = searchParams.get('orderId');
  const pidx = searchParams.get('pidx');

  const verifyQuery = useQuery({
    queryKey: ['checkout-result', orderId, pidx],
    enabled: Boolean(orderId),
    queryFn: async () => {
      const res = await apiClient.post(`/store/orders/${orderId}/payments/khalti/verify`, pidx ? { pidx } : {});
      return res.data;
    }
  });

  useEffect(() => {
    if (verifyQuery.data?.order?.payment?.status === 'COMPLETED') {
      clearCart();
    }
  }, [verifyQuery.data?.order?.payment?.status, clearCart]);

  if (!orderId) {
    return <p>Missing order reference from Khalti return URL.</p>;
  }

  const order = verifyQuery.data?.order;
  const paymentStatus = order?.payment?.status;
  const success = paymentStatus === 'COMPLETED';

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-black/5 bg-white/80 p-8 text-center dark:border-white/10 dark:bg-white/5">
      {verifyQuery.isLoading && <p>Verifying Khalti sandbox payment...</p>}
      {!verifyQuery.isLoading && (
        <>
          <h1 className="text-3xl font-semibold">{success ? 'Payment confirmed' : 'Payment not completed yet'}</h1>
          <p className="mt-3 text-sm text-black/60 dark:text-white/60">
            {success
              ? 'Your order is now in the vendor workflow. Track status updates from the order page.'
              : order?.payment?.failureReason || order?.payment?.rawStatus || 'You can retry or refresh the payment status.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to={`/store/orders/${orderId}`}>
              <Button>Open Order</Button>
            </Link>
            <Link to="/store/orders">
              <Button variant="outline">My Orders</Button>
            </Link>
            <Link to="/store">
              <Button variant="ghost">Back to Store</Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
};

export default CheckoutResultPage;
