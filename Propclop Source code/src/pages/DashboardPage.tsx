import React, { useEffect, useState } from 'react';
import { formatPrice } from '../lib/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getDashboard, DashboardData } from '../api/dashboard';
import { PaymentReturnBanner } from '../components/shared/PaymentReturnBanner';
import { BrokerSetupChecklist } from '../components/broker/BrokerSetupChecklist';
import { IconColumns, IconFlame, IconClock, IconCheckCircle, IconAlertTriangle } from '../components/shared/Icon';

const STAT_STYLES: Record<string, { Icon: typeof IconColumns; text: string }> = {
  active: { Icon: IconColumns, text: 'text-gray-900' },
  hot: { Icon: IconFlame, text: 'text-orange-600' },
  pending: { Icon: IconClock, text: 'text-yellow-600' },
  closed: { Icon: IconCheckCircle, text: 'text-green-600' },
  stale: { Icon: IconAlertTriangle, text: 'text-red-500' },
};

function StatCard({ label, value, kind }: { label: string; value: string | number; kind: keyof typeof STAT_STYLES }) {
  const s = STAT_STYLES[kind];
  return (
    <div className="card-hover p-5">
      <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center mb-3 text-gray-500">
        <s.Icon className="w-5 h-5" />
      </div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`text-2xl font-extrabold mt-1 ${s.text}`}>{value}</p>
    </div>
  );
}

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-gray-500">Loading dashboard...</p>;
  if (!data) return <p className="text-gray-500">Could not load dashboard.</p>;

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <PaymentReturnBanner param="subscribed" message="Your plan activates within a minute — refresh if the plan badge hasn't updated yet." />
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Here's what's happening across your business.</p>
      </div>
      <BrokerSetupChecklist />
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Active Deals" value={data.activeDealsCount} kind="active" />
        <StatCard label="Hot Leads" value={data.hotLeadsCount} kind="hot" />
        <StatCard label="Commission Pending" value={formatPrice(data.pendingCommission)} kind="pending" />
        <StatCard label="Closed This Month" value={data.closedThisMonthCount} kind="closed" />
        <StatCard label="Stale Contacts" value={data.staleContactsCount} kind="stale" />
      </div>
      <div className="card p-5">
        <h2 className="font-bold text-gray-900 mb-3">Recent Activity</h2>
        {data.recentActivity.length === 0 ? (
          <p className="text-sm text-gray-400">No recent activity yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.recentActivity.map((a) => (
              <li key={a.id} className="text-sm border-b border-gray-50 last:border-0 pb-3 flex items-start gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5 shrink-0" />
                <span>
                  <span className="font-semibold text-gray-800">{a.dealName}</span>: <span className="text-gray-600">{a.message}</span>
                  <span className="text-gray-400 ml-2">{new Date(a.createdAt).toLocaleString('en-IN')}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
