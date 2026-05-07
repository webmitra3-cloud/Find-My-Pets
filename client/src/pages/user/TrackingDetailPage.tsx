import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import MapView from '../../components/maps/MapView';
import { getSocket } from '../../lib/socket';

const TrackingDetailPage = () => {
  const { id } = useParams();
  const [liveLocation, setLiveLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState<string>('');

  const trackingQuery = useQuery({
    queryKey: ['tracking', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/tracking/${id}`);
      return res.data.tracking;
    }
  });

  useEffect(() => {
    if (trackingQuery.data?.currentLocation?.coordinates) {
      setLiveLocation({
        lat: trackingQuery.data.currentLocation.coordinates[1],
        lng: trackingQuery.data.currentLocation.coordinates[0]
      });
    }
    if (trackingQuery.data?.status) {
      setStatus(trackingQuery.data.status);
    }
  }, [trackingQuery.data]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    socket.emit('tracking:join', id);
    socket.on('tracking:location:update', (payload: any) => {
      if (payload.trackingId === id) {
        setLiveLocation(payload.location);
      }
    });
    socket.on('tracking:status:update', (payload: any) => {
      if (payload.trackingId === id) {
        setStatus(payload.status);
      }
    });
    return () => {
      socket.off('tracking:location:update');
      socket.off('tracking:status:update');
    };
  }, [id]);

  if (trackingQuery.isLoading) return <p>Loading tracking...</p>;

  const tracking = trackingQuery.data;
  if (!tracking) return <p>Tracking not found</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Tracking</h1>
      <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
        <p className="text-sm text-black/60 dark:text-white/60">Status</p>
        <p className="text-lg font-semibold">{status}</p>
        <div className="mt-4">
          {liveLocation ? (
            <MapView lat={liveLocation.lat} lng={liveLocation.lng} />
          ) : (
            <p className="text-sm text-black/50 dark:text-white/50">Waiting for live location updates...</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackingDetailPage;
