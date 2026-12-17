import React, { useEffect, useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { ListingCard } from '../components/property/ListingCard';
import { Link, useParams } from 'react-router-dom';
import * as propertiesApi from '../api/properties';
import { PublicProperty } from '../types';
import { EmptyState } from '../components/shared/EmptyState';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { telLink, whatsappLink } from '../lib/phone';
import { locationSuggestions } from '../lib/search';

export function AgentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [broker, setBroker] = useState<{ name: string; business_name: string | null; phone: string | null; rera_number?: string | null } | null>(null);
  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useDocumentTitle(loading ? null : broker ? broker.business_name || broker.name : 'Agent unavailable');

  useEffect(() => {
    if (!id) return;
    Promise.all([propertiesApi.getPublicBrokerProfile(id), propertiesApi.getPublicProperties({ brokerId: id })])
      .then(([brokerData, listings]) => {
        setBroker(brokerData);
        setProperties(listings);
      })
      .catch(() => setError('This agent profile is not available.'))
      .finally(() => setLoading(false));
  }, [id]);

  // "4 for sale · 2 for rent · Mumbai, Pune" — a quick sense of what and where this broker sells.
  const forSale = properties.filter((p) => p.listing_type === 'sale').length;
  const forRent = properties.length - forSale;
  const cities = locationSuggestions(properties.map((p) => p.location)).filter((l) => !l.includes(','));
  const summary = [
    forSale ? `${forSale} for sale` : null,
    forRent ? `${forRent} for rent` : null,
    cities.length ? cities.slice(0, 4).join(', ') + (cities.length > 4 ? ` +${cities.length - 4} more` : '') : null,
  ].filter(Boolean).join(' · ');

  const whatsappUrl = broker?.phone
    ? whatsappLink(broker.phone, `Hi ${broker.name}, I found your profile on propclop and would like to get in touch.`)
    : null;

  return (
    <div className="min-h-screen bg-white">
      <header className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <Link to="/search" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">Browse all listings</Link>
      </header>
      <main id="main">

      {loading ? (
        <p className="text-center text-gray-500 py-20">Loading profile...</p>
      ) : error || !broker ? (
        <p className="text-center text-gray-500 py-20">{error || 'Agent not found.'}</p>
      ) : (
        <>
          <section className="bg-gray-50 border-b border-gray-100">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14 flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="w-20 h-20 rounded-full bg-brand-900 text-white flex items-center justify-center font-serif text-3xl font-medium shrink-0">
                {(broker.business_name || broker.name).charAt(0).toUpperCase()}
              </div>
              <div className="flex-1">
                <h1 className="font-serif text-3xl font-medium text-gray-900 mb-1">{broker.business_name || broker.name}</h1>
                {broker.business_name && <p className="text-gray-500 mb-1">{broker.name}</p>}
                <p className="text-sm text-gray-500">{summary || 'Real estate broker on propclop'}</p>
                {broker.rera_number && (
                  <p className="text-sm text-gray-700 mt-1"><span className="text-gray-500">RERA reg. no.</span> <span className="font-medium">{broker.rera_number}</span></p>
                )}
              </div>
              <div className="flex flex-col sm:items-end gap-2">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-brand-900 text-white px-5 py-2.5 rounded-md font-semibold text-sm hover:bg-brand-800 transition-colors text-center"
                  >
                    Message on WhatsApp
                  </a>
                )}
                <div className="flex gap-2">
                  {broker.phone && (
                    <a href={telLink(broker.phone)} className="flex-1 sm:flex-none text-center border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-semibold text-sm hover:border-brand-900 transition-colors">
                      Call
                    </a>
                  )}
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${broker.business_name || broker.name} on propclop — ${window.location.href}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 sm:flex-none text-center border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-semibold text-sm hover:border-brand-900 transition-colors"
                  >
                    Share
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
            <h2 className="font-serif text-xl font-medium text-gray-900 mb-6">
              {properties.length > 0 ? `${properties.length} verified listing${properties.length === 1 ? '' : 's'}` : 'Listings'}
            </h2>
            {properties.length === 0 ? (
              <EmptyState title="No public listings yet" subtitle="Check back soon — this agent hasn't published any listings." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {properties.map((p) => <ListingCard key={p.id} property={p} />)}
              </div>
            )}
          </section>
        </>
      )}
      </main>
    </div>
  );
}
