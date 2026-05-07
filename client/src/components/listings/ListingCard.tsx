import { Link } from 'react-router-dom';
import Badge from '../ui/Badge';

interface ListingCardProps {
  listing: {
    _id: string;
    name: string;
    images: string[];
    type: 'LOST' | 'ADOPT';
    locationAddressText: string;
    createdBy?: { name?: string };
  };
}

const ListingCard = ({ listing }: ListingCardProps) => {
  return (
    <Link
      to={`/listings/${listing._id}`}
      className="group overflow-hidden rounded-3xl border border-black/5 bg-white/80 shadow-lg transition hover:-translate-y-1 dark:border-white/10 dark:bg-white/5"
    >
      <div className="h-44 overflow-hidden">
        <img
          src={listing.images?.[0]}
          alt={listing.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{listing.name}</h3>
          <Badge tone={listing.type === 'LOST' ? 'warning' : 'success'}>{listing.type}</Badge>
        </div>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">{listing.locationAddressText}</p>
        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-black/40 dark:text-white/50">
          Listed by {listing.createdBy?.name || 'Member'}
        </p>
      </div>
    </Link>
  );
};

export default ListingCard;
