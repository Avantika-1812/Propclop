import React from 'react';

const COLOR_MAP: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  stale: 'bg-yellow-100 text-yellow-700',
  closed: 'bg-gray-200 text-gray-600',
  buyer: 'bg-blue-100 text-blue-700',
  seller: 'bg-purple-100 text-purple-700',
  investor: 'bg-amber-100 text-amber-700',
  inquiry: 'bg-gray-100 text-gray-700',
  site_visit: 'bg-blue-100 text-blue-700',
  negotiation: 'bg-orange-100 text-orange-700',
  closing: 'bg-teal-100 text-teal-700',
  lost: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
  received: 'bg-green-100 text-green-700',
  verified: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  owner: 'bg-indigo-100 text-indigo-700',
  broker: 'bg-gray-100 text-gray-700',
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-yellow-100 text-yellow-700',
  qualified: 'bg-teal-100 text-teal-700',
};

export function Badge({ value }: { value: string }) {
  const classes = COLOR_MAP[value] || 'bg-gray-100 text-gray-700';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${classes}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
      {value.replace('_', ' ')}
    </span>
  );
}
