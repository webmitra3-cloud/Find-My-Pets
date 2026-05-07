import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import { useAuth } from '../../contexts/AuthContext';
import { useCartStore } from '../../stores/cartStore';
import { formatNpr } from '../../lib/currency';

const CheckoutPage = () => {
  const { user } = useAuth();
  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.subtotal());
  const shippingFee = subtotal >= 5000 ? 0 : 150;
  const total = subtotal + shippingFee;
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    region: '',
    postalCode: '',
    notes: ''
  });

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: user.name || prev.fullName,
      email: user.email || prev.email,
      phone: user.phone || prev.phone,
      addressLine1: user.address || prev.addressLine1
    }));
  }, [user]);

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/store/orders/checkout', {
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        shippingAddress: form
      });
      return res.data.order;
    },
    onSuccess: (order) => {
      const paymentUrl = order?.payment?.paymentUrl;
      if (!paymentUrl) {
        toast.error('Khalti sandbox URL was not returned');
        return;
      }
      window.location.assign(paymentUrl);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Checkout failed')
  });

  if (!items.length) {
    return <p>Your cart is empty. Add products before checking out.</p>;
  }

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <div>
          <h1 className="text-3xl font-semibold">Checkout</h1>
          <p className="mt-2 text-sm text-black/60 dark:text-white/60">
            This checkout uses Khalti sandbox initiation and verification.
          </p>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Input value={form.fullName} onChange={(e) => updateField('fullName', e.target.value)} placeholder="Full name" />
          <Input value={form.email} onChange={(e) => updateField('email', e.target.value)} placeholder="Email" />
          <Input value={form.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="Phone" />
          <Input value={form.city} onChange={(e) => updateField('city', e.target.value)} placeholder="City" />
          <Input
            value={form.region}
            onChange={(e) => updateField('region', e.target.value)}
            placeholder="Province / Region"
          />
          <Input
            value={form.postalCode}
            onChange={(e) => updateField('postalCode', e.target.value)}
            placeholder="Postal code"
          />
          <div className="md:col-span-2">
            <Input
              value={form.addressLine1}
              onChange={(e) => updateField('addressLine1', e.target.value)}
              placeholder="Address line 1"
            />
          </div>
          <div className="md:col-span-2">
            <Input
              value={form.addressLine2}
              onChange={(e) => updateField('addressLine2', e.target.value)}
              placeholder="Address line 2"
            />
          </div>
          <div className="md:col-span-2">
            <Textarea
              rows={4}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Delivery notes"
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <h2 className="text-xl font-semibold">Payment Summary</h2>
        <div className="mt-5 space-y-3 text-sm">
          {items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between gap-3">
              <span className="text-black/60 dark:text-white/60">
                {item.name} x {item.quantity}
              </span>
              <span>{formatNpr(item.price * item.quantity)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/10">
            <span className="text-black/60 dark:text-white/60">Subtotal</span>
            <span>{formatNpr(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-black/60 dark:text-white/60">Shipping</span>
            <span>{shippingFee === 0 ? 'Free' : formatNpr(shippingFee)}</span>
          </div>
          <div className="flex items-center justify-between text-lg font-semibold">
            <span>Total</span>
            <span>{formatNpr(total)}</span>
          </div>
        </div>

        <Button className="mt-6 w-full" onClick={() => checkoutMutation.mutate()} disabled={checkoutMutation.isPending}>
          {checkoutMutation.isPending ? 'Redirecting to Khalti...' : 'Pay with Khalti Sandbox'}
        </Button>
      </div>
    </div>
  );
};

export default CheckoutPage;
