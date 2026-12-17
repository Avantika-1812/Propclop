import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { Link } from 'react-router-dom';
import { RoleShell } from '../../components/Layout/RoleShell';
import * as adminApi from '../../api/admin';
import * as leadsApi from '../../api/leads';
import { Property, Lead } from '../../types';
import { waitingTime } from '../../lib/leads';
import { getOpenReports } from '../../api/listingReports';

export const ADMIN_NAV = [
  { to: '/', label: 'Overview' },
  { to: '/admin/listings', label: 'Listings Queue' },
  { to: '/admin/leads', label: 'Leads Inbox' },
  { to: '/admin/users', label: 'Users' },
];

export function AdminDashboardPage() {
  useDocumentTitle('Admin');
  const [pending, setPending] = useState<Property[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [openReports, setOpenReports] = useState<number | null>(null);

  useEffect(() => {
    getOpenReports().then((r) => setOpenReports(r.length)).catch(() => setOpenReports(null)); // null until phase16 exists
    Promise.all([adminApi.getPendingProperties(), leadsApi.getAllLeads()])
      .then(([p, l]) => {
        setPending(p);
        setLeads(l);
      })
      .finally(() => setLoading(false));
  }, []);

  const unanswered = leads.filter((l) => l.status === 'new');
  const oldestWait = unanswered.length
    ? waitingTime(unanswered.reduce((a, b) => (a.created_at < b.created_at ? a : b)).created_at)
    : null;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const leadsThisWeek = leads.filter((l) => new Date(l.created_at).getTime() >= weekAgo).length;
  const oldestPending = pending.length
    ? waitingTime(pending.reduce((a, b) => (a.updated_at < b.updated_at ? a : b)).updated_at)
    : null;

  return (
    <RoleShell navItems={ADMIN_NAV}>
      <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight mb-6">Marketplace Overview</h1>
      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/admin/leads" className={`card-hover p-5 block ${oldestWait?.urgency === 'overdue' ? 'ring-1 ring-red-200' : ''}`}>
            <p className="text-sm text-gray-500">Unanswered Leads</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{unanswered.length}</p>
            <p className={`text-xs mt-1 ${oldestWait?.urgency === 'overdue' ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>
              {oldestWait ? `Oldest waiting ${oldestWait.label}` : 'All caught up'}
            </p>
            <p className="text-xs text-brand-900 mt-2 underline">Open leads inbox &rarr;</p>
          </Link>
          <Link to="/admin/listings" className="card-hover p-5 block">
            <p className="text-sm text-gray-500">Pending Verification</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{pending.length}</p>
            <p className="text-xs text-gray-500 mt-1">{oldestPending ? `Oldest submitted ${oldestPending.label} ago` : 'Queue is empty'}</p>
            {openReports ? <p className="text-xs text-red-600 font-semibold mt-1">{openReports} user report{openReports === 1 ? '' : 's'} to review</p> : null}
            <p className="text-xs text-brand-900 mt-2 underline">Review listings &rarr;</p>
          </Link>
          <Link to="/admin/leads" className="card-hover p-5 block">
            <p className="text-sm text-gray-500">Leads (last 7 days)</p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{leadsThisWeek}</p>
            <p className="text-xs text-gray-500 mt-1">{leads.length} all time</p>
          </Link>
          <Link to="/admin/users" className="card-hover p-5 block">
            <p className="text-sm text-gray-500">Users</p>
            <p className="text-sm text-gray-500 mt-2">Brokers, owners and buyers on propclop</p>
            <p className="text-xs text-brand-900 mt-2 underline">Manage users &rarr;</p>
          </Link>
        </div>
      )}
    </RoleShell>
  );
}
