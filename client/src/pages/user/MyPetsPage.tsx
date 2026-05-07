import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';

type MyFilter = 'ALL' | 'LOST' | 'ADOPT';

const MyPetsPage = () => {
  const [filter, setFilter] = useState<MyFilter>('ALL');

  const myListingsQuery = useQuery({
    queryKey: ['listings', 'mine'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/mine');
      return res.data.listings;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/listings/${id}`),
    onSuccess: () => {
      toast.success('Listing deleted');
      myListingsQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  const filtered = useMemo(() => {
    const listings = myListingsQuery.data ?? [];
    if (filter === 'ALL') return listings;
    return listings.filter((item: any) => item.type === filter);
  }, [myListingsQuery.data, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Add Pets</h1>
          <p className="mt-2 text-sm text-black/60 dark:text-white/60">
            Your own listings live here. Lost stays in Lost Pets, adoption stays in Adoption.
          </p>
        </div>
        <Link to="/listings/new" className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-black">
          Add Pet
        </Link>
      </div>

      <div className="rounded-3xl border border-black/5 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
        <Select value={filter} onChange={(e) => setFilter(e.target.value as MyFilter)}>
          <option value="ALL">All</option>
          <option value="LOST">Lost</option>
          <option value="ADOPT">Adopt</option>
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map((listing: any) => (
          <div
            key={listing._id}
            className="flex flex-col gap-4 rounded-3xl border border-black/5 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="text-lg font-semibold">{listing.name}</p>
              <p className="text-sm text-black/60 dark:text-white/60">
                {listing.type} - {listing.isApproved ? 'Approved' : 'Pending approval'}
              </p>
            </div>
            <div className="flex gap-3">
              <Link to={`/listings/${listing._id}/edit`} className="text-sm font-semibold text-primary">
                Edit
              </Link>
              <Button variant="outline" onClick={() => deleteMutation.mutate(listing._id)}>
                Delete
              </Button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-black/60 dark:text-white/60">No listings yet.</p>
        )}
      </div>
    </div>
  );
};

export default MyPetsPage;
