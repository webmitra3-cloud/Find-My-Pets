import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import apiClient from '../../api/apiClient';
import ListingCard from '../../components/listings/ListingCard';
import Input from '../../components/ui/Input';

const fetchListings = async (query: string) => {
  const res = await apiClient.get(`/listings/public${query}`);
  return res.data.listings;
};

const UserHomePage = () => {
  const [search, setSearch] = useState('');

  const lostQuery = useQuery({
    queryKey: ['home', 'lost'],
    queryFn: () => fetchListings('?type=LOST&sort=newest')
  });

  const adoptQuery = useQuery({
    queryKey: ['home', 'adopt'],
    queryFn: () => fetchListings('?type=ADOPT&sort=newest')
  });

  const featuredQuery = useQuery({
    queryKey: ['home', 'featured'],
    queryFn: () => fetchListings('?sort=newest')
  });

  const featured = featuredQuery.data?.slice(0, 3) ?? [];

  return (
    <div className="space-y-12">
      <section className="surface-glass rounded-[36px] p-8 md:p-10">
        <div className="grid gap-8 md:grid-cols-[1.3fr_0.7fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.4em] text-black/50">FindMyPet</p>
            <h1 className="mt-4 font-display text-4xl md:text-5xl">
              A calm, modern command center for pets.
            </h1>
            <p className="mt-4 text-lg text-black/60 dark:text-white/70">
              Search lost pets, adopt new companions, and stay connected with real-time chat and tracking.
            </p>
            <div className="mt-6">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, breed, or species..."
              />
              <p className="mt-2 text-xs text-black/50 dark:text-white/50">
                Tip: use the All Pets page for filters and distance search.
              </p>
            </div>
          </div>
          <div className="hidden md:block">
            <img
              src="https://images.unsplash.com/photo-1507146426996-ef05306b995a?q=80&w=800&auto=format&fit=crop"
              alt="Pets"
              className="h-full w-full rounded-3xl object-cover shadow-xl"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Lost Pets Near You</h2>
          <a href="/lost-pets" className="text-sm font-semibold text-primary">
            View all
          </a>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(lostQuery.data ?? []).slice(0, 3).map((listing: any) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Pets for Adoption</h2>
          <a href="/adoption" className="text-sm font-semibold text-primary">
            View all
          </a>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {(adoptQuery.data ?? []).slice(0, 3).map((listing: any) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Featured</h2>
          <a href="/find-my" className="text-sm font-semibold text-primary">
            Explore
          </a>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((listing: any) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default UserHomePage;
