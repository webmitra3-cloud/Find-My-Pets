import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import MapPicker from '../../components/maps/MapPicker';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';

const VendorLocationPage = () => {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [trackingId, setTrackingId] = useState('');

  const trackingQuery = useQuery({
    queryKey: ['vendor', 'tracking'],
    queryFn: async () => {
      const res = await apiClient.get('/tracking/mine');
      return res.data.tracking;
    }
  });

  const mutation = useMutation({
    mutationFn: async () => {
      if (!trackingId || !location) throw new Error('Tracking and location required');
      return apiClient.post('/tracking/location', { trackingId, location });
    },
    onSuccess: () => toast.success('Location updated'),
    onError: (err: any) => toast.error(err.response?.data?.message || err.message || 'Update failed')
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Live Location</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <Select value={trackingId} onChange={(e) => setTrackingId(e.target.value)}>
          <option value="">Select tracking request</option>
          {(trackingQuery.data ?? []).map((item: any) => (
            <option key={item._id} value={item._id}>
              {item.listingId?.name || 'Listing'} - {item.status}
            </option>
          ))}
        </Select>
        <div className="mt-4">
          <MapPicker value={location ?? undefined} onChange={setLocation} />
        </div>
        <div className="mt-4">
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Updating...' : 'Update Location'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default VendorLocationPage;
