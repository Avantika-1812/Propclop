import React from 'react';

// Placeholder shaped like a listing card, so the grid doesn't jump when results arrive.
export function ListingCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse">
      <div className="aspect-[4/3] bg-gray-100 rounded-md mb-3" />
      <div className="h-5 bg-gray-100 rounded w-24 mb-2" />
      <div className="h-4 bg-gray-100 rounded w-36 mb-1.5" />
      <div className="h-4 bg-gray-100 rounded w-28" />
    </div>
  );
}

export function ListingGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Loading listings">
      {Array.from({ length: count }, (_, i) => <ListingCardSkeleton key={i} />)}
    </div>
  );
}
