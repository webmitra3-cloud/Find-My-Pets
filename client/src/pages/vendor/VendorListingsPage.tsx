import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';

const VendorListingsPage = () => {
  const listingsQuery = useQuery({
    queryKey: ['vendor', 'listings'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/mine');
      return res.data.listings;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/listings/${id}`),
    onSuccess: () => {
      toast.success('Listing deleted');
      listingsQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Delete failed')
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">Adopt Listings</h1>
        <Link
          to="/vendor/listings/new"
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-black"
        >
          List for Adopt
        </Link>
      </div>
      <div className="space-y-4">
        {(listingsQuery.data ?? []).map((listing: any) => (
          <div
            key={listing._id}
            className="flex flex-col gap-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <p className="text-lg font-semibold">{listing.name}</p>
              <p className="text-sm text-black/60 dark:text-white/60">Status: {listing.status}</p>
              <p className="text-xs text-black/50 dark:text-white/50">
                {listing.isApproved ? 'Approved' : 'Pending approval'}
              </p>
            </div>
            <div className="flex gap-3">
              <Link to={`/vendor/listings/${listing._id}/edit`} className="text-sm font-semibold text-primary">
                Edit
              </Link>
              <Button variant="outline" onClick={() => deleteMutation.mutate(listing._id)}>
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default VendorListingsPage;
