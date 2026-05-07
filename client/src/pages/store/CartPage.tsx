import { Link, useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useCartStore } from '../../stores/cartStore';
import { formatNpr } from '../../lib/currency';

const CartPage = () => {
  const navigate = useNavigate();
  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.subtotal());
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const shippingFee = subtotal >= 5000 ? 0 : 150;
  const total = subtotal + shippingFee;

  if (!items.length) {
    return (
      <div className="rounded-3xl border border-dashed border-black/10 bg-white/70 p-8 text-center dark:border-white/10 dark:bg-white/5">
        <h1 className="text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-3 text-sm text-black/60 dark:text-white/60">
          Browse approved shelter products and build a single-vendor order.
        </p>
        <Link to="/store" className="mt-5 inline-flex text-sm font-semibold text-primary">
          Go to store
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold">Cart</h1>
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">
              Checkout supports one vendor at a time so order tracking stays clear.
            </p>
          </div>
          <Button variant="outline" onClick={clearCart}>
            Clear cart
          </Button>
        </div>

        {items.map((item) => (
          <div
            key={item.productId}
            className="flex flex-col gap-4 rounded-3xl border border-black/5 bg-white/80 p-5 dark:border-white/10 dark:bg-white/5 md:flex-row md:items-center"
          >
            <img src={item.image} alt={item.name} className="h-28 w-full rounded-2xl object-cover md:w-32" />
            <div className="flex-1">
              <Link to={`/store/products/${item.productId}`} className="text-lg font-semibold">
                {item.name}
              </Link>
              <p className="mt-2 text-sm text-black/60 dark:text-white/60">{formatNpr(item.price)} each</p>
              <p className="mt-1 text-xs uppercase tracking-[0.25em] text-black/40 dark:text-white/50">
                Max {item.stock}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Input
                type="number"
                min={1}
                max={item.stock}
                value={item.quantity}
                onChange={(e) => updateQuantity(item.productId, Number(e.target.value) || 1)}
                className="w-24"
              />
              <Button variant="outline" onClick={() => removeItem(item.productId)}>
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <h2 className="text-xl font-semibold">Order Summary</h2>
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-black/60 dark:text-white/60">Subtotal</span>
            <span>{formatNpr(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-black/60 dark:text-white/60">Shipping</span>
            <span>{shippingFee === 0 ? 'Free' : formatNpr(shippingFee)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-black/5 pt-3 text-lg font-semibold dark:border-white/10">
            <span>Total</span>
            <span>{formatNpr(total)}</span>
          </div>
        </div>
        <Button className="mt-6 w-full" onClick={() => navigate('/store/checkout')}>
          Continue to Checkout
        </Button>
      </div>
    </div>
  );
};

export default CartPage;
