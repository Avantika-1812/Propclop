import React, { useState } from 'react';
import { Logo } from '../shared/Logo';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AccountSettingsModal } from '../account/AccountSettingsModal';

interface NavItem {
  to: string;
  label: string;
}

export function RoleShell({ navItems, children }: { navItems: NavItem[]; children: React.ReactNode }) {
  const { profile, logout } = useAuth();
  const [showAccount, setShowAccount] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <Logo size="sm" />
          </Link>
          <nav className="hidden sm:flex items-center gap-5">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `text-sm font-medium transition-colors ${isActive ? 'text-brand-900' : 'text-gray-500 hover:text-gray-900'}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowAccount(true)} className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
            <span className="hidden sm:inline">{profile?.name} · </span>Account
          </button>
          <button onClick={logout} className="text-sm text-gray-400 hover:text-red-600 transition-colors">Logout</button>
        </div>
      </header>
      <nav className="sm:hidden bg-white border-b border-gray-100 px-4 py-2 flex gap-4 overflow-x-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `text-sm font-medium whitespace-nowrap ${isActive ? 'text-brand-900' : 'text-gray-500'}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main id="main" className="max-w-5xl mx-auto px-4 sm:px-6 py-8">{children}</main>
      {showAccount && <AccountSettingsModal onClose={() => setShowAccount(false)} />}
    </div>
  );
}
