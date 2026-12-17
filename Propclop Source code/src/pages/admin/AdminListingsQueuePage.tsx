import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { RoleShell } from '../../components/Layout/RoleShell';
import { ADMIN_NAV } from './AdminDashboardPage';
import * as adminApi from '../../api/admin';
import { AdminProperty } from '../../api/admin';
import { Button } from '../../components/shared/Button';
import { TextArea } from '../../components/shared/Input';
import { Badge } from '../../components/shared/Badge';
import { EmptyState } from '../../components/shared/EmptyState';
import { PhotoPlaceholder } from '../../components/shared/PhotoPlaceholder';
import { formatListingPrice } from '../../lib/format';
import { waitingTime } from '../../lib/leads';
import { telLink, whatsappLink } from '../../lib/phone';
import * as reportsApi from '../../api/listingReports';
import { ListingReport, REASON_LABEL } from '../../api/listingReports';

function ListingFacts({ p }: { p: AdminProperty }) {
  const facts = [
    p.listing_type === 'rent' ? 'For rent' : 'For sale',
    p.property_type,
    p.bedrooms ? `${p.bedrooms} bd` : null,
    p.bathrooms ? `${p.bathrooms} ba` : null,
    p.area_sqft ? `${p.area_sqft.toLocaleString('en-IN')} sqft` : null,
    p.is_new_development ? 'New development' : null,
  ].filter(Boolean);
  return <p className="text-sm text-gray-600 capitalize">{facts.join(' · ')}</p>;
}

export function AdminListingsQueuePage() {
  const [pending, setPending] = useState<AdminProperty[]>([]);
  const [reviewed, setReviewed] = useState<AdminProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState('');
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [reportsAvailable, setReportsAvailable] = useState(true);
  useDocumentTitle(pending.length ? `(${pending.length}) Listings Queue` : 'Listings Queue');

  function load() {
    // Reports need supabase/phase16; until then the section simply stays hidden.
    reportsApi.getOpenReports().then((r) => { setReports(r); setReportsAvailable(true); }).catch(() => setReportsAvailable(false));
    Promise.all([adminApi.getPendingProperties(), adminApi.getRecentlyReviewedProperties()])
      .then(([p, r]) => {
        setPending(p);
        setReviewed(r);
        setLoadError('');
      })
      .catch(() => setLoadError('Could not load the queue. Refresh to try again.'))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleDecision(id: string, status: 'verified' | 'rejected') {
    const note = (notes[id] || '').trim();
    // The submitter only sees this note, so a rejection without one leaves them guessing.
    if (status === 'rejected' && !note) {
      setErrors({ ...errors, [id]: 'Add a note explaining what to fix — the submitter sees it.' });
      return;
    }
    setBusyId(id);
    setErrors({ ...errors, [id]: '' });
    try {
      await adminApi.setVerificationStatus(id, status, note || undefined);
      load();
    } catch (err: any) {
      setErrors({ ...errors, [id]: err.message || 'Could not save this decision.' });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReport(report: ListingReport, takeDown: boolean) {
    setBusyId(report.id);
    setErrors({ ...errors, [report.id]: '' });
    try {
      if (takeDown) {
        const note = `Taken down after a user report (${REASON_LABEL[report.reason].toLowerCase()}). Edit the listing to fix it and resubmit.`;
        await adminApi.setVerificationStatus(report.property_id, 'rejected', note);
      }
      // Resolve every open report on the same listing in one go.
      await Promise.all(reports.filter((r) => r.property_id === report.property_id).map((r) => reportsApi.resolveReport(r.id)));
      load();
    } catch (err: any) {
      setErrors({ ...errors, [report.id]: err.message || 'Could not update this report.' });
    } finally {
      setBusyId(null);
    }
  }

  // One row per reported listing, newest reason first, with a count of how many people flagged it.
  const reportedListings = Object.values(
    reports.reduce<Record<string, { first: ListingReport; all: ListingReport[] }>>((acc, r) => {
      (acc[r.property_id] ||= { first: r, all: [] }).all.push(r);
      return acc;
    }, {})
  );

  return (
    <RoleShell navItems={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-1">Listings Queue</h1>
      <p className="text-sm text-gray-500 mb-6">Public listings waiting to go live, oldest first. Private CRM listings don't need review until a broker makes them public.</p>

      {loadError && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{loadError}</p>}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <>
          {reportsAvailable && reportedListings.length > 0 && (
            <section className="mb-10" aria-labelledby="reports-heading">
              <h2 id="reports-heading" className="font-semibold text-gray-900 mb-3">Reported by users ({reportedListings.length})</h2>
              <div className="card divide-y">
                {reportedListings.map(({ first, all }) => (
                  <div key={first.property_id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900">
                        {first.property ? <Link to={`/listing/${first.property.id}`} className="hover:underline">{first.property.title}</Link> : 'Listing'}
                        <span className="text-xs text-gray-500 font-normal"> · {all.length} report{all.length === 1 ? '' : 's'}</span>
                      </p>
                      <ul className="mt-1 space-y-1">
                        {all.map((r) => (
                          <li key={r.id} className="text-sm text-gray-700">
                            <span className={r.reason === 'suspected_fraud' ? 'text-red-700 font-semibold' : 'font-medium'}>{REASON_LABEL[r.reason]}</span>
                            {r.details && <span className="text-gray-500"> — “{r.details}”</span>}
                            <span className="text-xs text-gray-400"> · {(() => { const w = waitingTime(r.created_at).label; return w === 'just now' ? w : `${w} ago`; })()}</span>
                          </li>
                        ))}
                      </ul>
                      {errors[first.id] && <p role="alert" className="text-xs text-red-600 mt-1">{errors[first.id]}</p>}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button onClick={() => handleReport(first, true)} disabled={busyId === first.id}>Take it down</Button>
                      <Button variant="secondary" onClick={() => handleReport(first, false)} disabled={busyId === first.id}>Listing is fine</Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <h2 className="font-semibold text-gray-900 mb-3">Waiting for review ({pending.length})</h2>
          {pending.length === 0 ? (
            <EmptyState title="Nothing waiting" subtitle="New broker and owner listings will show up here for review." />
          ) : (
            <div className="flex flex-col gap-4 mb-10">
              {pending.map((p) => {
                const wait = waitingTime(p.updated_at);
                const lister = p.lister;
                return (
                  <div key={p.id} className="card p-4 flex flex-col lg:flex-row gap-4">
                    <div className="w-full lg:w-56 shrink-0">
                      <div className="h-36 bg-gray-100 rounded-md overflow-hidden">
                        {p.photo_urls?.[0] ? <img src={p.photo_urls[0]} alt={p.title} className="w-full h-full object-cover" /> : <PhotoPlaceholder />}
                      </div>
                      {p.photo_urls?.length > 1 && (
                        <div className="flex gap-1 mt-1 overflow-x-auto">
                          {p.photo_urls.slice(1).map((url, i) => (
                            <a key={`${i}-${url}`} href={url} target="_blank" rel="noopener noreferrer" className="w-12 h-10 shrink-0 rounded overflow-hidden bg-gray-100">
                              <img src={url} alt={`${p.title} photo ${i + 2}`} className="w-full h-full object-cover" />
                            </a>
                          ))}
                        </div>
                      )}
                      {!p.photo_urls?.length && <p className="text-xs text-yellow-700 mt-1">No photos submitted</p>}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <p className="font-semibold text-gray-900">{p.title}</p>
                        <Badge value={p.listing_source} />
                        <span className={`text-xs font-semibold border rounded-full px-2 py-0.5 ${wait.urgency === 'overdue' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>
                          Waiting {wait.label}
                        </span>
                      </div>
                      <p className="font-serif text-lg text-gray-900">{formatListingPrice(p.price, p.listing_type)}</p>
                      <ListingFacts p={p} />
                      <p className="text-sm text-gray-500">{p.location || 'No location given'}</p>
                      {p.description && <p className="text-sm text-gray-600 mt-2 whitespace-pre-line line-clamp-4">{p.description}</p>}
                      {p.amenities && <p className="text-xs text-gray-500 mt-1">Amenities: {p.amenities}</p>}
                      {lister && (
                        <p className="text-sm text-gray-700 mt-2">
                          Submitted by {lister.business_name || lister.name} <span className="text-gray-400">({lister.role})</span>
                          {lister.phone && (
                            <>
                              {' · '}
                              <a href={telLink(lister.phone)} className="font-semibold text-brand-900 hover:underline">Call</a>
                              {' · '}
                              <a href={whatsappLink(lister.phone, `Hi ${lister.name.split(' ')[0]}, this is propclop about your listing "${p.title}".`)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-900 hover:underline">WhatsApp</a>
                            </>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="w-full lg:w-64 flex flex-col gap-2">
                      <TextArea
                        aria-label={`Review notes for ${p.title}`}
                        placeholder="Notes — required to reject; the submitter sees them"
                        value={notes[p.id] || ''}
                        onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })}
                        className="text-sm"
                      />
                      {errors[p.id] && <p role="alert" className="text-xs text-red-600">{errors[p.id]}</p>}
                      <div className="flex gap-2">
                        <Button onClick={() => handleDecision(p.id, 'verified')} disabled={busyId === p.id} className="flex-1">Verify</Button>
                        <Button variant="secondary" onClick={() => handleDecision(p.id, 'rejected')} disabled={busyId === p.id} className="flex-1">Reject</Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h2 className="font-semibold text-gray-900 mb-3">Recently reviewed</h2>
          <div className="card divide-y">
            {reviewed.map((p) => (
              <div key={p.id} className="p-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="font-medium text-sm">
                    {p.verification_status === 'verified' && p.is_public && p.status === 'available'
                      ? <Link to={`/listing/${p.id}`} className="hover:underline">{p.title}</Link>
                      : p.title}
                  </p>
                  <p className="text-xs text-gray-500">{formatListingPrice(p.price, p.listing_type)} · {p.location}</p>
                  {p.verification_status === 'rejected' && p.verification_notes && (
                    <p className="text-xs text-red-600 mt-0.5">“{p.verification_notes}”</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Badge value={p.listing_source} />
                  <Badge value={p.verification_status} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </RoleShell>
  );
}
