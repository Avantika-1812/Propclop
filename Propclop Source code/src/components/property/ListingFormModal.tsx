import React, { useMemo, useState } from 'react';
import { Property, PropertyType, ListingType } from '../../types';
import * as propertiesApi from '../../api/properties';
import { Modal } from '../shared/Modal';
import { Input, Select, TextArea } from '../shared/Input';
import { Button } from '../shared/Button';

const MAX_PHOTOS = 12;
const MAX_PHOTO_MB = 10;
// Must match allowed_mime_types on the property-photos bucket (supabase/phase15). No SVG: it can carry scripts.
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif', 'image/gif'];

type Variant = 'broker' | 'owner';

interface FormState {
  title: string;
  description: string;
  property_type: PropertyType;
  listing_type: ListingType;
  price: string;
  area_sqft: string;
  bedrooms: string;
  bathrooms: string;
  location: string;
  amenities: string;
  is_public: boolean;
  is_new_development: boolean;
}

function toForm(p?: Property): FormState {
  return {
    title: p?.title ?? '',
    description: p?.description ?? '',
    property_type: p?.property_type ?? 'apartment',
    listing_type: p?.listing_type ?? 'sale',
    price: p ? String(p.price) : '',
    area_sqft: p?.area_sqft ? String(p.area_sqft) : '',
    bedrooms: p?.bedrooms != null ? String(p.bedrooms) : '',
    bathrooms: p?.bathrooms != null ? String(p.bathrooms) : '',
    location: p?.location ?? '',
    amenities: p?.amenities ?? '',
    is_public: p?.is_public ?? false,
    is_new_development: p?.is_new_development ?? false,
  };
}

// Mirrors the "material" fields in supabase/phase12 requeue_on_material_edit():
// changing any of these on a reviewed listing sends it back to propclop's queue.
const MATERIAL: (keyof FormState)[] = ['title', 'description', 'price', 'location', 'property_type', 'listing_type', 'area_sqft', 'bedrooms', 'bathrooms'];

export function ListingFormModal({
  variant,
  existing,
  onClose,
  onSaved,
}: {
  variant: Variant;
  existing?: Property;
  onClose: () => void;
  onSaved: (property: Property) => void;
}) {
  const editing = !!existing;
  const initial = useMemo(() => toForm(existing), [existing]);
  const [form, setForm] = useState<FormState>(initial);
  const [keptPhotos, setKeptPhotos] = useState<string[]>(existing?.photo_urls ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const photosChanged = editing && (keptPhotos.length !== existing!.photo_urls.length || newFiles.length > 0);
  const materialChange = editing && (photosChanged || MATERIAL.some((k) => form[k] !== initial[k]));
  const willRequeue = editing && existing!.verification_status !== 'pending' && materialChange;

  function handleFiles(list: FileList | null) {
    if (!list) return;
    const files = Array.from(list);
    const bad = files.find((f) => !PHOTO_TYPES.includes(f.type));
    if (bad) return setError(`"${bad.name}" isn't a supported photo. Use JPG, PNG, WebP or HEIC.`);
    const big = files.find((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
    if (big) return setError(`"${big.name}" is over ${MAX_PHOTO_MB} MB. Please use a smaller photo.`);
    if (keptPhotos.length + newFiles.length + files.length > MAX_PHOTOS) return setError(`Up to ${MAX_PHOTOS} photos per listing.`);
    setError('');
    setNewFiles((prev) => [...prev, ...files]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const price = Number(form.price);
    if (!form.title.trim()) return setError('Please add a title.');
    if (!Number.isFinite(price) || price <= 0) return setError('Please enter a valid price.');
    const goingPublic = variant === 'owner' || form.is_public;
    if (goingPublic && !form.location.trim()) return setError('Add a location — buyers search by area.');

    setSaving(true);
    try {
      const uploaded = await Promise.all(newFiles.map((f) => propertiesApi.uploadPropertyPhoto(f)));
      const fields = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        property_type: form.property_type,
        listing_type: form.listing_type,
        price,
        area_sqft: form.area_sqft ? Number(form.area_sqft) : null,
        bedrooms: form.bedrooms ? Number(form.bedrooms) : null,
        bathrooms: form.bathrooms ? Number(form.bathrooms) : null,
        location: form.location.trim() || null,
        amenities: form.amenities.trim() || null,
        photo_urls: [...keptPhotos, ...uploaded],
        ...(variant === 'broker'
          ? { is_public: form.is_public, is_new_development: form.is_new_development }
          : editing ? {} : { is_public: true }),
      };
      const saved = editing
        ? await propertiesApi.updateProperty(existing!.id, fields)
        : await propertiesApi.createProperty(fields);
      onSaved(saved);
    } catch (err: any) {
      setError(err.message || 'Could not save this listing.');
    } finally {
      setSaving(false);
    }
  }

  const title = editing ? 'Edit listing' : variant === 'owner' ? 'List a property' : 'Add property';

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {editing && existing!.verification_status === 'rejected' && existing!.verification_notes && (
          <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
            propclop's note: “{existing!.verification_notes}” — fix this and save to resubmit.
          </p>
        )}
        <Input label="Title" placeholder="e.g. 3BHK apartment in Andheri West" required maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Type" value={form.property_type} onChange={(e) => set('property_type', e.target.value as PropertyType)}>
            <option value="apartment">Apartment</option>
            <option value="villa">Villa</option>
            <option value="plot">Plot</option>
            <option value="commercial">Commercial</option>
            <option value="other">Other</option>
          </Select>
          <Select label={variant === 'owner' ? 'I want to' : 'For'} value={form.listing_type} onChange={(e) => set('listing_type', e.target.value as ListingType)}>
            <option value="sale">{variant === 'owner' ? 'Sell' : 'Sale'}</option>
            <option value="rent">{variant === 'owner' ? 'Rent out' : 'Rent'}</option>
          </Select>
        </div>
        <Input
          label={form.listing_type === 'rent' ? 'Monthly rent (₹)' : 'Asking price (₹)'}
          type="number" min={1} step="any" inputMode="numeric" required
          value={form.price} onChange={(e) => set('price', e.target.value)}
        />
        <div className="grid grid-cols-3 gap-3">
          <Input label="Area (sqft)" type="number" min={1} value={form.area_sqft} onChange={(e) => set('area_sqft', e.target.value)} />
          <Input label="Bedrooms" type="number" min={0} max={20} value={form.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} />
          <Input label="Bathrooms" type="number" min={0} max={20} value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} />
        </div>
        <Input label="Location" placeholder="Neighbourhood, City — e.g. Bandra West, Mumbai" required={variant === 'owner'} value={form.location} onChange={(e) => set('location', e.target.value)} />
        <Input label="Amenities" placeholder="Gym, Pool, Parking..." value={form.amenities} onChange={(e) => set('amenities', e.target.value)} />
        <TextArea label="Description" maxLength={4000} value={form.description} onChange={(e) => set('description', e.target.value)} />

        <div className="flex flex-col gap-2">
          <label htmlFor="listing-photos" className="text-sm font-medium text-gray-700">Photos <span className="font-normal text-gray-400">(up to {MAX_PHOTOS}, first one is the cover)</span></label>
          {(keptPhotos.length > 0 || newFiles.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {keptPhotos.map((url, i) => (
                <div key={`${i}-${url}`} className="relative w-20 h-16 rounded overflow-hidden bg-gray-100">
                  <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setKeptPhotos((ps) => ps.filter((_, j) => j !== i))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-xs leading-none">×</button>
                </div>
              ))}
              {newFiles.map((f, i) => (
                <div key={`new-${i}-${f.name}`} className="relative w-20 h-16 rounded bg-gray-100 flex items-center justify-center px-1">
                  <span className="text-[10px] text-gray-500 text-center break-all line-clamp-2">{f.name}</span>
                  <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setNewFiles((fs) => fs.filter((_, j) => j !== i))}
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white text-xs leading-none">×</button>
                </div>
              ))}
            </div>
          )}
          <input id="listing-photos" type="file" multiple accept={PHOTO_TYPES.join(',')} onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }} className="text-sm" />
        </div>

        {variant === 'broker' && (
          <>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />
              List publicly on the propclop search portal
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={form.is_new_development} onChange={(e) => set('is_new_development', e.target.checked)} />
              This is a new / builder development
            </label>
          </>
        )}

        {willRequeue && (
          <p className="text-xs text-yellow-800 bg-yellow-50 border border-yellow-100 rounded-lg px-3 py-2">
            {existing!.verification_status === 'verified'
              ? 'These changes send the listing back for a quick propclop review. It stays off search until it is approved again.'
              : 'Saving will resubmit this listing for propclop review.'}
          </p>
        )}
        {!editing && variant === 'owner' && (
          <p className="text-xs text-gray-500">Your listing goes live only after propclop reviews it. Your personal contact details are never shown publicly — buyers reach you through us.</p>
        )}
        {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
        <Button type="submit" disabled={saving} className="mt-1">
          {saving ? 'Saving…' : editing ? (willRequeue ? 'Save and resubmit' : 'Save changes') : variant === 'owner' ? 'Submit for review' : 'Save property'}
        </Button>
      </form>
    </Modal>
  );
}
