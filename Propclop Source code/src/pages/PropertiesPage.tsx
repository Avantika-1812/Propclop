import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Property } from '../types';
import * as propertiesApi from '../api/properties';
import { Button } from '../components/shared/Button';
import { Modal } from '../components/shared/Modal';
import { Badge } from '../components/shared/Badge';
import { EmptyState } from '../components/shared/EmptyState';
import { PhotoPlaceholder } from '../components/shared/PhotoPlaceholder';
import { createBoostPaymentLink } from '../api/boosts';
import { formatListingPrice } from '../lib/format';
import { PropertyStatus } from '../types';
import { ListingFormModal } from '../components/property/ListingFormModal';
import { PaymentReturnBanner } from '../components/shared/PaymentReturnBanner';

// What a broker needs to know about where a public listing stands with propclop's review.
const REVIEW_COPY: Record<string, { label: string; className: string }> = {
  pending: { label: 'Awaiting propclop review — not visible yet', className: 'text-yellow-700' },
  verified: { label: 'Live on propclop search', className: 'text-green-700' },
  rejected: { label: 'Not approved — edit and resubmit', className: 'text-red-600' },
};

export function PropertiesPage() {
  useDocumentTitle('Properties');
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  // null = closed, 'new' = create form, a Property = editing that listing.
  const [formFor, setFormFor] = useState<Property | 'new' | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  function load() {
    propertiesApi.getProperties().then(setProperties).finally(() => setLoading(false));
  }
  useEffect(load, []);

  function toggleCompare(id: string) {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev));
  }

  const compareProperties = properties.filter((p) => compareIds.includes(p.id));

  async function togglePublic(p: Property) {
    try {
      const updated = await propertiesApi.updateProperty(p.id, { is_public: !p.is_public });
      setProperties((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
    } catch (err: any) {
      alert(err.message || 'Could not update listing visibility');
    }
  }

  async function changeStatus(p: Property, status: PropertyStatus) {
    try {
      const updated = await propertiesApi.updateProperty(p.id, { status });
      setProperties((prev) => prev.map((x) => (x.id === p.id ? updated : x)));
    } catch (err: any) {
      alert(err.message || 'Could not update listing status');
    }
  }

  const [boostingId, setBoostingId] = useState<string | null>(null);
  async function handleBoost(p: Property) {
    setBoostingId(p.id);
    try {
      const url = await createBoostPaymentLink(p.id);
      window.location.href = url;
    } catch (err: any) {
      alert(err.message || 'Could not start checkout for the boost');
    } finally {
      setBoostingId(null);
    }
  }
  function isBoosted(p: Property) {
    return !!p.boosted_until && new Date(p.boosted_until) > new Date();
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <PaymentReturnBanner param="boosted" message="Your listing will show as Featured within a minute." />
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Properties</h1>
        <div className="flex gap-2">
          {compareIds.length >= 2 && <Button variant="secondary" onClick={() => setShowCompare(true)}>Compare ({compareIds.length})</Button>}
          <Button onClick={() => setFormFor('new')}>+ Add Property</Button>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading properties...</p>
      ) : properties.length === 0 ? (
        <EmptyState title="No properties yet" subtitle="Add your first listing to start sharing it with clients." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((p) => (
            <div key={p.id} className="card overflow-hidden">
              <div className="h-40 bg-gray-100 flex items-center justify-center">
                {p.photo_urls?.[0] ? (
                  <img src={p.photo_urls[0]} alt={p.title} className="w-full h-full object-cover" />
                ) : (
                  <PhotoPlaceholder />
                )}
              </div>
              <div className="p-3 flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{p.title}</p>
                  <Badge value={p.status} />
                </div>
                <button onClick={() => setFormFor(p)} className={`text-xs font-medium hover:underline text-left w-fit ${p.verification_status === 'rejected' && p.is_public ? 'text-red-700' : 'text-brand-900'}`}>
                  {p.verification_status === 'rejected' && p.is_public ? 'Fix and resubmit' : 'Edit details & photos'}
                </button>
                <p className="text-sm text-gray-500">{p.location}</p>
                <p className="text-brand-900 font-semibold">{formatListingPrice(p.price, p.listing_type)}</p>
                <p className="text-xs text-gray-500">
                  {p.bedrooms ? `${p.bedrooms} BHK • ` : ''}{p.area_sqft ? `${p.area_sqft} sqft` : ''}
                </p>
                <label className="flex items-center gap-2 text-xs text-gray-500 mt-2">
                  <span className="shrink-0">Status</span>
                  <select
                    value={p.status}
                    onChange={(e) => changeStatus(p, e.target.value as PropertyStatus)}
                    className="border border-gray-200 rounded px-1.5 py-0.5 text-xs text-gray-700 bg-white"
                  >
                    <option value="available">Available</option>
                    <option value={p.listing_type === 'rent' ? 'rented' : 'sold'}>{p.listing_type === 'rent' ? 'Rented' : 'Sold'}</option>
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-500">
                  <input type="checkbox" checked={compareIds.includes(p.id)} onChange={() => toggleCompare(p.id)} />
                  Add to comparison
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-500">
                  <input type="checkbox" checked={p.is_public} onChange={() => togglePublic(p)} />
                  {p.is_public ? 'Public on search portal' : 'List publicly'}
                </label>
                {p.is_public && p.status === 'available' && (
                  <p className={`text-xs font-medium ${REVIEW_COPY[p.verification_status]?.className ?? 'text-gray-500'}`}>
                    {REVIEW_COPY[p.verification_status]?.label}
                  </p>
                )}
                {p.verification_status === 'rejected' && p.verification_notes && (
                  <p className="text-xs text-red-600">{p.verification_notes}</p>
                )}
                {/* Only offer a paid boost on listings buyers can actually see. */}
                {p.is_public && p.status === 'available' && p.verification_status === 'verified' && (
                  isBoosted(p) ? (
                    <div className="mt-1">
                      <p className="text-xs text-accent-600 font-medium">
                        Featured until {new Date(p.boosted_until!).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                      <button
                        onClick={() => handleBoost(p)}
                        disabled={boostingId === p.id}
                        className="text-xs text-brand-900 underline disabled:opacity-50"
                      >
                        {boostingId === p.id ? 'Redirecting...' : 'Extend 14 more days — ₹499'}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleBoost(p)}
                      disabled={boostingId === p.id}
                      className="text-xs text-brand-900 font-medium underline mt-1 text-left disabled:opacity-50"
                    >
                      {boostingId === p.id ? 'Redirecting...' : 'Boost this listing — ₹499/14 days'}
                    </button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {formFor && (
        <ListingFormModal
          variant="broker"
          existing={formFor === 'new' ? undefined : formFor}
          onClose={() => setFormFor(null)}
          onSaved={() => { setFormFor(null); load(); }}
        />
      )}

      {showCompare && (
        <Modal title="Compare Properties" onClose={() => setShowCompare(false)}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                <tr className="border-b"><td className="p-2 font-medium">Title</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{p.title}</td>)}</tr>
                <tr className="border-b"><td className="p-2 font-medium">Price</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{formatListingPrice(p.price, p.listing_type)}</td>)}</tr>
                <tr className="border-b"><td className="p-2 font-medium">Area</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{p.area_sqft || '—'} sqft</td>)}</tr>
                <tr className="border-b"><td className="p-2 font-medium">Bedrooms</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{p.bedrooms || '—'}</td>)}</tr>
                <tr className="border-b"><td className="p-2 font-medium">Location</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{p.location || '—'}</td>)}</tr>
                <tr><td className="p-2 font-medium">Amenities</td>{compareProperties.map((p) => <td key={p.id} className="p-2">{p.amenities || '—'}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}
