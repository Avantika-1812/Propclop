import React from 'react';
import { Logo } from '../shared/Logo';
import { NavLink, Link } from 'react-router-dom';
import { IconDashboard, IconUsers, IconColumns, IconBuilding, IconWallet, IconTrendingUp, IconBank, IconDocument } from '../shared/Icon';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', Icon: IconDashboard },
  { to: '/contacts', label: 'Contacts', Icon: IconUsers },
  { to: '/deals', label: 'Deals', Icon: IconColumns },
  { to: '/properties', label: 'Properties', Icon: IconBuilding },
  { to: '/finance', label: 'Finance', Icon: IconWallet },
  { to: '/team', label: 'Team', Icon: IconUsers },
  { to: '/market', label: 'Market', Icon: IconTrendingUp },
  { to: '/financing', label: 'Financing', Icon: IconBank },
  { to: '/reports', label: 'Reports', Icon: IconDocument },
];

export function Sidebar() {
  return (
    <aside className="hidden md:flex flex-col w-60 bg-white border-r border-gray-100 h-screen sticky top-0 px-3 py-5">
      <Link to="/" className="px-2 mb-8 flex items-center gap-2">
        <Logo />
      </Link>
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}
            className={({ isActive }) =>
              `group flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-gray-100 text-brand-900'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`
            }>
            <item.Icon className="w-[18px] h-[18px] shrink-0" />{item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto px-3 py-4 rounded-md bg-gray-50 border border-gray-200">
        <p className="text-xs font-semibold text-gray-700">Built for brokers</p>
        <p className="text-xs text-gray-400 mt-0.5">Free to start. Upgrade as you grow.</p>
      </div>
    </aside>
  );
}
