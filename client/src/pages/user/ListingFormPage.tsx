import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import MapPicker from '../../components/maps/MapPicker';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Textarea from '../../components/ui/Textarea';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

const ListingFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditing = Boolean(id);

  const [form, setForm] = useState({
    type: user?.role === 'VENDOR' ? 'ADOPT' : 'LOST',
    name: '',
    species: 'dog',
    breed: '',
    gender: 'unknown',
    size: 'medium',
    color: '',
    age: '',
    description: '',
    lostFromAddress: '',
    shelterAddress: '',
    lastSeenDate: '',
    locationAddressText: ''
  });
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  const listingQuery = useQuery({
    queryKey: ['listing', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await apiClient.get(`/listings/${id}`);
      return res.data.listing;
    }
  });

  useEffect(() => {
    if (listingQuery.data) {
      const listing = listingQuery.data;
      setForm({
        type: listing.type,
        name: listing.name,
        species: listing.species,
        breed: listing.breed || '',
        gender: listing.gender,
        size: listing.size,
        color: listing.color || '',
        age: listing.age || '',
        description: listing.description,
        lostFromAddress: listing.lostFromAddress || '',
        shelterAddress: listing.shelterAddress || '',
        lastSeenDate: listing.lastSeenDate ? listing.lastSeenDate.split('T')[0] : '',
        locationAddressText: listing.locationAddressText || ''
      });
      setLocation({
        lat: listing.location.coordinates[1],
        lng: listing.location.coordinates[0]
      });
      setExistingImages(listing.images || []);
    }
  }, [listingQuery.data]);

  useEffect(() => {
    if (!isEditing && user?.role === 'VENDOR') {
      setForm((prev) => ({ ...prev, type: 'ADOPT' }));
    }
  }, [user, isEditing]);

  const uploadImages = async () => {
    if (!images.length) return existingImages;
    const formData = new FormData();
    images.forEach((file) => formData.append('images', file));
    const res = await apiClient.post('/uploads', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return [...existingImages, ...res.data.urls];
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const uploadedImages = await uploadImages();
      if (!location) throw new Error('Location is required');

      const payload: Record<string, unknown> = {
        ...form,
        images: uploadedImages,
        location,
        lastSeenDate: form.lastSeenDate ? new Date(form.lastSeenDate).toISOString() : undefined
      };

      if (form.type === 'LOST') {
        delete payload.shelterAddress;
      } else {
        delete payload.lostFromAddress;
        delete payload.lastSeenDate;
      }

      if (isEditing) {
        return apiClient.patch(`/listings/${id}`, payload);
      }
      return apiClient.post('/listings', payload);
    },
    onSuccess: () => {
      toast.success(isEditing ? 'Listing updated' : 'Listing created');
      if (user?.role === 'VENDOR') {
        navigate('/vendor/listings');
      } else {
        navigate('/listings');
      }
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || err.message || 'Failed to save listing');
    }
  });

  const updateField = (name: string, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const showLostFields = form.type === 'LOST';
  const showAdoptFields = form.type === 'ADOPT';

  const typeOptions = useMemo(() => {
    if (user?.role === 'VENDOR') {
      return [{ value: 'ADOPT', label: 'Adopt' }];
    }
    return [
      { value: 'LOST', label: 'Lost' },
      { value: 'ADOPT', label: 'Adopt' }
    ];
  }, [user?.role]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">{isEditing ? 'Edit Listing' : 'Create Listing'}</h1>
        <p className="mt-2 text-sm text-black/60 dark:text-white/60">
          All listings require admin approval before they appear publicly.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
          <Select value={form.type} onChange={(e) => updateField('type', e.target.value)}>
            {typeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Input value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Pet name" />
          <div className="grid gap-4 md:grid-cols-2">
            <Select value={form.species} onChange={(e) => updateField('species', e.target.value)}>
              <option value="dog">Dog</option>
              <option value="cat">Cat</option>
              <option value="other">Other</option>
            </Select>
            <Input value={form.breed} onChange={(e) => updateField('breed', e.target.value)} placeholder="Breed" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Select value={form.gender} onChange={(e) => updateField('gender', e.target.value)}>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="unknown">Unknown</option>
            </Select>
            <Select value={form.size} onChange={(e) => updateField('size', e.target.value)}>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </Select>
            <Input value={form.age} onChange={(e) => updateField('age', e.target.value)} placeholder="Age" />
          </div>
          <Input value={form.color} onChange={(e) => updateField('color', e.target.value)} placeholder="Color" />
          <Textarea
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Description"
            rows={4}
          />
          {showLostFields && (
            <>
              <Input
                value={form.lostFromAddress}
                onChange={(e) => updateField('lostFromAddress', e.target.value)}
                placeholder="Lost from address"
              />
              <Input
                value={form.lastSeenDate}
                onChange={(e) => updateField('lastSeenDate', e.target.value)}
                type="date"
                placeholder="Last seen date"
              />
            </>
          )}
          {showAdoptFields && (
            <Input
              value={form.shelterAddress}
              onChange={(e) => updateField('shelterAddress', e.target.value)}
              placeholder="Shelter / Vendor address"
            />
          )}
          <Input
            value={form.locationAddressText}
            onChange={(e) => updateField('locationAddressText', e.target.value)}
            placeholder="Location display address"
          />
          <div>
            <label className="text-sm font-semibold">Upload images</label>
            <input
              type="file"
              multiple
              className="mt-2 w-full text-sm"
              onChange={(e) => setImages(Array.from(e.target.files ?? []))}
            />
            {existingImages.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-black/60 dark:text-white/60">
                {existingImages.map((url) => (
                  <span key={url} className="rounded-full border border-black/10 px-2 py-1">
                    Existing image
                  </span>
                ))}
              </div>
            )}
          </div>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Listing'}
          </Button>
        </div>

        <div className="space-y-4 rounded-3xl border border-black/5 bg-white/80 p-6 dark:border-white/10 dark:bg-white/5">
          <h3 className="text-lg font-semibold">Pin Location</h3>
          <MapPicker value={location ?? undefined} onChange={setLocation} />
        </div>
      </div>
    </div>
  );
};

export default ListingFormPage;
