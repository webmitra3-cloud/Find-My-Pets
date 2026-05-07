import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import MapView from '../../components/maps/MapView';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Textarea from '../../components/ui/Textarea';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

const ListingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');

  const listingQuery = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await apiClient.get(`/listings/${id}`);
      return res.data.listing;
    }
  });

  const reviewsQuery = useQuery({
    queryKey: ['reviews', id],
    queryFn: async () => {
      const res = await apiClient.get(`/reviews/${id}`);
      return res.data.reviews;
    }
  });

  const requestMutation = useMutation({
    mutationFn: async () => apiClient.post('/tracking/request', { listingId: id }),
    onSuccess: () => toast.success('Adoption request sent'),
    onError: (err: any) => toast.error(err.response?.data?.message || 'Request failed')
  });

  const messageMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/chat/conversations', {
        participantId: listingQuery.data?.createdBy?._id || listingQuery.data?.createdBy,
        listingId: id
      });
      return res.data.conversation;
    },
    onSuccess: (conversation) => {
      toast.success('Conversation started');
      navigate(`/messages?conversation=${conversation._id}`);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to start chat')
  });

  const reviewMutation = useMutation({
    mutationFn: async () =>
      apiClient.post('/reviews', { listingId: id, rating: Number(rating), comment }),
    onSuccess: () => {
      toast.success('Review submitted');
      setComment('');
      reviewsQuery.refetch();
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Review failed')
  });

  if (listingQuery.isLoading) {
    return <p>Loading listing...</p>;
  }

  const listing = listingQuery.data;
  if (!listing) return <p>Listing not found</p>;

  return (
    <div className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {listing.images?.map((url: string) => (
              <img key={url} src={url} alt={listing.name} className="h-60 w-full rounded-3xl object-cover" />
            ))}
          </div>
          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h1 className="text-3xl font-semibold">{listing.name}</h1>
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">{listing.description}</p>
            <div className="mt-4 grid gap-3 text-sm text-black/70 dark:text-white/70 md:grid-cols-2">
              <p>Species: {listing.species}</p>
              <p>Gender: {listing.gender}</p>
              <p>Size: {listing.size}</p>
              <p>Breed: {listing.breed || 'N/A'}</p>
              <p>Status: {listing.status}</p>
              <p>
                {listing.type === 'LOST' ? 'Lost from' : 'Shelter address'}:{' '}
                {listing.type === 'LOST' ? listing.lostFromAddress : listing.shelterAddress}
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button onClick={() => messageMutation.mutate()}>Message Lister</Button>
              {listing.type === 'ADOPT' && user?.role === 'USER' && (
                <Button variant="outline" onClick={() => requestMutation.mutate()}>
                  Request Adoption
                </Button>
              )}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
            <h3 className="text-lg font-semibold">Location</h3>
            <p className="mt-2 text-sm text-black/60 dark:text-white/60">{listing.locationAddressText}</p>
            <div className="mt-4">
              <MapView lat={listing.location.coordinates[1]} lng={listing.location.coordinates[0]} />
            </div>
          </div>
          {listing.type === 'ADOPT' && (
            <div className="rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
              <h3 className="text-lg font-semibold">Reviews</h3>
              <div className="mt-4 space-y-3">
                {(reviewsQuery.data ?? []).map((review: any) => (
                  <div key={review._id} className="rounded-2xl border border-black/5 p-4 dark:border-white/10">
                    <p className="text-sm font-semibold">{review.reviewerId?.name || 'User'}</p>
                    <p className="text-xs text-black/50 dark:text-white/50">Rating: {review.rating}/5</p>
                    <p className="mt-2 text-sm">{review.comment}</p>
                  </div>
                ))}
              </div>
              {user?.role === 'USER' && (
                <div className="mt-4 space-y-3">
                  <Input value={rating} onChange={(e) => setRating(e.target.value)} placeholder="Rating (1-5)" />
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Leave a review"
                    rows={3}
                  />
                  <Button variant="outline" onClick={() => reviewMutation.mutate()}>
                    Submit Review
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListingDetailPage;
