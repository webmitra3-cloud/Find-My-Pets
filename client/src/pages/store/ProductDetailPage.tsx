import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import Badge from '../../components/ui/Badge';
import { useAuth } from '../../contexts/AuthContext';
import { useCartStore } from '../../stores/cartStore';
import { formatNpr } from '../../lib/currency';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const addItem = useCartStore((state) => state.addItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const [quantity, setQuantity] = useState(1);
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  const productQuery = useQuery({
    queryKey: ['store-product', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/store/products/${id}`);
      return res.data;
    }
  });

  const reviewsQuery = useQuery({
    queryKey: ['store-product-reviews', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/store/products/${id}/reviews`);
      return res.data.reviews;
    }
  });

  const reviewEligibilityQuery = useQuery({
    queryKey: ['store-product-review-eligibility', id],
    enabled: Boolean(id && user?.role === 'USER'),
    queryFn: async () => {
      const res = await apiClient.get(`/store/products/${id}/review-eligibility`);
      return res.data;
    }
  });

  const messageMutation = useMutation({
    mutationFn: async () => {
      const vendorId =
        typeof productQuery.data?.product?.vendorId === 'string'
          ? productQuery.data?.product?.vendorId
          : productQuery.data?.product?.vendorId?._id;
      const res = await apiClient.post('/chat/conversations', {
        participantId: vendorId,
        productId: id
      });
      return res.data.conversation;
    },
    onSuccess: (conversation) => {
      navigate(`/messages?conversation=${conversation._id}`);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to start conversation')
  });

  const reviewMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post(`/store/products/${id}/reviews`, {
        rating: Number(rating),
        comment
      });
      return res.data.review;
    },
    onSuccess: () => {
      toast.success('Review submitted');
      setComment('');
      reviewsQuery.refetch();
      reviewEligibilityQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Review failed')
  });

  const handleAddToCart = () => {
    const product = productQuery.data?.product;
    if (!product) return;
    const vendorId = typeof product.vendorId === 'string' ? product.vendorId : product.vendorId?._id;
    const result = addItem(
      {
        productId: product._id,
        vendorId,
        name: product.name,
        image: product.images?.[0],
        price: product.price,
        stock: product.stock
      },
      quantity
    );

    if (!result.ok && result.vendorConflict) {
      const confirmed = window.confirm(
        'Your cart has items from another vendor. Clear the cart and add this product instead?'
      );
      if (!confirmed) return;
      clearCart();
      addItem(
        {
          productId: product._id,
          vendorId,
          name: product.name,
          image: product.images?.[0],
          price: product.price,
          stock: product.stock
        },
        quantity
      );
    }

    toast.success('Added to cart');
  };

  if (productQuery.isLoading) return <p>Loading product...</p>;

  const product = productQuery.data?.product;
  if (!product) return <p>Product not found</p>;

  const reviewSummary = productQuery.data?.reviewSummary || { averageRating: 0, totalReviews: 0 };
  const vendor = typeof product.vendorId === 'string' ? null : product.vendorId;
  const canReview = Boolean(reviewEligibilityQuery.data?.canReview);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {product.images?.map((image: string) => (
              <img key={image} src={image} alt={product.name} className="h-72 w-full rounded-3xl object-cover" />
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-black/50 dark:text-white/50">Store Product</p>
                <h1 className="mt-2 text-3xl font-semibold">{product.name}</h1>
              </div>
              <Badge tone={product.stock > 0 ? 'success' : 'warning'}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </Badge>
            </div>
            <p className="mt-4 text-2xl font-semibold text-primary">{formatNpr(product.price)}</p>
            <p className="mt-4 text-sm text-black/60 dark:text-white/60">{product.description}</p>
            <div className="mt-4 grid gap-3 text-sm text-black/70 dark:text-white/70 md:grid-cols-2">
              <p>Category: {product.category}</p>
              <p>Vendor: {vendor?.name || 'Shelter Store'}</p>
              <p>Address: {vendor?.address || 'Available in chat'}</p>
              <p>
                Rating: {Number(reviewSummary.averageRating || 0).toFixed(1)} / 5 ({reviewSummary.totalReviews || 0})
              </p>
            </div>
            {user?.role === 'USER' && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Input
                  type="number"
                  min={1}
                  max={product.stock}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                  className="w-28"
                />
                <Button onClick={handleAddToCart} disabled={product.stock === 0}>
                  Add to Cart
                </Button>
                <Link to="/store/cart" className="text-sm font-semibold text-primary">
                  Open cart
                </Link>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => messageMutation.mutate()}>
                Message Vendor
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Customer Reviews</h2>
              {user?.role === 'USER' && !canReview && (
                <p className="text-xs uppercase tracking-[0.25em] text-black/40 dark:text-white/50">
                  Review unlocks after delivery
                </p>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {(reviewsQuery.data ?? []).map((review: any) => (
                <div key={review._id} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{review.reviewerId?.name || 'Customer'}</p>
                    <p className="text-xs uppercase tracking-[0.25em] text-black/40 dark:text-white/50">
                      {review.rating} / 5
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-black/70 dark:text-white/70">{review.comment}</p>
                </div>
              ))}
            </div>
            {user?.role === 'USER' && canReview && (
              <div className="mt-5 space-y-3">
                <Input value={rating} onChange={(e) => setRating(e.target.value)} type="number" min={1} max={5} />
                <Textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share product quality, packaging, or delivery experience"
                />
                <Button onClick={() => reviewMutation.mutate()} disabled={reviewMutation.isPending}>
                  {reviewMutation.isPending ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailPage;
