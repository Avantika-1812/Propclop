import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lead } from '../../types';
import * as leadsApi from '../../api/leads';
import { Badge } from '../shared/Badge';
import { EmptyState } from '../shared/EmptyState';

const STATUS_COPY: Record<string, string> = {
  new: 'Received — propclop is reviewing your inquiry',
  contacted: 'Propclop has reached out about this',
  qualified: 'Qualified — you’ll be connected with the seller shortly',
  closed: 'Closed',
};

export function MyInquiriesSection() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    leadsApi.getMyLeads().then(setLeads).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">My Inquiries</h2>
      <p className="text-sm text-gray-500 mb-6">Homes you've asked about, and where things stand.</p>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : leads.length === 0 ? (
        <EmptyState title="No inquiries yet" subtitle="When you message about a listing, it'll show up here with its status." />
      ) : (
        <div className="card divide-y">
          {leads.map((l) => (
            <div key={l.id} className="p-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {l.property ? (
                    <Link to={`/listing/${l.property.id}`} className="font-medium hover:underline">{l.property.title}</Link>
                  ) : (
                    <p className="font-medium text-gray-500">Listing no longer available</p>
                  )}
                  <Badge value={l.status} />
                </div>
                {l.property?.location && <p className="text-sm text-gray-500">{l.property.location}</p>}
                <p className="text-xs text-gray-400 mt-1">{STATUS_COPY[l.status]} · {new Date(l.created_at).toLocaleDateString('en-IN')}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
