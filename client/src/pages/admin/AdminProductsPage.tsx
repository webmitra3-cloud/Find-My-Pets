import { useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { formatNpr } from '../../lib/currency';

const AdminProductsPage = () => {
  const productsQuery = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const res = await apiClient.get('/store/products/admin');
      return res.data.products;
    }
  });

  const approveMutation = useMutation({
    mutationFn: async ({ productId, approved }: { productId: string; approved: boolean }) =>
      apiClient.patch(`/store/products/${productId}/approve`, { approved }),
    onSuccess: () => {
      toast.success('Product updated');
      productsQuery.refetch();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (productId: string) => apiClient.delete(`/store/products/${productId}`),
    onSuccess: () => {
      toast.success('Product deleted');
      productsQuery.refetch();
    }
  });

  const stats = useMemo(() => {
    const products = productsQuery.data ?? [];
    return {
      total: products.length,
      pending: products.filter((product: any) => !product.isApproved).length,
      approved: products.filter((product: any) => product.isApproved).length
    };
  }, [productsQuery.data]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Store Products</h1>
          <p className="mt-2 text-sm text-black/60 dark:text-white/60">
            Review every vendor product before it appears in the public store.
          </p>
        </div>
        <div className="flex gap-3 text-sm">
          <Badge tone="warning">{stats.pending} pending</Badge>
          <Badge tone="success">{stats.approved} approved</Badge>
        </div>
      </div>

      <div className="space-y-4">
        {(productsQuery.data ?? []).map((product: any) => (
          <div key={product._id} className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-lg font-semibold">{product.name}</p>
                <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                  {product.vendorId?.name || 'Vendor'} | {product.category} | {formatNpr(product.price)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone={product.isApproved ? 'success' : 'warning'}>
                    {product.isApproved ? 'Approved' : 'Pending'}
                  </Badge>
                  <Badge tone={product.status === 'ACTIVE' ? 'success' : 'warning'}>{product.status}</Badge>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                {!product.isApproved && (
                  <Button onClick={() => approveMutation.mutate({ productId: product._id, approved: true })}>
                    Approve
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => approveMutation.mutate({ productId: product._id, approved: false })}
                >
                  Set Pending
                </Button>
                <Button variant="outline" onClick={() => deleteMutation.mutate(product._id)}>
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminProductsPage;
