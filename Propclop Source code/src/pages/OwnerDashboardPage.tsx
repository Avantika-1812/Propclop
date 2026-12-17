import React from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { RoleShell } from '../components/Layout/RoleShell';
import { MyListingsSection } from '../components/property/MyListingsSection';

const NAV = [{ to: '/', label: 'My Listings' }, { to: '/search', label: 'Browse homes' }];

// What happens after an owner lists, in order. Each step reflects how the product actually works:
// review queue (phase 9/12), inquiries routed to propclop (leads), visits suggested by buyers.
const STEPS = [
  { title: 'List your home', body: 'Add photos, price and details. It stays private until propclop has reviewed it.' },
  { title: 'Propclop reviews it', body: 'We check the listing before it goes live. If something needs fixing, you\'ll see a note here.' },
  { title: 'Buyers ask through us', body: 'Inquiries and visit requests come to propclop, not to your phone. Your number is never shown publicly.' },
  { title: 'We bring you serious buyers', body: 'Propclop follows up with each buyer and arranges visits with you. Mark the home sold or rented when it\'s done.' },
];

export function OwnerDashboardPage() {
  useDocumentTitle('My Listings');
  return (
    <RoleShell navItems={NAV}>
      <section className="card p-5 mb-8" aria-labelledby="how-heading">
        <h2 id="how-heading" className="font-semibold text-gray-900 mb-4">How selling with propclop works</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-brand-900 text-white text-xs font-semibold flex items-center justify-center shrink-0" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-gray-900">{step.title}</p>
                <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <MyListingsSection />
    </RoleShell>
  );
}
