import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import apiClient from '../../api/apiClient';

const TrackingListPage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['tracking', 'mine'],
    queryFn: async () => {
      const res = await apiClient.get('/tracking/mine');
      return res.data.tracking;
    }
  });

  if (isLoading) return <p>Loading tracking requests...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Adoption Tracking</h1>
      <div className="grid gap-4">
        {(data ?? []).map((item: any) => (
          <Link
            key={item._id}
            to={`/tracking/${item._id}`}
            className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">{item.listingId?.name || 'Listing'}</p>
                <p className="text-sm text-black/60 dark:text-white/60">Status: {item.status}</p>
              </div>
              <span className="text-sm font-semibold text-primary">View</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default TrackingListPage;
