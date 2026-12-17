import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import * as propertiesApi from '../../api/properties';
import * as contactsApi from '../../api/contacts';
import * as dealsApi from '../../api/deals';
import { supportsRera } from '../../api/profile';
import { brokerSetupSteps, setupProgress, SetupStep } from '../../lib/onboarding';
import { AccountSettingsModal } from '../account/AccountSettingsModal';

const ROUTES: Record<Exclude<SetupStep['action'], 'account'>, string> = {
  properties: '/properties',
  contacts: '/contacts',
  deals: '/deals',
};

function dismissKey(userId: string) {
  return `propclop:setup-dismissed:${userId}`;
}

// Shown on the broker dashboard until every step is done (or the broker hides it).
export function BrokerSetupChecklist() {
  const { profile, session } = useAuth();
  const [steps, setSteps] = useState<SetupStep[] | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return !!session && localStorage.getItem(dismissKey(session.user.id)) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!profile || dismissed) return;
    let cancelled = false;
    Promise.all([
      propertiesApi.getProperties(),
      contactsApi.getContacts(),
      dealsApi.getDeals(),
      supportsRera(),
    ])
      .then(([properties, contacts, deals, rera]) => {
        if (cancelled) return;
        setSteps(brokerSetupSteps({
          hasPhone: !!profile.phone,
          hasRera: rera ? !!profile.rera_number : null,
          propertyCount: properties.length,
          liveListingCount: properties.filter((p) => p.is_public && p.status === 'available' && p.verification_status === 'verified').length,
          contactCount: contacts.length,
          dealCount: deals.length,
        }));
      })
      .catch(() => {}); // the checklist is a helper; never break the dashboard over it
    return () => { cancelled = true; };
  }, [profile, dismissed]);

  if (dismissed || !steps) return null;
  const { done, total, complete } = setupProgress(steps);
  if (complete) return null;

  function dismiss() {
    try {
      if (session) localStorage.setItem(dismissKey(session.user.id), '1');
    } catch {
      /* storage unavailable: hide for this visit only */
    }
    setDismissed(true);
  }

  return (
    <section className="card p-5" aria-labelledby="setup-heading">
      <div className="flex items-start justify-between gap-3 mb-1">
        <h2 id="setup-heading" className="font-bold text-gray-900">Get set up on propclop</h2>
        <button onClick={dismiss} className="text-xs text-gray-400 hover:text-gray-700">Hide</button>
      </div>
      <p className="text-sm text-gray-500 mb-3">{done} of {total} done</p>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-4" aria-hidden="true">
        <div className="h-full bg-accent-500 transition-all" style={{ width: `${Math.round((done / total) * 100)}%` }} />
      </div>
      <ol className="flex flex-col divide-y divide-gray-50">
        {steps.map((step) => (
          <li key={step.key} className="py-2.5 flex items-start gap-3">
            <span
              className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center text-[11px] shrink-0 ${step.done ? 'bg-accent-500 border-accent-500 text-white' : 'border-gray-300 text-transparent'}`}
              aria-hidden="true"
            >
              ✓
            </span>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${step.done ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                {step.label}
                <span className="sr-only">{step.done ? ' (done)' : ' (to do)'}</span>
              </p>
              {!step.done && <p className="text-xs text-gray-500">{step.hint}</p>}
            </div>
            {!step.done && (
              step.action === 'account' ? (
                <button onClick={() => setShowAccount(true)} className="text-xs font-semibold text-brand-900 hover:underline shrink-0">Add</button>
              ) : (
                <Link to={ROUTES[step.action]} className="text-xs font-semibold text-brand-900 hover:underline shrink-0">Go</Link>
              )
            )}
          </li>
        ))}
      </ol>
      {showAccount && <AccountSettingsModal onClose={() => setShowAccount(false)} />}
    </section>
  );
}
