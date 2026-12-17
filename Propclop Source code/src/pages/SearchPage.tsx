import React, { useEffect, useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { ListingCard } from '../components/property/ListingCard';
import { SiteFooter } from '../components/Layout/SiteFooter';
import { Link, useSearchParams } from 'react-router-dom';
import * as propertiesApi from '../api/properties';
import { PublicProperty } from '../types';
import { Input, Select } from '../components/shared/Input';
import { EmptyState } from '../components/shared/EmptyState';
import { PhotoPlaceholder } from '../components/shared/PhotoPlaceholder';
import { useAuth } from '../context/AuthContext';
import { formatListingPrice } from '../lib/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BUDGETS, locationSuggestions, parseBudget, SortKey } from '../lib/search';
import { loadRecent } from '../lib/recentlyViewed';
import { ListingGridSkeleton } from '../components/property/ListingCardSkeleton';

export function SearchPage() {
  const { session, logout } = useAuth();
  // The URL is the source of truth for applied filters, so Back from a listing restores
  // the exact search, and a search can be shared as a link.
  const [params, setParams] = useSearchParams();
  const appliedLocation = params.get('location') || '';
  const appliedType = params.get('type') || '';
  const appliedBeds = params.get('beds') || '';
  const intent: 'buy' | 'rent' = params.get('listingType') === 'rent' ? 'rent' : 'buy';
  const budget = BUDGETS[intent].some((b) => b.value === params.get('budget')) ? params.get('budget')! : '';
  const sortParam = params.get('sort') as SortKey | null;
  const sort: SortKey = sortParam && ['recommended', 'price_asc', 'price_desc', 'newest'].includes(sortParam) ? sortParam : 'recommended';
  const featuredOnly = params.get('featured') === 'true';
  const newDevelopmentOnly = params.get('newDevelopment') === 'true';

  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [recent] = useState(loadRecent);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    propertiesApi.getLiveLocations().then((locs) => setSuggestions(locationSuggestions(locs))).catch(() => {});
  }, []);
  // Text/select inputs are drafts until the user presses Search.
  const [location, setLocation] = useState(appliedLocation);
  const [propertyType, setPropertyType] = useState(appliedType);
  const [bedrooms, setBedrooms] = useState(appliedBeds);

  useDocumentTitle(
    featuredOnly ? 'Featured homes' : newDevelopmentOnly ? 'New developments' : intent === 'rent' ? 'Homes for rent' : 'Homes for sale'
  );

  // Keep the form in step when the URL changes underneath it (Back/Forward, header links).
  useEffect(() => {
    setLocation(appliedLocation);
    setPropertyType(appliedType);
    setBedrooms(appliedBeds);
  }, [appliedLocation, appliedType, appliedBeds]);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const filters = {
    location: appliedLocation || undefined,
    propertyType: appliedType || undefined,
    bedrooms: appliedBeds ? Number(appliedBeds) : undefined,
    listingType: featuredOnly ? undefined : (intent === 'buy' ? 'sale' : 'rent') as 'sale' | 'rent',
    newDevelopmentOnly: newDevelopmentOnly || undefined,
    featuredOnly: featuredOnly || undefined,
    ...parseBudget(budget),
  };

  // Filters and sort are applied by the database, a page at a time; any change starts again from page one.
  useEffect(() => {
    let stale = false;
    setLoading(true);
    setError('');
    propertiesApi
      .searchPublicProperties(filters, sort, 0)
      .then((result) => {
        if (stale) return; // a newer search has started; drop this response
        setProperties(result.items);
        setTotal(result.total);
        setHasMore(result.hasMore);
        setPage(0);
      })
      .catch(() => { if (!stale) setError('Could not load listings right now. Please try again shortly.'); })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [appliedLocation, appliedType, appliedBeds, intent, budget, sort, featuredOnly, newDevelopmentOnly, retryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function loadMore() {
    setLoadingMore(true);
    try {
      const result = await propertiesApi.searchPublicProperties(filters, sort, page + 1);
      setProperties((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...result.items.filter((p) => !seen.has(p.id))];
      });
      setHasMore(result.hasMore);
      setPage(page + 1);
    } catch {
      setError('Could not load more listings. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  }

  function updateParams(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParams({ location: location.trim(), type: propertyType, beds: bedrooms });
  }

  function handleIntentChange(next: 'buy' | 'rent') {
    // Sale and rent budgets live on different scales — a ₹50 L cap means nothing for rentals.
    updateParams({ listingType: next === 'rent' ? 'rent' : '', budget: '' });
  }

  function handleBudgetChange(next: string) {
    updateParams({ budget: next });
  }

  function setSort(next: SortKey) {
    updateParams({ sort: next === 'recommended' ? '' : next });
  }

  const hasFilters = !!(budget || appliedType || appliedBeds || appliedLocation);

  return (
    <div className="min-h-screen bg-white">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        {session ? (
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">My Account</Link>
            <button onClick={logout} className="text-sm font-medium text-gray-400 hover:text-red-600 transition-colors">Logout</button>
          </div>
        ) : (
          <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">Log in</Link>
        )}
      </header>
      <main id="main">

      <section className="bg-gray-50 border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center">
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-gray-900 mb-3 tracking-tight">Find your place</h1>
          <p className="text-gray-500 mb-6">
            {featuredOnly
              ? 'Featured listings — boosted by their broker or owner for extra visibility.'
              : newDevelopmentOnly
              ? 'New developments — builder-fresh listings, verified before they go live.'
              : 'Browse verified homes for sale or rent on propclop.'}
          </p>

          <div className="flex items-center justify-center gap-1 mb-4">
            {(['buy', 'rent'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleIntentChange(tab)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors border ${
                  intent === tab ? 'bg-brand-900 text-white border-brand-900' : 'text-gray-600 border-gray-300 hover:border-gray-400'
                }`}
              >
                {tab === 'buy' ? 'Buy' : 'Rent'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch} className="max-w-3xl mx-auto bg-white border border-gray-300 rounded-lg p-3 flex flex-col sm:flex-row gap-2">
            <Input
              aria-label="Location"
              placeholder="City, neighborhood, or address"
              list="location-suggestions"
              autoComplete="off"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="flex-1 border-0 focus:ring-0"
            />
            <Select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="border-0 sm:border-l sm:border-gray-200 sm:rounded-none">
              <option value="">Any type</option>
              <option value="apartment">Apartment</option>
              <option value="villa">Villa</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
              <option value="other">Other</option>
            </Select>
            <Select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="border-0 sm:border-l sm:border-gray-200 sm:rounded-none">
              <option value="">Any beds</option>
              <option value="1">1+ bed</option>
              <option value="2">2+ beds</option>
              <option value="3">3+ beds</option>
              <option value="4">4+ beds</option>
            </Select>
            <button type="submit" className="bg-brand-900 text-white px-6 py-2.5 rounded-md font-semibold text-sm hover:bg-brand-800 transition-colors">
              Search
            </button>
          </form>
          <datalist id="location-suggestions">
            {suggestions.map((loc) => <option key={loc} value={loc} />)}
          </datalist>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10" aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="text-sm font-semibold text-gray-900 mb-3">Recently viewed</h2>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {recent.map((r) => (
              <Link key={r.id} to={`/listing/${r.id}`} className="group w-44 shrink-0">
                <div className="aspect-[4/3] bg-gray-100 rounded-md overflow-hidden mb-2">
                  {r.photo ? <img src={r.photo} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300" /> : <PhotoPlaceholder />}
                </div>
                <p className="text-sm font-semibold text-gray-900">{formatListingPrice(r.price, r.listing_type)}</p>
                <p className="text-xs text-gray-500 truncate">{r.location || r.title}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <p className="text-sm text-gray-500" aria-live="polite">
            {loading ? 'Searching…' : `${total} home${total === 1 ? '' : 's'} found`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!featuredOnly && (
              <select
                aria-label="Budget"
                value={budget}
                onChange={(e) => handleBudgetChange(e.target.value)}
                className="text-sm border border-gray-300 rounded-full px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:border-brand-900"
              >
                <option value="">Any budget</option>
                {BUDGETS[intent].map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            )}
            <select
              aria-label="Sort listings"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="text-sm border border-gray-300 rounded-full px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:border-brand-900"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Sort: Price, low to high</option>
              <option value="price_desc">Sort: Price, high to low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <ListingGridSkeleton />
        ) : error ? (
          <div className="text-center py-16">
            <p className="text-red-600 mb-3">{error}</p>
            <button onClick={() => setRetryKey((k) => k + 1)} className="text-sm font-semibold text-brand-900 underline">Try again</button>
          </div>
        ) : properties.length === 0 ? (
          <div>
            <EmptyState
              title={hasFilters ? 'No homes match these filters' : 'No listings here yet'}
              subtitle={hasFilters ? 'Try widening your budget or clearing a filter — new verified listings go live every week.' : 'New verified listings go live every week — check back soon.'}
            />
            {hasFilters && (
              <div className="text-center -mt-4">
                <button
                  onClick={() => updateParams({ location: '', type: '', beds: '', budget: '' })}
                  className="text-sm font-semibold text-brand-900 underline"
                >
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((p) => <ListingCard key={p.id} property={p} />)}
            </div>
            {hasMore && (
              <div className="text-center mt-10">
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="border border-gray-300 rounded-full px-6 py-2.5 text-sm font-semibold text-gray-800 hover:border-brand-900 transition-colors disabled:opacity-50"
                >
                  {loadingMore ? 'Loading…' : `Show more homes (${properties.length} of ${total})`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}
