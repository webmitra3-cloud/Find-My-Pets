import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/apiClient';
import ProductCard from '../../components/store/ProductCard';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Card from '../../components/ui/Card';
import { useCartStore } from '../../stores/cartStore';

const StorePage = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const cartCount = useCartStore((state) => state.itemCount());

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    if (sort) params.set('sort', sort);
    const next = params.toString();
    return next ? `?${next}` : '';
  }, [search, category, sort]);

  const productsQuery = useQuery({
    queryKey: ['store-products', queryString],
    queryFn: async () => {
      const res = await apiClient.get(`/store/products${queryString}`);
      return res.data.products;
    }
  });

  return (
    <div className="space-y-8">
      <section className="surface-glass rounded-[36px] p-8 md:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.4em] text-black/50">Store</p>
            <h1 className="mt-4 font-display text-4xl md:text-5xl">Shelter supplies, food, and pet care essentials.</h1>
            <p className="mt-4 max-w-2xl text-lg text-black/60 dark:text-white/70">
              Buy from approved shelter and vendor stores, pay with Khalti sandbox, and follow every order until it is
              delivered.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="rounded-[28px]">
              <p className="text-sm text-black/60 dark:text-white/60">Live Cart</p>
              <p className="mt-3 text-3xl font-semibold">{cartCount}</p>
              <Link to="/store/cart" className="mt-4 inline-flex text-sm font-semibold text-primary">
                Open cart
              </Link>
            </Card>
            <Card className="rounded-[28px]">
              <p className="text-sm text-black/60 dark:text-white/60">Order Tracking</p>
              <p className="mt-3 text-3xl font-semibold">24/7</p>
              <Link to="/store/orders" className="mt-4 inline-flex text-sm font-semibold text-primary">
                My orders
              </Link>
            </Card>
          </div>
        </div>
      </section>

      <div className="grid gap-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5 md:grid-cols-3 lg:grid-cols-5">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" />
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          <option value="FOOD">Food</option>
          <option value="ACCESSORIES">Accessories</option>
          <option value="MEDICINE">Medicine</option>
          <option value="GROOMING">Grooming</option>
          <option value="TOYS">Toys</option>
          <option value="OTHER">Other</option>
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </Select>
      </div>

      {productsQuery.isLoading && <p>Loading store products...</p>}
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {(productsQuery.data ?? []).map((product: any) => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </div>
  );
};

export default StorePage;
