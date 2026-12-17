import React, { useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { createPaymentLink } from '../api/subscription';
import { Button } from '../components/shared/Button';

const FREE_FEATURES = ['Up to 20 contacts', 'Up to 5 active deals', '1 team seat', '1 live public listing', 'Finance tracking'];

const PLANS = [
  {
    key: 'growth' as const,
    name: 'Growth',
    price: '₹799',
    tagline: 'For solo brokers and small teams',
    features: ['Unlimited contacts & deals', 'Up to 3 team seats', '10 live public listings', 'Market intelligence', 'Buyer financing checks', 'All CSV reports'],
  },
  {
    key: 'scale' as const,
    name: 'Scale',
    price: '₹1,999',
    tagline: 'For established brokerages',
    features: ['Everything in Growth', 'Unlimited team seats', 'Unlimited public listings', 'Priority support'],
  },
];

export function PricingPage() {
  useDocumentTitle('Pricing');
  const { session, profile } = useAuth();
  const navigate = useNavigate();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState('');
  const isBroker = !session || profile?.role === 'broker';

  async function handleSubscribe(plan: 'growth' | 'scale') {
    if (!session) {
      navigate('/signup');
      return;
    }
    setError('');
    setLoadingPlan(plan);
    try {
      const url = await createPaymentLink(plan);
      window.location.href = url;
    } catch (err: any) {
      setError(err.message || 'Something went wrong starting checkout');
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <Link to="/" className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">&larr; Back home</Link>
      </header>

      <div className="px-4 pb-16">
      <div className="max-w-4xl mx-auto text-center mb-12">
        <h1 className="text-3xl font-bold text-brand-900 mb-2">Simple, transparent pricing</h1>
        <p className="text-gray-500">Pricing for brokers running their business on propclop. Start free, upgrade when your pipeline outgrows it.</p>
        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
      </div>

      {!isBroker ? (
        <p className="max-w-md mx-auto text-center text-sm text-gray-500 bg-white border border-gray-200 rounded-lg p-6">
          This pricing is for broker accounts. Your {profile?.role} account doesn't need a subscription — everything you need is free.
        </p>
      ) : (
      <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="card-hover p-6 flex flex-col gap-4">
          <div>
            <h2 className="text-xl font-bold">Free</h2>
            <p className="text-sm text-gray-500">For trying it out</p>
          </div>
          <p className="text-3xl font-bold">₹0<span className="text-base font-normal text-gray-500">/month</span></p>
          <ul className="flex flex-col gap-2 text-sm text-gray-600 flex-1">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2"><span className="text-brand-900">✓</span> {f}</li>
            ))}
          </ul>
          <Button variant="secondary" onClick={() => navigate(session ? '/' : '/signup')} className="w-full">
            {session ? 'Current plan' : 'Sign up free'}
          </Button>
        </div>
        {PLANS.map((plan) => (
          <div key={plan.key} className="card-hover p-6 flex flex-col gap-4">
            <div>
              <h2 className="text-xl font-bold">{plan.name}</h2>
              <p className="text-sm text-gray-500">{plan.tagline}</p>
            </div>
            <p className="text-3xl font-bold">{plan.price}<span className="text-base font-normal text-gray-500">/month</span></p>
            <ul className="flex flex-col gap-2 text-sm text-gray-600 flex-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <span className="text-brand-600">✓</span> {f}
                </li>
              ))}
            </ul>
            <Button onClick={() => handleSubscribe(plan.key)} disabled={loadingPlan === plan.key} className="w-full">
              {loadingPlan === plan.key ? 'Redirecting...' : session ? 'Subscribe' : 'Sign up to subscribe'}
            </Button>
          </div>
        ))}
      </div>
      )}

      <p className="max-w-3xl mx-auto text-center text-sm text-gray-400 mt-10">
        Every plan can also boost an individual public listing to the top of search results for ₹499 per 14 days —
        a one-off marketplace fee, not tied to your subscription tier.
      </p>
      </div>
    </div>
  );
}
