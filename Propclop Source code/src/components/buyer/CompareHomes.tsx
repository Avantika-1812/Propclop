import React from 'react';
import { Link } from 'react-router-dom';
import { PublicProperty } from '../../types';
import { formatListingPrice } from '../../lib/format';
import { estimateEmi } from '../../lib/finance';

type Row = { label: string; value: (p: PublicProperty) => string; best?: 'low' | 'high'; metric?: (p: PublicProperty) => number | null };

const ROWS: Row[] = [
  { label: 'Price', value: (p) => formatListingPrice(p.price, p.listing_type), best: 'low', metric: (p) => p.price },
  {
    label: 'Price / sqft',
    value: (p) => (p.area_sqft && p.listing_type === 'sale' ? `₹${Math.round(p.price / p.area_sqft).toLocaleString('en-IN')}` : '—'),
    best: 'low',
    metric: (p) => (p.area_sqft && p.listing_type === 'sale' ? p.price / p.area_sqft : null),
  },
  {
    label: 'Est. EMI',
    value: (p) => (p.listing_type === 'sale' ? `₹${estimateEmi(p.price).toLocaleString('en-IN')}/mo` : '—'),
  },
  { label: 'Area', value: (p) => (p.area_sqft ? `${p.area_sqft.toLocaleString('en-IN')} sqft` : '—'), best: 'high', metric: (p) => p.area_sqft ?? null },
  { label: 'Bedrooms', value: (p) => (p.bedrooms ? String(p.bedrooms) : '—'), best: 'high', metric: (p) => p.bedrooms ?? null },
  { label: 'Bathrooms', value: (p) => (p.bathrooms ? String(p.bathrooms) : '—'), best: 'high', metric: (p) => p.bathrooms ?? null },
  { label: 'Type', value: (p) => p.property_type.charAt(0).toUpperCase() + p.property_type.slice(1) },
  { label: 'Location', value: (p) => p.location || '—' },
  { label: 'Listed by', value: (p) => (p.listing_source === 'owner' ? 'Owner (via propclop)' : p.broker?.business_name || p.broker?.name || 'Broker') },
  { label: 'Amenities', value: (p) => p.amenities || '—' },
];

// Index of the "best" value in a row, only when the homes actually differ on it.
function bestIndex(row: Row, homes: PublicProperty[]): number | null {
  if (!row.best || !row.metric) return null;
  // A sale price and a monthly rent aren't comparable, so don't crown a "cheapest".
  if (row.label === 'Price' && new Set(homes.map((h) => h.listing_type)).size > 1) return null;
  const values = homes.map(row.metric);
  const present = values.filter((v): v is number => v !== null);
  if (present.length < 2 || new Set(present).size < 2) return null;
  const target = row.best === 'low' ? Math.min(...present) : Math.max(...present);
  return values.indexOf(target);
}

export function CompareHomes({ homes, onClose }: { homes: PublicProperty[]; onClose: () => void }) {
  return (
    <div className="card p-4 sm:p-5 mb-8">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Comparing {homes.length} homes</h3>
        <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-900">Close</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[520px] table-fixed">
          <thead>
            <tr>
              <th className="w-28" />
              {homes.map((p) => (
                <th key={p.id} scope="col" className="text-left align-top p-2 font-normal">
                  <Link to={`/listing/${p.id}`} className="block group">
                    <div className="aspect-[4/3] w-full max-w-[200px] bg-gray-100 rounded overflow-hidden mb-2">
                      {p.photo_urls?.[0] && <img src={p.photo_urls[0]} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <span className="font-semibold text-gray-900 group-hover:underline">{p.title}</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => {
              const best = bestIndex(row, homes);
              return (
                <tr key={row.label} className="border-t border-gray-100">
                  <th scope="row" className="text-left text-gray-500 font-medium p-2 align-top">{row.label}</th>
                  {homes.map((p, i) => (
                    <td key={p.id} className={`p-2 align-top ${i === best ? 'text-green-700 font-semibold' : 'text-gray-800'}`}>
                      {row.value(p)}
                      {i === best && <span className="sr-only"> (best)</span>}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-gray-400 mt-3">Green marks the best value in each row. EMI assumes 20% down at 8.5% over 20 years — adjust it on each listing page. {homes.some((h) => h.listing_type === 'sale') && homes.some((h) => h.listing_type === 'rent') ? 'You are comparing a sale and a rental, so prices aren\'t directly comparable.' : ''}</p>
    </div>
  );
}
