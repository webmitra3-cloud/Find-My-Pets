import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';
import { formatNpr } from '../../lib/currency';

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    description: string;
    category: string;
    price: number;
    stock: number;
    images: string[];
    vendorId?: { name?: string } | string;
  };
}

const ProductCard = ({ product }: ProductCardProps) => {
  const vendorName =
    typeof product.vendorId === 'string' ? 'Shelter Store' : product.vendorId?.name || 'Shelter Store';

  return (
    <Link
      to={`/store/products/${product._id}`}
      className="group overflow-hidden rounded-3xl border border-black/5 bg-white/80 shadow-lg transition hover:-translate-y-1 dark:border-white/10 dark:bg-white/5"
    >
      <div className="relative h-52 overflow-hidden">
        <img
          src={product.images?.[0]}
          alt={product.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-4 text-white">
          <p className="text-xs uppercase tracking-[0.3em] text-white/70">{vendorName}</p>
          <h3 className="mt-1 text-xl font-semibold">{product.name}</h3>
        </div>
      </div>
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <Badge tone="success">{product.category}</Badge>
          <span className="text-lg font-semibold text-primary">{formatNpr(product.price)}</span>
        </div>
        <p className="max-h-10 overflow-hidden text-sm text-black/60 dark:text-white/60">{product.description}</p>
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-black/40 dark:text-white/50">
          <span>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
          <span>View details</span>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
