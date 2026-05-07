import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import ListingCard from '../../components/listings/ListingCard';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';

type ListingTypeFilter = 'ALL' | 'LOST' | 'ADOPT';

interface ListingsPageProps {
  fixedType?: ListingTypeFilter;
  title?: string;
  subtitle?: string;
}

const ListingsPage = ({
  fixedType,
  title = 'All Pets',
  subtitle = 'Lost and adopt listings in one place. Filter by type, size, or location.'
}: ListingsPageProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialType = fixedType ?? (searchParams.get('type')?.toUpperCase() as ListingTypeFilter) ?? 'ALL';
  const [type, setType] = useState(initialType);
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [size, setSize] = useState('');
  const [species, setSpecies] = useState('');
  const [sort, setSort] = useState('newest');
  const [radiusKm, setRadiusKm] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (fixedType) {
      setType(fixedType);
      return;
    }
    const paramType = (searchParams.get('type')?.toUpperCase() as ListingTypeFilter) ?? 'ALL';
    setType(paramType);
  }, [searchParams, fixedType]);

  useEffect(() => {
    if (fixedType) return;
    const nextParams = new URLSearchParams(searchParams);
    if (type === 'ALL') {
      nextParams.delete('type');
    } else {
      nextParams.set('type', type);
    }
    setSearchParams(nextParams, { replace: true });
  }, [type, fixedType]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (type !== 'ALL') params.append('type', type);
    if (search) params.append('search', search);
    if (gender) params.append('gender', gender);
    if (size) params.append('size', size);
    if (species) params.append('species', species);
    if (sort) params.append('sort', sort);
    if (radiusKm && location) {
      params.append('radiusKm', radiusKm);
      params.append('lat', location.lat.toString());
      params.append('lng', location.lng.toString());
    }
    const query = params.toString();
    return query ? `?${query}` : '';
  }, [type, search, gender, size, species, sort, radiusKm, location]);

  const { data, isLoading } = useQuery({
    queryKey: ['listings', queryString],
    queryFn: async () => {
      const res = await apiClient.get(`/listings/public${queryString}`);
      return res.data.listings;
    }
  });

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm text-black/60 dark:text-white/60">{subtitle}</p>
        </div>
        <Link to="/my-pets" className="text-sm font-semibold text-primary">
          Add Pet
        </Link>
      </div>

      <div className="grid gap-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5 md:grid-cols-3 lg:grid-cols-6">
        {!fixedType && (
          <Select value={type} onChange={(e) => setType(e.target.value as ListingTypeFilter)}>
            <option value="ALL">All</option>
            <option value="LOST">Lost</option>
            <option value="ADOPT">Adopt</option>
          </Select>
        )}
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" />
        <Select value={species} onChange={(e) => setSpecies(e.target.value)}>
          <option value="">Species</option>
          <option value="dog">Dog</option>
          <option value="cat">Cat</option>
          <option value="other">Other</option>
        </Select>
        <Select value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="">Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="unknown">Unknown</option>
        </Select>
        <Select value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="">Size</option>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </Select>
        <Select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </Select>
        <Input
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value)}
          placeholder="Radius (km)"
        />
        <Button type="button" variant="outline" onClick={useCurrentLocation}>
          Use My Location
        </Button>
      </div>

      {isLoading && <p>Loading listings...</p>}
      <div className="grid gap-6 md:grid-cols-3">
        {(data ?? []).map((listing: any) => (
          <ListingCard key={listing._id} listing={listing} />
        ))}
      </div>

    </div>
  );
};

export default ListingsPage;
