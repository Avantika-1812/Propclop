import React, { useEffect, useState } from 'react';
import { Property } from '../../types';
import * as propertiesApi from '../../api/properties';
import { getOwnerLeadCount } from '../../api/leads';
import { Button } from '../shared/Button';
import { EmptyState } from '../shared/EmptyState';
import { ListingFormModal } from './ListingFormModal';
import { PhotoPlaceholder } from '../shared/PhotoPlaceholder';
import { formatListingPrice } from '../../lib/format';

const VERIFICATION_COPY: Record<string, { label: string; className: string }> = {
  pending: { label: 'Under review by propclop', className: 'bg-yellow-50 text-yellow-700 border-yellow-100' },
  verified: { label: 'Verified — live on propclop', className: 'bg-green-50 text-green-700 border-green-100' },
  rejected: { label: 'Not approved — see notes', className: 'bg-red-50 text-red-700 border-red-100' },
};

export function MyListingsSection({ title = 'My Listings', subtitle = "Propclop screens every buyer inquiry on your behalf before anything reaches you.", buttonLabel = '+ List My Home' }: { title?: string; subtitle?: string; buttonLabel?: string }) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [leadCounts, setLeadCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  // null = closed, 'new' = create form, a Property = editing that listing.
  const [formFor, setFormFor] = useState<Property | 'new' | null>(null);

  function load() {
    propertiesApi.getProperties().then(async (props) => {
      setProperties(props);
      const counts = await Promise.all(props.map((p) => getOwnerLeadCount(p.id).catch(() => 0)));
      setLeadCounts(Object.fromEntries(props.map((p, i) => [p.id, counts[i]])));
    }).finally(() => setLoading(false));
  }
  useEffect(load, []);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // Status and visibility aren't "material" edits, so they don't send a verified listing back to review.
  // There's deliberately no delete: removing a row would cascade away every inquiry propclop logged for it.
  async function updateListing(p: Property, changes: Partial<Property>) {
    setBusyId(p.id);
    setActionError('');
    try {
      const updated = await propertiesApi.updateProperty(p.id, changes);
      setProperties((list) => list.map((x) => (x.id === p.id ? { ...x, ...updated } : x)));
    } catch (err: any) {
      setActionError(err.message || 'Could not update this listing');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h2>
          <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
        </div>
        <Button onClick={() => setFormFor('new')}>{buttonLabel}</Button>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : properties.length === 0 ? (
        <EmptyState title="No listings yet" subtitle="List a property and propclop will review it before it goes live." />
      ) : (
        <>
        {actionError && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{actionError}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((p) => {
            const v = VERIFICATION_COPY[p.verification_status];
            const closed = p.status !== 'available';
            const closedLabel = p.listing_type === 'rent' ? 'rented' : 'sold';
            const busy = busyId === p.id;
            return (
              <div key={p.id} className="card overflow-hidden">
                <div className="h-40 bg-gray-100 flex items-center justify-center">
                  {p.photo_urls?.[0] ? <img src={p.photo_urls[0]} alt={p.title} className="w-full h-full object-cover" /> : <PhotoPlaceholder />}
                </div>
                <div className="p-3 flex flex-col gap-2">
                  <p className="font-medium">{p.title}</p>
                  <p className="text-sm text-gray-500">{p.location}</p>
                  <p className="text-brand-900 font-semibold">{formatListingPrice(p.price, p.listing_type)}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {closed ? (
                      <span className="text-xs border rounded-full px-2.5 py-1 w-fit bg-gray-100 text-gray-700 border-gray-200 capitalize">{p.status}</span>
                    ) : (
                      <span className={`text-xs border rounded-full px-2.5 py-1 w-fit ${v.className}`}>{v.label}</span>
                    )}
                    {!closed && !p.is_public && (
                      <span className="text-xs border rounded-full px-2.5 py-1 w-fit bg-gray-100 text-gray-600 border-gray-200">Hidden from search</span>
                    )}
                  </div>
                  {p.verification_status === 'rejected' && p.verification_notes && (
                    <p className="text-xs text-red-600">{p.verification_notes}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    {leadCounts[p.id] ?? 0} inquir{(leadCounts[p.id] ?? 0) === 1 ? 'y' : 'ies'} received{closed ? '.' : ' — propclop is in touch with interested buyers on your behalf.'}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pt-2 mt-1 border-t border-gray-100 text-xs font-medium">
                    <button disabled={busy} onClick={() => setFormFor(p)} className={`hover:underline disabled:opacity-50 ${p.verification_status === 'rejected' ? 'text-red-700' : 'text-brand-900'}`}>
                      {p.verification_status === 'rejected' ? 'Fix and resubmit' : 'Edit'}
                    </button>
                    {closed ? (
                      <button disabled={busy} onClick={() => updateListing(p, { status: 'available' })} className="text-brand-900 hover:underline disabled:opacity-50">
                        Relist as available
                      </button>
                    ) : (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm(`Mark "${p.title}" as ${closedLabel}? It will be taken off propclop search.`)) {
                              updateListing(p, { status: p.listing_type === 'rent' ? 'rented' : 'sold' });
                            }
                          }}
                          className="text-brand-900 hover:underline disabled:opacity-50"
                        >
                          Mark as {closedLabel}
                        </button>
                        <button disabled={busy} onClick={() => updateListing(p, { is_public: !p.is_public })} className="text-gray-500 hover:text-gray-900 hover:underline disabled:opacity-50">
                          {p.is_public ? 'Hide from search' : 'Show in search'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </>
      )}

      {formFor && (
        <ListingFormModal
          variant="owner"
          existing={formFor === 'new' ? undefined : formFor}
          onClose={() => setFormFor(null)}
          onSaved={() => { setFormFor(null); load(); }}
        />
      )}
    </div>
  );
}
