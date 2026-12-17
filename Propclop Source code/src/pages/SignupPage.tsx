import React, { useState } from 'react';
import { Logo } from '../components/shared/Logo';
import { toE164India } from '../lib/phone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/shared/Input';
import { Button } from '../components/shared/Button';
import { UserRole } from '../types';

const ROLE_COPY: Record<'broker' | 'owner' | 'buyer', { title: string; subtitle: string; businessLabel: string | null }> = {
  broker: { title: 'Create your broker account', subtitle: 'Free to start — upgrade as your brokerage grows', businessLabel: 'Business Name (optional)' },
  owner: { title: 'List your home, sell with support', subtitle: 'No commission upfront. Propclop handles buyer inquiries for you.', businessLabel: null },
  buyer: { title: 'Create your account', subtitle: 'Save homes and get updates from propclop', businessLabel: null },
};

export function SignupPage() {
  useDocumentTitle('Sign up');
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialRole = (params.get('as') as 'broker' | 'owner' | 'buyer') || 'broker';
  const [role, setRole] = useState<'broker' | 'owner' | 'buyer'>(['broker', 'owner', 'buyer'].includes(initialRole) ? initialRole : 'broker');
  const [form, setForm] = useState({ name: '', businessName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    // Brokers' numbers power the WhatsApp button on every listing, so store them in one canonical format.
    const phone = form.phone.trim() ? toE164India(form.phone) : '';
    if (phone === null) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    try {
      await signup({ ...form, phone: phone || undefined, role: role as UserRole });
      navigate('/');
    } catch (err: any) {
      if (err.message?.toLowerCase().includes('confirm')) {
        setInfo('Account created! Check your email to confirm, then log in.');
      } else {
        setError(err.message || 'Signup failed');
      }
    } finally {
      setLoading(false);
    }
  }

  const copy = ROLE_COPY[role];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-sm bg-white p-8 rounded-lg shadow-soft border border-gray-200 animate-scale-in">
        <Link to="/" className="flex items-center gap-2 mb-6">
          <Logo />
        </Link>

        <div className="flex gap-1 p-1 bg-gray-100 rounded-md mb-6">
          {(['broker', 'owner', 'buyer'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 text-xs font-semibold py-1.5 rounded transition-colors ${role === r ? 'bg-white text-brand-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {r === 'broker' ? 'I’m a broker' : r === 'owner' ? 'Sell my home' : 'Buy / rent'}
            </button>
          ))}
        </div>

        <h1 className="text-xl font-bold text-gray-900 mb-1">{copy.title}</h1>
        <p className="text-sm text-gray-500 mb-6">{copy.subtitle}</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input label="Your Name" required value={form.name} onChange={(e) => update('name', e.target.value)} />
          {copy.businessLabel && (
            <Input label={copy.businessLabel} value={form.businessName} onChange={(e) => update('businessName', e.target.value)} />
          )}
          <Input label="Email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} />
          <Input label={role === 'owner' ? 'Mobile number' : 'Mobile number (optional)'} type="tel" inputMode="tel" autoComplete="tel" required={role === 'owner'} value={form.phone} onChange={(e) => update('phone', e.target.value)} />
          <Input label="Password" type="password" required minLength={6} value={form.password} onChange={(e) => update('password', e.target.value)} />
          {error && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
          {info && <p className="text-sm text-green-700 bg-green-50 border border-green-100 rounded-lg px-3 py-2">{info}</p>}
          <Button type="submit" disabled={loading} className="w-full">{loading ? 'Creating account...' : 'Sign Up'}</Button>
          <p className="text-xs text-gray-400 text-center leading-snug">
            By signing up you agree to our <Link to="/terms" className="underline hover:text-gray-600">Terms</Link> and{' '}
            <Link to="/privacy" className="underline hover:text-gray-600">Privacy Policy</Link>.
          </p>
        </form>
        <p className="text-sm text-gray-500 mt-6 text-center">
          Already have an account? <Link to="/login" className="text-brand-900 font-semibold underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}
