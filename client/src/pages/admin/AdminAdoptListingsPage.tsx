import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';

const AdminAdoptListingsPage = () => {
  const pendingQuery = useQuery({
    queryKey: ['admin', 'adopt', 'pending'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/admin/pending?type=ADOPT');
      return res.data.listings;
    }
  });

  const approvedQuery = useQuery({
    queryKey: ['admin', 'adopt', 'approved'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/public?type=ADOPT');
      return res.data.listings;
    }
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, approved }: { id: string; approved: boolean }) =>
      apiClient.patch(`/listings/${id}/approve`, { approved }),
    onSuccess: () => {
      toast.success('Listing updated');
      pendingQuery.refetch();
      approvedQuery.refetch();
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => apiClient.delete(`/listings/${id}`),
    onSuccess: () => {
      toast.success('Listing deleted');
      pendingQuery.refetch();
      approvedQuery.refetch();
    }
  });

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Adopt Listings</h1>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Pending Approval</h2>
        {(pendingQuery.data ?? []).map((listing: any) => (
          <div key={listing._id} className="rounded-2xl border border-black/5 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="font-semibold">{listing.name}</p>
            <div className="mt-3 flex gap-2">
              <Button onClick={() => approveMutation.mutate({ id: listing._id, approved: true })}>Approve</Button>
              <Button variant="outline" onClick={() => approveMutation.mutate({ id: listing._id, approved: false })}>
                Reject
              </Button>
              <a href={`/listings/${listing._id}/edit`} className="text-sm font-semibold text-primary">
                Edit
              </a>
            </div>
          </div>
        ))}
      </section>
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Approved</h2>
        {(approvedQuery.data ?? []).map((listing: any) => (
          <div key={listing._id} className="rounded-2xl border border-black/5 bg-white/80 p-4 dark:border-white/10 dark:bg-white/5">
            <p className="font-semibold">{listing.name}</p>
            <div className="mt-3 flex gap-2">
              <a href={`/listings/${listing._id}/edit`} className="text-sm font-semibold text-primary">
                Edit
              </a>
              <Button variant="outline" onClick={() => deleteMutation.mutate(listing._id)}>
                Delete
              </Button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};

export default AdminAdoptListingsPage;
