import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { RoleShell } from '../../components/Layout/RoleShell';
import { ADMIN_NAV } from './AdminDashboardPage';
import * as leadsApi from '../../api/leads';
import { Lead, LeadStatus } from '../../types';
import { Badge } from '../../components/shared/Badge';
import { Select } from '../../components/shared/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { sortLeadsForInbox, waitingTime, Urgency } from '../../lib/leads';
import { telLink, whatsappLink } from '../../lib/phone';
import { formatListingPrice } from '../../lib/format';
import * as adminApi from '../../api/admin';
import { useAuth } from '../../context/AuthContext';

const STATUSES: LeadStatus[] = ['new', 'contacted', 'qualified', 'closed'];
const STATUS_LABEL: Record<LeadStatus, string> = { new: 'New', contacted: 'Contacted', qualified: 'Qualified', closed: 'Closed' };
const REFRESH_MS = 60_000;

const URGENCY_STYLE: Record<Urgency, string> = {
  fresh: 'bg-green-50 text-green-700 border-green-100',
  due: 'bg-yellow-50 text-yellow-800 border-yellow-100',
  overdue: 'bg-red-50 text-red-700 border-red-100',
};

function LeadNotes({ lead, onSaved }: { lead: Lead; onSaved: () => void }) {
  const [value, setValue] = useState(lead.admin_notes || '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const dirty = value !== (lead.admin_notes || '');

  async function save() {
    setState('saving');
    try {
      await leadsApi.updateLeadNotes(lead.id, value.trim());
      setState('saved');
      onSaved();
    } catch {
      setState('error');
    }
  }

  return (
    <div className="mt-2">
      <textarea
        aria-label={`Notes on ${lead.name}`}
        value={value}
        onChange={(e) => { setValue(e.target.value); setState('idle'); }}
        placeholder="Call notes — budget, visit date, next step…"
        rows={2}
        className="w-full text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:border-brand-900"
      />
      {(dirty || state !== 'idle') && (
        <div className="flex items-center gap-2 mt-1">
          {dirty && (
            <button onClick={save} disabled={state === 'saving'} className="text-xs font-semibold text-brand-900 hover:underline disabled:opacity-50">
              {state === 'saving' ? 'Saving…' : 'Save notes'}
            </button>
          )}
          {state === 'saved' && !dirty && <span className="text-xs text-green-700">Saved</span>}
          {state === 'error' && <span className="text-xs text-red-600">Couldn't save — try again</span>}
        </div>
      )}
    </div>
  );
}

export function AdminLeadsInboxPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'open' | 'mine' | 'all' | LeadStatus>('open');
  const { session } = useAuth();
  const myId = session?.user.id ?? null;
  const [adminNames, setAdminNames] = useState<Record<string, string>>({});

  // assigned_admin_id points at auth.users, so resolve names from the admin profiles list.
  useEffect(() => {
    adminApi.getAllUsers()
      .then((users) => setAdminNames(Object.fromEntries(users.filter((u) => u.role === 'admin').map((u) => [u.id, u.name]))))
      .catch(() => {});
  }, []);

  async function handleAssign(id: string, adminId: string | null) {
    const previous = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, assigned_admin_id: adminId } : l)));
    try {
      await leadsApi.assignLead(id, adminId);
    } catch {
      setLeads(previous);
      setError('Could not update who owns this lead. Please try again.');
    }
  }
  const [, setTick] = useState(0);
  const mounted = useRef(true);

  const newCount = leads.filter((l) => l.status === 'new').length;
  // The tab title doubles as a passive alert: "(3) Leads Inbox" while unanswered leads exist.
  useDocumentTitle(newCount ? `(${newCount}) Leads Inbox` : 'Leads Inbox');

  function load() {
    leadsApi
      .getAllLeads()
      .then((l) => { if (mounted.current) { setLeads(l); setError(''); } })
      .catch(() => { if (mounted.current) setError('Could not load leads. Retrying automatically.'); })
      .finally(() => { if (mounted.current) setLoading(false); });
  }

  useEffect(() => {
    mounted.current = true;
    load();
    // Poll so new inquiries appear without a manual refresh, and waiting times stay current.
    const id = window.setInterval(() => { load(); setTick((t) => t + 1); }, REFRESH_MS);
    return () => { mounted.current = false; window.clearInterval(id); };
  }, []);

  async function handleStatusChange(id: string, status: LeadStatus) {
    const previous = leads;
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
    try {
      await leadsApi.updateLeadStatus(id, status);
    } catch {
      setLeads(previous);
      setError('Could not update that lead. Please try again.');
    }
  }

  const visible = sortLeadsForInbox(
    filter === 'all' ? leads
      : filter === 'open' ? leads.filter((l) => l.status !== 'closed')
      : filter === 'mine' ? leads.filter((l) => l.assigned_admin_id === myId && l.status !== 'closed')
      : leads.filter((l) => l.status === filter)
  );
  const overdue = leads.filter((l) => l.status === 'new' && waitingTime(l.created_at).urgency === 'overdue').length;

  return (
    <RoleShell navItems={ADMIN_NAV}>
      <div className="flex items-start justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Leads Inbox</h1>
          <p className="text-sm text-gray-500 mt-1">
            {newCount === 0 ? 'Every inquiry has been answered.' : `${newCount} waiting for a call back${overdue ? ` — ${overdue} over a day old` : ''}.`}
          </p>
        </div>
        <Select aria-label="Filter leads" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="max-w-[180px]">
          <option value="open">Open (not closed)</option>
          <option value="mine">Mine (open)</option>
          <option value="all">All leads</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </Select>
      </div>

      {error && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{error}</p>}

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : visible.length === 0 ? (
        <EmptyState title="No leads here" subtitle="Buyer inquiries on any listing — broker or owner — show up here first." />
      ) : (
        <div className="card divide-y">
          {visible.map((l) => {
            const wait = waitingTime(l.created_at);
            const p = l.property;
            const lister = p?.lister;
            const greeting = `Hi ${l.name.split(' ')[0]}, this is propclop about your inquiry${p ? ` on ${p.title}` : ''}.`;
            return (
              <div key={l.id} className="p-4 flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <p className="font-semibold text-gray-900">{l.name}</p>
                    <Badge value={l.status} />
                    {l.status === 'new' && (
                      <span className={`text-xs font-semibold border rounded-full px-2 py-0.5 ${URGENCY_STYLE[wait.urgency]}`}>
                        Waiting {wait.label}
                      </span>
                    )}
                    {p && <Badge value={p.listing_source} />}
                  </div>
                  <div className="flex items-center gap-3 flex-wrap text-sm">
                    <span className="text-gray-700">{l.phone}</span>
                    <a href={telLink(l.phone)} className="font-semibold text-brand-900 hover:underline">Call</a>
                    <a href={whatsappLink(l.phone, greeting)} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-900 hover:underline">WhatsApp</a>
                    {l.email && <a href={`mailto:${l.email}`} className="text-gray-500 hover:underline">{l.email}</a>}
                  </div>
                  {p && (
                    <p className="text-sm text-gray-700 mt-2">
                      Re: <Link to={`/listing/${p.id}`} className="underline hover:text-gray-900">{p.title}</Link>
                      {' '}· {formatListingPrice(p.price, p.listing_type)}{p.location ? ` · ${p.location}` : ''}
                    </p>
                  )}
                  {lister && (
                    <p className="text-xs text-gray-500 mt-1">
                      Listed by {lister.business_name || lister.name} ({lister.role}){lister.phone ? ` · ${lister.phone}` : ''}
                    </p>
                  )}
                  {l.message && <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-md px-3 py-2 whitespace-pre-line">“{l.message}”</p>}
                  <p className="text-xs text-gray-400 mt-2">Received {new Date(l.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  <p className="text-xs mt-1">
                    {l.assigned_admin_id ? (
                      <>
                        <span className="text-gray-600">Handled by <strong>{l.assigned_admin_id === myId ? 'you' : adminNames[l.assigned_admin_id] || 'a teammate'}</strong></span>
                        {l.assigned_admin_id === myId && (
                          <button onClick={() => handleAssign(l.id, null)} className="ml-2 text-gray-400 hover:text-gray-700 underline">Release</button>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="text-gray-400">Unassigned</span>
                        {myId && <button onClick={() => handleAssign(l.id, myId)} className="ml-2 font-semibold text-brand-900 hover:underline">Take it</button>}
                      </>
                    )}
                  </p>
                  <LeadNotes lead={l} onSaved={load} />
                </div>
                <div className="lg:w-44 shrink-0">
                  <Select aria-label={`Status for ${l.name}`} value={l.status} onChange={(e) => handleStatusChange(l.id, e.target.value as LeadStatus)}>
                    {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </Select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </RoleShell>
  );
}
