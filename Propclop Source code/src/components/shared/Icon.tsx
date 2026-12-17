import React from 'react';

type IconProps = { className?: string };
const base = 'w-5 h-5';

const svg = (children: React.ReactNode, className = base) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={className}>
    {children}
  </svg>
);

export function IconDashboard({ className }: IconProps) {
  return svg(<><rect x="3" y="12" width="4" height="8" /><rect x="10" y="7" width="4" height="13" /><rect x="17" y="3" width="4" height="17" /></>, className);
}

export function IconUsers({ className }: IconProps) {
  return svg(<><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.5" /><path d="M15.5 14c2.5.3 4.5 2.4 4.5 5" /></>, className);
}

export function IconColumns({ className }: IconProps) {
  return svg(<><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="10" rx="1" /><rect x="17" y="4" width="4" height="13" rx="1" /></>, className);
}

export function IconBuilding({ className }: IconProps) {
  return svg(<><path d="M3 21V10l9-6 9 6v11" /><path d="M9 21v-7h6v7" /></>, className);
}

export function IconWallet({ className }: IconProps) {
  return svg(<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /><circle cx="16.5" cy="14" r="1" /></>, className);
}

export function IconTrendingUp({ className }: IconProps) {
  return svg(<><path d="M3 17l6-6 4 4 7-8" /><path d="M14 7h6v6" /></>, className);
}

export function IconBank({ className }: IconProps) {
  return svg(<><path d="M3 10l9-6 9 6" /><path d="M4 10v9M9 10v9M15 10v9M20 10v9" /><path d="M3 19h18" /></>, className);
}

export function IconDocument({ className }: IconProps) {
  return svg(<><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path d="M9 13h6M9 17h6" /></>, className);
}

export function IconFlame({ className }: IconProps) {
  return svg(<path d="M12 2c1 3-3 4-3 8a3 3 0 006 0c0-1.5-1-2-1-3.5 2 1 3 3.5 3 5.5a5 5 0 01-10 0c0-4 3-5 5-10z" />, className);
}

export function IconClock({ className }: IconProps) {
  return svg(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>, className);
}

export function IconCheckCircle({ className }: IconProps) {
  return svg(<><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>, className);
}

export function IconAlertTriangle({ className }: IconProps) {
  return svg(<><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17h.01" /></>, className);
}

export function IconSearch({ className }: IconProps) {
  return svg(<><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>, className);
}

export function IconInbox({ className }: IconProps) {
  return svg(<><path d="M4 12h4l2 3h4l2-3h4" /><path d="M5.5 5h13L21 12v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6z" /></>, className);
}
