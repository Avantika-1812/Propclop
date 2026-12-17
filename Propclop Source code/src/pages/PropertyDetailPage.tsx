import React, { useEffect, useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { ListingCard } from '../components/property/ListingCard';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as propertiesApi from '../api/properties';
import * as savedApi from '../api/savedProperties';
import * as leadsApi from '../api/leads';
import { PublicProperty } from '../types';
import { Input, TextArea } from '../components/shared/Input';
import { Button } from '../components/shared/Button';
import { useAuth } from '../context/AuthContext';
import { formatPrice, listedAgo } from '../lib/format';
import { EmiCalculator } from '../components/property/EmiCalculator';
import { PhotoGallery } from '../components/property/PhotoGallery';
import { forgetListing, rememberListing } from '../lib/recentlyViewed';
import { ReportListing } from '../components/property/ReportListing';
import { normalizeIndianMobile, telLink, whatsappLink } from '../lib/phone';
import { composeInquiryMessage, upcomingVisitDays, VISIT_SLOTS } from '../lib/visits';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, profile } = useAuth();
  const [property, setProperty] = useState<PublicProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [leadForm, setLeadForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [visitDay, setVisitDay] = useState('');
  const [visitSlot, setVisitSlot] = useState('');
  const [visitDays] = useState(() => upcomingVisitDays());
  // Honeypot: invisible to people, but form-filling bots tend to complete every field.
  const [trap, setTrap] = useState('');
  const [leadSent, setLeadSent] = useState(false);
  const [leadSending, setLeadSending] = useState(false);
  const [leadError, setLeadError] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [similar, setSimilar] = useState<PublicProperty[]>([]);
  const [similarCity, setSimilarCity] = useState('');

  // Same city, same intent (sale vs rent). Falls back to any city if the area has nothing else.
  useEffect(() => {
    if (!property) return;
    let cancelled = false;
    const city = cityOf(property.location);
    const pick = (list: PublicProperty[]) => list.filter((p) => p.id !== property.id).slice(0, 3);
    propertiesApi
      .getPublicProperties({ location: city || undefined, listingType: property.listing_type, limit: 4 })
      .then(async (list) => {
        let results = pick(list);
        let scope = city;
        if (results.length === 0 && city) {
          results = pick(await propertiesApi.getPublicProperties({ listingType: property.listing_type, limit: 4 }));
          scope = '';
        }
        if (!cancelled) {
          setSimilar(results);
          setSimilarCity(scope);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [property]);
  useDocumentTitle(loading ? null : property ? property.title : 'Listing unavailable');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    propertiesApi
      .getPublicProperty(id)
      .then((p) => {
        setProperty(p);
        rememberListing({ id: p.id, title: p.title, price: p.price, listing_type: p.listing_type, location: p.location, photo: p.photo_urls?.[0] ?? null });
      })
      .catch(() => {
        setError('This listing is not available or is no longer public.');
        forgetListing(id); // sold or taken down: drop it from "Recently viewed"
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Saved state only exists for buyers; checked separately so the listing doesn't refetch when auth settles.
  useEffect(() => {
    if (id && profile?.role === 'buyer') savedApi.isPropertySaved(id).then(setSaved).catch(() => {});
  }, [id, profile?.role]);

  // A signed-in buyer shouldn't have to retype their own name and number.
  useEffect(() => {
    if (!profile) return;
    setLeadForm((f) => ({ ...f, name: f.name || profile.name || '', phone: f.phone || profile.phone || '' }));
  }, [profile]);

  const isOwnerListing = property?.listing_source === 'owner';
  const brokerName = isOwnerListing ? 'propclop' : property?.broker?.business_name || property?.broker?.name;
  const whatsappUrl = !isOwnerListing && property?.broker?.phone
    ? whatsappLink(property.broker.phone, `Hi, I'm interested in ${property.title}${property.location ? ` in ${property.location}` : ''} listed on propclop.`)
    : null;
  // Brokers and owners have no saved-homes list, so Save is only offered to buyers and visitors.
  const canSave = !session || profile?.role === 'buyer';
  const isRent = property?.listing_type === 'rent';
  const pricePerSqft = property && !isRent && property.area_sqft ? Math.round(property.price / property.area_sqft) : null;
  const shareText = property
    ? `${property.title}${property.location ? `, ${property.location}` : ''} — ${formatPrice(property.price)}${isRent ? '/month' : ''} on propclop`
    : '';

  async function handleToggleSave() {
    if (!property) return;
    if (!session) {
      navigate(`/signup?as=buyer`);
      return;
    }
    try {
      if (saved) {
        await savedApi.unsaveProperty(property.id);
        setSaved(false);
      } else {
        await savedApi.saveProperty(property.id);
        setSaved(true);
      }
    } catch {
      // Leave the button state unchanged; the next click retries.
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', window.location.href);
    }
  }

  async function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!property) return;
    setLeadError('');
    if (trap) {
      setLeadSent(true); // look successful so the bot moves on; nothing is stored
      return;
    }
    const phone = normalizeIndianMobile(leadForm.phone);
    if (!phone) {
      setLeadError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLeadSending(true);
    try {
      await leadsApi.submitLead({
        property_id: property.id,
        name: leadForm.name.trim(),
        phone,
        email: leadForm.email.trim(),
        message: composeInquiryMessage(leadForm.message, visitDays.find((d) => d.value === visitDay)?.label, visitSlot || undefined),
      });
      setLeadSent(true);
    } catch (err: any) {
      setLeadError(err.message || 'Could not send your inquiry');
    } finally {
      setLeadSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between border-b border-gray-100">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <Link to="/search" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">&larr; Back to search</Link>
      </header>
      <main id="main">

      {loading ? (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 animate-pulse" role="status" aria-label="Loading listing">
          <div className="aspect-[16/9] bg-gray-100 rounded-lg mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2 space-y-3">
              <div className="h-8 bg-gray-100 rounded w-40" />
              <div className="h-4 bg-gray-100 rounded w-56" />
              <div className="h-4 bg-gray-100 rounded w-72" />
              <div className="h-24 bg-gray-100 rounded mt-6" />
            </div>
            <div className="h-48 bg-gray-100 rounded-lg" />
          </div>
        </div>
      ) : error || !property ? (
        <p className="text-center text-gray-500 py-20">{error || 'Listing not found.'}</p>
      ) : (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <PhotoGallery
            photos={property.photo_urls ?? []}
            title={property.title}
            overlay={property.verification_status === 'verified' ? (
              <span className="absolute top-3 left-3 z-10 bg-white/95 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full pointer-events-none">✓ Verified by propclop</span>
            ) : null}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-3xl font-medium text-gray-900 whitespace-nowrap">{formatPrice(property.price)}{isRent ? <span className="text-base text-gray-500">/month</span> : null}</p>
                  {pricePerSqft ? <p className="text-sm text-gray-500 mt-0.5">₹{pricePerSqft.toLocaleString('en-IN')}/sqft</p> : null}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${window.location.href}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium border border-gray-300 rounded-full px-4 py-1.5 hover:border-brand-900 transition-colors"
                  >
                    Share
                  </a>
                  <button onClick={handleCopyLink} className="text-sm font-medium border border-gray-300 rounded-full px-4 py-1.5 hover:border-brand-900 transition-colors">
                    {linkCopied ? 'Copied' : 'Copy link'}
                  </button>
                  {canSave && (
                    <button onClick={handleToggleSave} aria-pressed={saved} className={`text-sm font-medium border rounded-full px-4 py-1.5 transition-colors ${saved ? 'bg-brand-900 text-white border-brand-900' : 'border-gray-300 hover:border-brand-900'}`}>
                      {saved ? 'Saved' : 'Save'}
                    </button>
                  )}
                </div>
              </div>
              <p className="text-gray-500 mt-2">{property.location || property.title}</p>
              <p className="text-xs text-gray-400 mt-0.5 mb-4">{listedAgo(property.created_at)}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-700 mb-6 pb-6 border-b border-gray-100">
                {property.bedrooms ? <span>{property.bedrooms} beds</span> : null}
                {property.bathrooms ? <span>{property.bathrooms} baths</span> : null}
                {property.area_sqft ? <span>{property.area_sqft.toLocaleString('en-IN')} sqft</span> : null}
                <span className="capitalize">{property.property_type}</span>
                {property.is_new_development && <span className="text-accent-600 font-medium">New development</span>}
              </div>
              <h2 className="font-semibold text-gray-900 mb-2">{property.title}</h2>
              {property.description && <p className="text-gray-600 leading-relaxed mb-6 whitespace-pre-line">{property.description}</p>}
              {property.amenities && (
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">Amenities</h3>
                  <ul className="flex flex-wrap gap-2">
                    {property.amenities.split(',').map((a) => a.trim()).filter(Boolean).map((a) => (
                      <li key={a} className="text-sm text-gray-700 bg-gray-50 border border-gray-200 rounded-full px-3 py-1">{a}</li>
                    ))}
                  </ul>
                </div>
              )}
              {!isRent && <EmiCalculator price={property.price} showAffordLink={profile?.role === 'buyer'} />}
            </div>

            <div>
              <div className="border border-gray-200 rounded-lg p-5 sticky top-6">
                <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Listed by</p>
                {isOwnerListing ? (
                  <p className="font-semibold text-gray-900 mb-1">propclop</p>
                ) : (
                  <>
                    <Link to={`/agent/${property.user_id}`} className="font-semibold text-gray-900 mb-1 block hover:underline">
                      {brokerName || 'A propclop broker'}
                    </Link>
                    {property.broker?.rera_number && (
                      <p className="text-xs text-gray-500">RERA reg. no. {property.broker.rera_number}</p>
                    )}
                  </>
                )}

                {isOwnerListing ? (
                  <>
                    <p className="text-xs text-gray-500 mb-4">This home is sold directly by its owner — propclop handles every buyer inquiry on their behalf.</p>
                    {leadSent ? (
                      <p className="text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">Thanks — propclop will reach out to you shortly.</p>
                    ) : (
                      <form onSubmit={handleLeadSubmit} className="flex flex-col gap-2">
                        <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
                          <label htmlFor="lead-website">Website</label>
                          <input id="lead-website" type="text" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                        </div>
                        <Input aria-label="Your name" placeholder="Your name" autoComplete="name" required maxLength={80} value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} />
                        <Input aria-label="Mobile number" placeholder="Mobile number" type="tel" inputMode="tel" autoComplete="tel" required value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} />
                        <Input aria-label="Email (optional)" placeholder="Email (optional)" type="email" autoComplete="email" value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} />
                        <fieldset className="flex flex-col gap-1.5">
                          <legend className="text-xs font-medium text-gray-600 mb-1">Want to see it? Suggest a visit (optional)</legend>
                          <div className="grid grid-cols-2 gap-2">
                            <select aria-label="Preferred visit day" value={visitDay} onChange={(e) => setVisitDay(e.target.value)}
                              className="border border-gray-300 bg-white rounded-md px-2.5 py-2 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-brand-900 focus:border-brand-900">
                              <option value="">Any day</option>
                              {visitDays.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                            </select>
                            <select aria-label="Preferred visit time" value={visitSlot} onChange={(e) => setVisitSlot(e.target.value)} disabled={!visitDay}
                              className="border border-gray-300 bg-white rounded-md px-2.5 py-2 text-sm text-gray-900 disabled:bg-gray-50 disabled:text-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-900 focus:border-brand-900">
                              <option value="">Any time</option>
                              {VISIT_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                            </select>
                          </div>
                        </fieldset>
                        <TextArea aria-label="Your question" placeholder="Anything you'd like to know? e.g. society charges, parking" maxLength={1000} value={leadForm.message} onChange={(e) => setLeadForm({ ...leadForm, message: e.target.value })} />
                        {leadError && <p role="alert" className="text-xs text-red-600">{leadError}</p>}
                        <Button type="submit" disabled={leadSending} className="mt-1">{leadSending ? 'Sending...' : visitDay ? 'Request a visit' : 'Request info'}</Button>
                        <p className="text-[11px] leading-snug text-gray-400">
                          propclop will call or WhatsApp you about this home. Your number comes to propclop; it isn't shown to the owner. <Link to="/privacy" className="underline">Privacy Policy</Link>
                        </p>
                      </form>
                    )}
                  </>
                ) : whatsappUrl ? (
                  <div className="flex flex-col gap-2 mt-3">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full text-center bg-brand-900 text-white px-4 py-2.5 rounded-md font-semibold text-sm hover:bg-brand-800 transition-colors"
                    >
                      Message on WhatsApp
                    </a>
                    {property.broker?.phone && (
                      <a href={telLink(property.broker.phone)} className="block w-full text-center border border-gray-300 text-gray-800 px-4 py-2.5 rounded-md font-semibold text-sm hover:border-brand-900 transition-colors">
                        Call
                      </a>
                    )}
                  </div>
                ) : (
                  <Link
                    to={`/agent/${property.user_id}`}
                    className="block w-full text-center border border-gray-300 text-gray-800 px-4 py-2.5 rounded-md font-semibold text-sm hover:border-brand-900 transition-colors mt-3"
                  >
                    View broker profile
                  </Link>
                )}
                <ReportListing propertyId={property.id} />
              </div>
            </div>
          </div>

          {similar.length > 0 && (
            <section className="mt-16 pt-10 border-t border-gray-100" aria-labelledby="similar-heading">
              <h2 id="similar-heading" className="font-serif text-2xl font-medium text-gray-900 mb-5">
                {similarCity ? `More homes ${isRent ? 'for rent' : 'for sale'} in ${similarCity}` : `Other verified homes ${isRent ? 'for rent' : 'for sale'}`}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {similar.map((p) => <ListingCard key={p.id} property={p} />)}
              </div>
            </section>
          )}
        </div>
      )}
      </main>
    </div>
  );
}

// "Bandra West, Mumbai" → "Mumbai". Listings without a comma are treated as the city itself.
function cityOf(location: string | null | undefined): string {
  if (!location) return '';
  const parts = location.split(',').map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || '';
}
