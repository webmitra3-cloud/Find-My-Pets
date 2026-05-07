import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const VendorDashboardPage = () => {
  const reportsQuery = useQuery({
    queryKey: ['vendor', 'reports'],
    queryFn: async () => {
      const res = await apiClient.get('/listings/vendor/reports');
      return res.data;
    }
  });

  const trackingQuery = useQuery({
    queryKey: ['vendor', 'tracking'],
    queryFn: async () => {
      const res = await apiClient.get('/tracking/mine');
      return res.data.tracking;
    }
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, approved }: { id: string; approved: boolean }) =>
      apiClient.patch(`/tracking/${id}/approve`, { approved }),
    onSuccess: () => {
      toast.success('Tracking updated');
      trackingQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed')
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      apiClient.patch(`/tracking/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      trackingQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Update failed')
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Vendor Dashboard</h1>
      <div className="grid gap-6 md:grid-cols-4">
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Total Listings</p>
          <p className="mt-2 text-2xl font-semibold">{reportsQuery.data?.total ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Active</p>
          <p className="mt-2 text-2xl font-semibold">{reportsQuery.data?.active ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Adopted</p>
          <p className="mt-2 text-2xl font-semibold">{reportsQuery.data?.adopted ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-black/60 dark:text-white/60">Pending Approval</p>
          <p className="mt-2 text-2xl font-semibold">{reportsQuery.data?.pending ?? 0}</p>
        </Card>
      </div>
      <Card>
        <p className="text-lg font-semibold">Active Tracking Requests</p>
        <div className="mt-4 space-y-2">
          {(trackingQuery.data ?? []).map((item: any) => (
            <div key={item._id} className="flex items-center justify-between rounded-2xl border border-black/5 p-3 dark:border-white/10">
              <div>
                <p>{item.listingId?.name || 'Listing'}</p>
                <span className="text-sm text-primary">{item.status}</span>
              </div>
              <div className="flex gap-2">
                {item.status === 'REQUESTED' && (
                  <>
                    <Button onClick={() => approveMutation.mutate({ id: item._id, approved: true })}>Approve</Button>
                    <Button variant="outline" onClick={() => approveMutation.mutate({ id: item._id, approved: false })}>
                      Deny
                    </Button>
                  </>
                )}
                {item.status === 'APPROVED' && (
                  <Button onClick={() => statusMutation.mutate({ id: item._id, status: 'IN_PROGRESS' })}>
                    Start
                  </Button>
                )}
                {item.status === 'IN_PROGRESS' && (
                  <Button onClick={() => statusMutation.mutate({ id: item._id, status: 'COMPLETED' })}>
                    Complete
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default VendorDashboardPage;
