import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { IconDashboard, IconUsers, IconColumns, IconBuilding, IconWallet, IconTrendingUp, IconBank, IconDocument } from '../shared/Icon';

const PRIMARY_ITEMS = [
  { to: '/', label: 'Home', Icon: IconDashboard },
  { to: '/contacts', label: 'Contacts', Icon: IconUsers },
  { to: '/deals', label: 'Deals', Icon: IconColumns },
  { to: '/properties', label: 'Props', Icon: IconBuilding },
];

// Everything the desktop sidebar has that doesn't fit in a 5-slot bottom bar.
const MORE_ITEMS = [
  { to: '/finance', label: 'Finance', Icon: IconWallet },
  { to: '/team', label: 'Team', Icon: IconUsers },
  { to: '/market', label: 'Market', Icon: IconTrendingUp },
  { to: '/financing', label: 'Financing', Icon: IconBank },
  { to: '/reports', label: 'Reports', Icon: IconDocument },
];

function IconMore({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </svg>
  );
}

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const moreActive = MORE_ITEMS.some((item) => pathname.startsWith(item.to));

  // Close the sheet whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {open && (
        <div className="md:hidden fixed inset-0 z-40" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/20" />
          <div
            role="menu"
            aria-label="More sections"
            className="absolute bottom-16 left-3 right-3 bg-white rounded-lg border border-gray-200 shadow-lg p-2 grid grid-cols-3 gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {MORE_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                role="menuitem"
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 text-xs py-3 rounded-md transition-colors ${isActive ? 'bg-gray-100 text-brand-900 font-semibold' : 'text-gray-600 hover:bg-gray-50'}`
                }
              >
                <item.Icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-gray-100 flex justify-around py-2 z-50">
        {PRIMARY_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}
            className={({ isActive }) => `flex flex-col items-center gap-0.5 text-xs px-2 py-1 rounded-lg transition-colors ${isActive ? 'text-brand-900 font-semibold' : 'text-gray-400'}`}>
            <item.Icon className="w-5 h-5" />{item.label}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          className={`flex flex-col items-center gap-0.5 text-xs px-2 py-1 rounded-lg transition-colors ${open || moreActive ? 'text-brand-900 font-semibold' : 'text-gray-400'}`}
        >
          <IconMore className="w-5 h-5" />More
        </button>
      </nav>
    </>
  );
}
