import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../shared/Logo';
import { getSubscriptionStatus, SubscriptionStatus } from '../../api/subscription';
import { AccountSettingsModal } from '../account/AccountSettingsModal';

export function TopBar() {
  const { profile, session, logout } = useAuth();
  const [sub, setSub] = useState<SubscriptionStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAccount, setShowAccount] = useState(false);

  useEffect(() => {
    if (session) getSubscriptionStatus(session.user.id).then(setSub);
  }, [session]);

  function copyProfileLink() {
    if (!session) return;
    const url = `${window.location.origin}/agent/${session.user.id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between z-30">
      <Link to="/" className="md:hidden" aria-label="propclop home"><Logo size="sm" /></Link>
      <div className="flex-1" />
      <div className="flex items-center gap-3">
        <button onClick={copyProfileLink} className="text-xs text-gray-500 hover:text-brand-900 border border-gray-300 rounded-full px-3 py-1 font-medium transition-colors hidden sm:inline-block">
          {copied ? 'Link copied!' : 'Share your profile'}
        </button>
        {sub?.plan && (
          <span className="text-xs bg-accent-100 text-accent-600 font-semibold px-2.5 py-1 rounded-full capitalize">{sub.plan} plan</span>
        )}
        <button
          onClick={() => setShowAccount(true)}
          className="flex items-center gap-2 rounded-full hover:bg-gray-50 pl-1 pr-1 sm:pr-3 py-0.5 transition-colors"
          aria-label="Account settings"
        >
          <span className="w-8 h-8 rounded-full bg-brand-900 flex items-center justify-center text-white text-xs font-bold">
            {(profile?.business_name || profile?.name || '?').charAt(0).toUpperCase()}
          </span>
          <span className="text-sm text-gray-600 hidden sm:inline font-medium">{profile?.business_name || profile?.name}</span>
        </button>
        <button onClick={logout} className="text-sm text-gray-400 hover:text-red-600 transition-colors">Logout</button>
      </div>
      {showAccount && <AccountSettingsModal onClose={() => setShowAccount(false)} />}
    </header>
  );
}
