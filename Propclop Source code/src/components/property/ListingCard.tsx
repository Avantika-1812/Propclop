import React from 'react';
import { Link } from 'react-router-dom';
import { PublicProperty } from '../../types';
import { formatListingPrice } from '../../lib/format';
import { PhotoPlaceholder } from '../shared/PhotoPlaceholder';

type CardProperty = Pick<
  PublicProperty,
  'id' | 'title' | 'price' | 'listing_type' | 'location' | 'photo_urls' | 'bedrooms' | 'bathrooms' | 'area_sqft' | 'boosted_until' | 'is_new_development'
>;

export function isFeatured(p: Pick<PublicProperty, 'boosted_until'>, now = Date.now()): boolean {
  return !!p.boosted_until && new Date(p.boosted_until).getTime() > now;
}

export function listingFacts(p: Pick<PublicProperty, 'bedrooms' | 'bathrooms' | 'area_sqft'>): string {
  return [
    p.bedrooms ? `${p.bedrooms} bd` : null,
    p.bathrooms ? `${p.bathrooms} ba` : null,
    p.area_sqft ? `${p.area_sqft.toLocaleString('en-IN')} sqft` : null,
  ].filter(Boolean).join(' · ');
}

// The one public listing card used across search, the homepage, broker profiles and "similar homes",
// so badges, price format and details always match.
export function ListingCard({ property: p, compact = false }: { property: CardProperty; compact?: boolean }) {
  const facts = listingFacts(p);
  return (
    <Link to={`/listing/${p.id}`} className="group block">
      <div className={`relative ${compact ? 'aspect-[4/3]' : 'aspect-[4/3]'} bg-gray-100 rounded-md overflow-hidden mb-3`}>
        {!compact && (
          <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-1.5">
            <span className="bg-white/90 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">✓ Verified</span>
            {isFeatured(p) && <span className="bg-white/90 text-brand-900 text-xs font-semibold px-2 py-1 rounded-full">Featured</span>}
            {p.is_new_development && <span className="bg-white/90 text-accent-600 text-xs font-semibold px-2 py-1 rounded-full">New Development</span>}
          </div>
        )}
        {p.photo_urls?.[0] ? (
          <img
            src={p.photo_urls[0]}
            alt={p.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <PhotoPlaceholder />
        )}
      </div>
      <p className="font-serif text-lg font-medium text-gray-900">{formatListingPrice(p.price, p.listing_type)}</p>
      {facts && <p className="text-sm text-gray-700">{facts}</p>}
      <p className="text-sm text-gray-500">{p.location || p.title}</p>
    </Link>
  );
}
