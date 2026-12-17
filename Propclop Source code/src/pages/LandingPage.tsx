import React, { useEffect, useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { ListingCard } from '../components/property/ListingCard';
import { SiteFooter } from '../components/Layout/SiteFooter';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/shared/Button';
import { Input, Select } from '../components/shared/Input';
import { IconSearch } from '../components/shared/Icon';
import * as propertiesApi from '../api/properties';
import { PublicProperty } from '../types';

const FEATURES = [
  { title: 'Contacts', desc: 'Track every buyer, seller, and investor with notes and one-click WhatsApp links.' },
  { title: 'Deals Pipeline', desc: 'A visual Kanban board from inquiry to closing, with auto commission calc.' },
  { title: 'Finance Tracking', desc: 'Log payments, track pending vs received, never lose track of commission.' },
  { title: 'Properties', desc: 'Photo listings, side-by-side comparisons, ready to share with clients.' },
  { title: 'Team', desc: 'Assign deals to agents and track who is closing what.' },
  { title: 'Market Intelligence', desc: 'Price trends and insights generated from your own portfolio.' },
];

const SHOWCASE = [
  { img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80', city: 'Mumbai' },
  { img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80', city: 'Bengaluru' },
  { img: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80', city: 'Delhi NCR' },
  { img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80', city: 'Pune' },
];

export function LandingPage() {
  useDocumentTitle('Verified homes to buy and rent');
  const navigate = useNavigate();
  const [location, setLocation] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [intent, setIntent] = useState<'buy' | 'rent'>('buy');
  const [fresh, setFresh] = useState<PublicProperty[]>([]);

  // Real, live listings (Featured first) so the homepage shows actual homes, not just marketing.
  useEffect(() => {
    propertiesApi.getPublicProperties({ limit: 6 }).then(setFresh).catch(() => {});
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (propertyType) params.set('type', propertyType);
    params.set('listingType', intent === 'buy' ? 'sale' : 'rent');
    navigate(`/search?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between relative z-10 border-b border-gray-100">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <Logo />
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/search?listingType=sale" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">Buy</Link>
            <Link to="/search?listingType=rent" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">Rent</Link>
            <Link to="/signup?as=owner" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">Sell</Link>
            <Link to="/search?featured=true" className="text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">Featured</Link>
            <div className="relative group">
              <button type="button" aria-haspopup="true" className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
                New Development
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity">
                <div className="bg-white border border-gray-200 rounded-lg shadow-lg py-2 w-48">
                  <Link to="/search?newDevelopment=true" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Current Developments</Link>
                </div>
              </div>
            </div>
            <div className="relative group">
              <button type="button" aria-haspopup="true" className="flex items-center gap-1 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors">
                Agents
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              <div className="absolute left-0 top-full pt-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-opacity">
                <div className="bg-white border border-gray-200 rounded-lg shadow-lg py-2 w-44">
                  <Link to="/signup" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Become a broker</Link>
                  <Link to="/login" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Broker login</Link>
                </div>
              </div>
            </div>
          </nav>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">Log in</Link>
          <Link to="/signup"><Button>Sign up</Button></Link>
        </div>
      </header>
      <main id="main">

      <section className="relative isolate">
        <div className="absolute inset-0 -z-10">
          <img
            src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1920&q=80"
            alt="Modern home exterior"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/35 to-black/60" />
        </div>
        <div className="max-w-2xl mx-auto text-center px-4 sm:px-6 py-28 sm:py-36">
          <h1 className="font-serif text-4xl sm:text-6xl font-medium text-white mb-4 tracking-tight leading-[1.15] animate-fade-up">
            Find your place
          </h1>
          <p className="text-lg text-gray-200 mb-10 animate-fade-up" style={{ animationDelay: '0.05s' }}>
            Every listing is reviewed by propclop before it goes live.
          </p>

          <div className="animate-fade-up max-w-xl mx-auto" style={{ animationDelay: '0.1s' }}>
            <div className="flex">
              {(['buy', 'rent'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setIntent(tab)}
                  className={`px-5 py-2.5 text-sm font-semibold rounded-t-md transition-colors ${
                    intent === tab ? 'bg-white text-brand-900' : 'bg-white/30 text-white hover:bg-white/40'
                  }`}
                >
                  {tab === 'buy' ? 'Buy' : 'Rent'}
                </button>
              ))}
              <Link
                to="/signup?as=owner"
                className="px-5 py-2.5 text-sm font-semibold rounded-t-md bg-white/30 text-white hover:bg-white/40 transition-colors"
              >
                Sell
              </Link>
            </div>

            <form onSubmit={handleSearch} className="bg-white rounded-b-lg rounded-tr-lg p-2 flex flex-col sm:flex-row gap-2 shadow-2xl">
              <Input
                placeholder="City, neighborhood, or address"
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
              <button type="submit" aria-label="Search" className="bg-brand-900 text-white px-5 py-2.5 rounded-md hover:bg-brand-800 transition-colors flex items-center justify-center shrink-0">
                <IconSearch className="w-5 h-5" />
              </button>
            </form>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-white/80 text-sm animate-fade-up" style={{ animationDelay: '0.15s' }}>
            <span>Own a home?</span>
            <Link to="/signup?as=owner" className="underline font-medium hover:text-white">List it with propclop</Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-b border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-serif text-xl sm:text-2xl font-medium text-gray-900">Find homes in popular markets</h2>
          <Link to="/search" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors whitespace-nowrap">View all &rarr;</Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {SHOWCASE.map((s) => (
            <Link key={s.city} to={`/search?location=${encodeURIComponent(s.city)}`} className="group block">
              <div className="aspect-[4/3] rounded-md overflow-hidden mb-2 bg-gray-100">
                <img src={s.img} alt={s.city} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300" />
              </div>
              <p className="font-medium text-gray-900 text-sm">{s.city}</p>
            </Link>
          ))}
        </div>
      </section>

      {fresh.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-b border-gray-100" aria-labelledby="fresh-heading">
          <div className="flex items-center justify-between mb-6">
            <h2 id="fresh-heading" className="font-serif text-xl sm:text-2xl font-medium text-gray-900">Fresh on propclop</h2>
            <Link to="/search" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors whitespace-nowrap">See all homes &rarr;</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fresh.map((p) => <ListingCard key={p.id} property={p} />)}
          </div>
        </section>
      )}

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20 border-b border-gray-100">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="border border-gray-200 rounded-lg p-8">
            <span className="inline-block text-xs font-semibold text-gray-500 border border-gray-300 rounded-full px-2.5 py-1 mb-4">For buyers &amp; renters</span>
            <h3 className="font-serif text-xl font-medium text-gray-900 mb-2">Browse verified homes</h3>
            <p className="text-sm text-gray-500 mb-5">Every listing on propclop is reviewed before it goes live. Save homes, see the estimated EMI, and reach out in one tap.</p>
            <Link to="/search"><Button variant="secondary">Browse listings</Button></Link>
          </div>
          <div className="border border-gray-200 rounded-lg p-8">
            <span className="inline-block text-xs font-semibold text-gray-500 border border-gray-300 rounded-full px-2.5 py-1 mb-4">For homeowners</span>
            <h3 className="font-serif text-xl font-medium text-gray-900 mb-2">Sell directly, with support</h3>
            <p className="text-sm text-gray-500 mb-5">No commission upfront. List your home and propclop screens every buyer inquiry on your behalf before anything reaches you.</p>
            <Link to="/signup?as=owner"><Button>List my home</Button></Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-24">
        <div className="text-center mb-14">
          <span className="inline-block text-xs font-semibold text-gray-500 border border-gray-300 rounded-full px-2.5 py-1 mb-4">For brokers</span>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-gray-900 mb-2">Run your whole brokerage here too</h2>
          <p className="text-gray-500">Contacts, deals, finance, properties, and your team — in one workspace, free to start.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-gray-200 border border-gray-200 mb-10">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white p-8">
              <h3 className="font-semibold text-gray-900 mb-1.5">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="text-center">
          <Link to="/signup"><Button className="px-7 py-3.5 text-base">Create a free broker account</Button></Link>
        </div>
      </section>

      <section className="bg-brand-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 sm:py-24 text-center">
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-white mb-3">Buying, selling, or brokering — start here</h2>
          <p className="text-gray-300 mb-8 max-w-lg mx-auto">Verified listings for buyers. Direct selling for owners. A full CRM for brokers. One platform.</p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <Link to="/search"><Button variant="secondary" className="px-8 py-3.5 text-base">Browse homes</Button></Link>
            <Link to="/signup" className="inline-block">
              <Button variant="secondary" className="px-8 py-3.5 text-base">Create an account</Button>
            </Link>
          </div>
        </div>
      </section>

      </main>
      <SiteFooter />
    </div>
  );
}
