import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Badge from '../../components/ui/Badge';
import { formatNpr } from '../../lib/currency';

const emptyForm = {
  name: '',
  description: '',
  category: 'FOOD',
  price: '',
  compareAtPrice: '',
  stock: '1',
  sku: '',
  tags: '',
  status: 'ACTIVE'
};

const VendorStorePage = () => {
  const navigate = useNavigate();
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [orderUpdates, setOrderUpdates] = useState<Record<string, any>>({});

  const productsQuery = useQuery({
    queryKey: ['vendor-store-products'],
    queryFn: async () => {
      const res = await apiClient.get('/store/products/mine');
      return res.data.products;
    }
  });

  const ordersQuery = useQuery({
    queryKey: ['vendor-store-orders'],
    queryFn: async () => {
      const res = await apiClient.get('/store/orders/vendor');
      return res.data.orders;
    }
  });

  const uploadImages = async () => {
    if (!images.length) return existingImages;
    const formData = new FormData();
    images.forEach((file) => formData.append('images', file));
    const res = await apiClient.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return [...existingImages, ...res.data.urls];
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setForm(emptyForm);
    setImages([]);
    setExistingImages([]);
  };

  const saveProductMutation = useMutation({
    mutationFn: async () => {
      const uploadedImages = await uploadImages();
      const payload = {
        ...form,
        price: Number(form.price),
        compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
        stock: Number(form.stock),
        images: uploadedImages,
        tags: form.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      };

      if (editingProductId) {
        return apiClient.patch(`/store/products/${editingProductId}`, payload);
      }
      return apiClient.post('/store/products', payload);
    },
    onSuccess: () => {
      toast.success(editingProductId ? 'Product updated' : 'Product created');
      resetProductForm();
      productsQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to save product')
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (productId: string) => apiClient.delete(`/store/products/${productId}`),
    onSuccess: () => {
      toast.success('Product deleted');
      productsQuery.refetch();
      if (editingProductId) {
        resetProductForm();
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, payload }: { orderId: string; payload: Record<string, unknown> }) =>
      apiClient.patch(`/store/orders/${orderId}/tracking`, payload),
    onSuccess: () => {
      toast.success('Order tracking updated');
      ordersQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed')
  });

  const messageBuyerMutation = useMutation({
    mutationFn: async ({ participantId, orderId }: { participantId: string; orderId: string }) => {
      const res = await apiClient.post('/chat/conversations', { participantId, orderId });
      return res.data.conversation;
    },
    onSuccess: (conversation) => navigate(`/messages?conversation=${conversation._id}`),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to start chat')
  });

  const counts = useMemo(() => {
    const products = productsQuery.data ?? [];
    const orders = ordersQuery.data ?? [];
    return {
      totalProducts: products.length,
      approvedProducts: products.filter((product: any) => product.isApproved).length,
      activeOrders: orders.filter((order: any) => !['DELIVERED', 'CANCELLED'].includes(order.status)).length,
      deliveredOrders: orders.filter((order: any) => order.status === 'DELIVERED').length
    };
  }, [productsQuery.data, ordersQuery.data]);

  const startEditing = (product: any) => {
    setEditingProductId(product._id);
    setForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(product.price),
      compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
      stock: String(product.stock),
      sku: product.sku || '',
      tags: (product.tags || []).join(', '),
      status: product.status
    });
    setExistingImages(product.images || []);
    setImages([]);
  };

  const updateFormField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const getOrderDraft = (order?: any) =>
    (order &&
      (orderUpdates[order._id] || {
        status: order.status,
        trackingCode: order.tracking?.trackingCode || '',
        courierName: order.tracking?.courierName || '',
        estimatedDelivery: order.tracking?.estimatedDelivery ? order.tracking.estimatedDelivery.split('T')[0] : '',
        note: order.tracking?.note || ''
      })) || {
      status: 'PAID',
      trackingCode: '',
      courierName: '',
      estimatedDelivery: '',
      note: ''
    };

  const updateOrderField = (orderId: string, field: string, value: string) => {
    setOrderUpdates((prev) => ({
      ...prev,
      [orderId]: {
        ...getOrderDraft((ordersQuery.data ?? []).find((order: any) => order._id === orderId)),
        ...(prev[orderId] || {}),
        [field]: value
      }
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Vendor Store</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          Add products for the shelter store, manage approvals, and update customer order tracking.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Total Products</p>
          <p className="mt-2 text-2xl font-semibold">{counts.totalProducts}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Approved Products</p>
          <p className="mt-2 text-2xl font-semibold">{counts.approvedProducts}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Active Orders</p>
          <p className="mt-2 text-2xl font-semibold">{counts.activeOrders}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Delivered Orders</p>
          <p className="mt-2 text-2xl font-semibold">{counts.deliveredOrders}</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{editingProductId ? 'Edit Product' : 'Add Product'}</h2>
            {editingProductId && (
              <Button variant="ghost" onClick={resetProductForm}>
                Cancel edit
              </Button>
            )}
          </div>
          <Input value={form.name} onChange={(e) => updateFormField('name', e.target.value)} placeholder="Product name" />
          <Textarea
            rows={4}
            value={form.description}
            onChange={(e) => updateFormField('description', e.target.value)}
            placeholder="Describe the product"
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Select value={form.category} onChange={(e) => updateFormField('category', e.target.value)}>
              <option value="FOOD">Food</option>
              <option value="ACCESSORIES">Accessories</option>
              <option value="MEDICINE">Medicine</option>
              <option value="GROOMING">Grooming</option>
              <option value="TOYS">Toys</option>
              <option value="OTHER">Other</option>
            </Select>
            <Select value={form.status} onChange={(e) => updateFormField('status', e.target.value)}>
              <option value="ACTIVE">Active</option>
              <option value="OUT_OF_STOCK">Out of stock</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Input value={form.price} onChange={(e) => updateFormField('price', e.target.value)} placeholder="Price" />
            <Input
              value={form.compareAtPrice}
              onChange={(e) => updateFormField('compareAtPrice', e.target.value)}
              placeholder="Compare at price"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Input value={form.stock} onChange={(e) => updateFormField('stock', e.target.value)} placeholder="Stock" />
            <Input value={form.sku} onChange={(e) => updateFormField('sku', e.target.value)} placeholder="SKU" />
          </div>
          <Input value={form.tags} onChange={(e) => updateFormField('tags', e.target.value)} placeholder="Tags, comma separated" />
          <div>
            <label className="text-sm font-semibold">Upload images</label>
            <input type="file" multiple className="mt-2 w-full text-sm" onChange={(e) => setImages(Array.from(e.target.files ?? []))} />
            {existingImages.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {existingImages.map((image) => (
                  <span key={image} className="rounded-full border border-black/10 px-3 py-1 text-xs dark:border-white/10">
                    Existing image
                  </span>
                ))}
              </div>
            )}
          </div>
          <Button onClick={() => saveProductMutation.mutate()} disabled={saveProductMutation.isPending}>
            {saveProductMutation.isPending ? 'Saving...' : editingProductId ? 'Update Product' : 'Create Product'}
          </Button>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">My Products</h2>
            <Badge tone="warning">Admin approval required</Badge>
          </div>
          <div className="space-y-4">
            {(productsQuery.data ?? []).map((product: any) => (
              <div key={product._id} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-lg font-semibold">{product.name}</p>
                    <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                      {formatNpr(product.price)} | {product.stock} in stock
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge tone={product.isApproved ? 'success' : 'warning'}>
                        {product.isApproved ? 'Approved' : 'Pending'}
                      </Badge>
                      <Badge tone={product.status === 'ACTIVE' ? 'success' : 'warning'}>{product.status}</Badge>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button variant="outline" onClick={() => startEditing(product)}>
                      Edit
                    </Button>
                    <Button variant="outline" onClick={() => deleteProductMutation.mutate(product._id)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-xl font-semibold">Order Tracking</h2>
        <div className="space-y-4">
          {(ordersQuery.data ?? []).map((order: any) => {
            const draft = getOrderDraft(order);
            return (
              <div key={order._id} className="rounded-2xl border border-black/5 p-5 dark:border-white/10">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-black/40 dark:text-white/50">{order.code}</p>
                    <h3 className="mt-2 text-lg font-semibold">{order.userId?.name || 'Customer'}</h3>
                    <p className="mt-1 text-sm text-black/60 dark:text-white/60">
                      {order.items.length} items | {formatNpr(order.totalAmount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={() =>
                        messageBuyerMutation.mutate({
                          participantId: order.userId?._id,
                          orderId: order._id
                        })
                      }
                    >
                      Message Buyer
                    </Button>
                    <Button variant="ghost" onClick={() => navigate(`/store/orders/${order._id}`)}>
                      View Order
                    </Button>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                  <Select value={draft.status} onChange={(e) => updateOrderField(order._id, 'status', e.target.value)}>
                    <option value="PAID">Paid</option>
                    <option value="PROCESSING">Processing</option>
                    <option value="PACKED">Packed</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="OUT_FOR_DELIVERY">Out for delivery</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </Select>
                  <Input
                    value={draft.courierName}
                    onChange={(e) => updateOrderField(order._id, 'courierName', e.target.value)}
                    placeholder="Courier"
                  />
                  <Input
                    value={draft.trackingCode}
                    onChange={(e) => updateOrderField(order._id, 'trackingCode', e.target.value)}
                    placeholder="Tracking code"
                  />
                  <Input
                    type="date"
                    value={draft.estimatedDelivery}
                    onChange={(e) => updateOrderField(order._id, 'estimatedDelivery', e.target.value)}
                  />
                  <Input
                    value={draft.note}
                    onChange={(e) => updateOrderField(order._id, 'note', e.target.value)}
                    placeholder="Tracking note"
                  />
                </div>

                <Button
                  className="mt-4"
                  onClick={() =>
                    updateOrderMutation.mutate({
                      orderId: order._id,
                      payload: {
                        ...draft,
                        estimatedDelivery: draft.estimatedDelivery || undefined
                      }
                    })
                  }
                >
                  Save Tracking Update
                </Button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export default VendorStorePage;
