import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Link, useSearchParams } from 'react-router-dom';
import { RoleShell } from '../components/Layout/RoleShell';
import { SavedProperty } from '../types';
import * as savedApi from '../api/savedProperties';
import { EmptyState } from '../components/shared/EmptyState';
import { PhotoPlaceholder } from '../components/shared/PhotoPlaceholder';
import { Button } from '../components/shared/Button';
import { MyListingsSection } from '../components/property/MyListingsSection';
import { MyInquiriesSection } from '../components/buyer/MyInquiriesSection';
import { AffordabilityCalculator } from '../components/buyer/AffordabilityCalculator';
import { formatListingPrice } from '../lib/format';
import { CompareHomes } from '../components/buyer/CompareHomes';

const NAV = [{ to: '/search', label: 'Browse Listings' }];

function SavedHomesTab() {
  const [saved, setSaved] = useState<SavedProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  function toggleCompare(id: string) {
    setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length < 3 ? [...ids, id] : ids));
  }

  function load() {
    savedApi.getSavedProperties().then(setSaved).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleRemove(propertyId: string) {
    await savedApi.unsaveProperty(propertyId);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-2 mb-6">
        <h2 className="text-xl font-bold text-gray-900 tracking-tight">Saved Homes</h2>
        <div className="flex items-center gap-2">
          {compareIds.length >= 2 && !comparing && (
            <Button onClick={() => setComparing(true)}>Compare {compareIds.length} homes</Button>
          )}
          <Link to="/search"><Button variant="secondary">Browse more listings</Button></Link>
        </div>
      </div>
      {saved.filter((s) => s.property).length >= 2 && compareIds.length < 2 && (
        <p className="text-sm text-gray-500 -mt-3 mb-5">Tick up to 3 homes to compare them side by side.</p>
      )}
      {comparing && compareIds.length >= 2 && (
        <CompareHomes
          homes={compareIds.map((id) => saved.find((s) => s.property?.id === id)?.property).filter((p): p is NonNullable<typeof p> => !!p)}
          onClose={() => setComparing(false)}
        />
      )}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : saved.length === 0 ? (
        <EmptyState title="No saved homes yet" subtitle="Browse listings and save the ones you like to see them here." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {saved.map((s) => !s.property ? (
            // Sold, rented or taken down: the listing is no longer public, so tell the buyer rather than silently dropping it.
            <div key={s.id} className="flex flex-col">
              <div className="aspect-[4/3] bg-gray-50 border border-dashed border-gray-200 rounded-md mb-3 flex items-center justify-center text-center px-6">
                <p className="text-sm text-gray-500">This home is no longer listed — it may have been sold or rented.</p>
              </div>
              <button onClick={() => handleRemove(s.property_id)} className="text-xs text-gray-400 hover:text-red-600 underline w-fit">
                Remove from saved
              </button>
            </div>
          ) : (
            <div key={s.id} className="group">
              <Link to={`/listing/${s.property.id}`} className="block">
                <div className="aspect-[4/3] bg-gray-100 rounded-md overflow-hidden mb-3">
                  {s.property.photo_urls?.[0] ? (
                    <img src={s.property.photo_urls[0]} alt={s.property.title} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300" />
                  ) : (
                    <PhotoPlaceholder />
                  )}
                </div>
                <p className="font-serif text-lg font-medium text-gray-900">{formatListingPrice(s.property.price, s.property.listing_type)}</p>
                <p className="text-sm text-gray-500">{s.property.location || s.property.title}</p>
              </Link>
              <div className="flex items-center justify-between mt-2">
                <label className="flex items-center gap-1.5 text-xs text-gray-600">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(s.property.id)}
                    disabled={!compareIds.includes(s.property.id) && compareIds.length >= 3}
                    onChange={() => toggleCompare(s.property!.id)}
                  />
                  Compare
                </label>
                <button onClick={() => { setCompareIds((ids) => ids.filter((x) => x !== s.property!.id)); handleRemove(s.property!.id); }} className="text-xs text-gray-400 hover:text-red-600 underline">
                  Remove from saved
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TABS = [
  { key: 'saved', label: 'Saved Homes' },
  { key: 'listings', label: 'My Listings' },
  { key: 'inquiries', label: 'My Inquiries' },
  { key: 'afford', label: 'Affordability Check' },
] as const;
type TabKey = typeof TABS[number]['key'];

export function BuyerSavedPage() {
  useDocumentTitle('My Homes');
  const [params, setParams] = useSearchParams();
  // The active tab lives in the URL so links like "/?tab=afford" open it directly and Back works.
  const requested = params.get('tab');
  const tab: TabKey = TABS.some((t) => t.key === requested) ? (requested as TabKey) : 'saved';
  const setTab = (next: TabKey) => setParams(next === 'saved' ? {} : { tab: next });

  return (
    <RoleShell navItems={NAV}>
      <div className="flex items-center gap-1 mb-6 bg-gray-100 rounded-md p-1 w-fit flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-1.5 rounded text-sm font-semibold transition-colors whitespace-nowrap ${tab === t.key ? 'bg-white text-brand-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'saved' && <SavedHomesTab />}
      {tab === 'listings' && (
        <MyListingsSection
          title="My Listings"
          subtitle="Have a property to sell or rent out? List it here — propclop screens every buyer inquiry on your behalf before anything reaches you."
          buttonLabel="+ List a Property"
        />
      )}
      {tab === 'inquiries' && <MyInquiriesSection />}
      {tab === 'afford' && <AffordabilityCalculator />}
    </RoleShell>
  );
}
