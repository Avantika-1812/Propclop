
export function formatPrice(amount: number): string {
  // Round first, then pick the unit, so ₹99,99,999 reads "₹1 Cr" rather than "₹100 L".
  if (Number((amount / 1_00_000).toFixed(2)) >= 100) return `₹${trim(amount / 1_00_00_000)} Cr`;
  if (amount >= 1_00_000) return `₹${trim(amount / 1_00_000)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}

function trim(n: number): string {
  return Number(n.toFixed(2)).toString();
}

export function formatListingPrice(amount: number, listingType: 'sale' | 'rent'): string {
  return listingType === 'rent' ? `${formatPrice(amount)}/mo` : formatPrice(amount);
}

// "Listed today", "Listed 5 days ago", "Listed 3 weeks ago", then the date itself.
// Freshness matters to buyers: stale listings are the most common complaint about property portals.
export function listedAgo(createdAt: string, now: number = Date.now()): string {
  const created = new Date(createdAt);
  const days = Math.floor((now - created.getTime()) / 86_400_000);
  if (days <= 0) return 'Listed today';
  if (days === 1) return 'Listed yesterday';
  if (days < 14) return `Listed ${days} days ago`;
  if (days < 60) return `Listed ${Math.floor(days / 7)} weeks ago`;
  return `Listed on ${created.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}
