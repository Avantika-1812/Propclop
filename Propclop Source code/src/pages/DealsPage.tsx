import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Deal, DealStage, Contact, TeamMember, DealDocument } from '../types';
import * as dealsApi from '../api/deals';
import * as contactsApi from '../api/contacts';
import * as teamApi from '../api/team';
import * as documentsApi from '../api/documents';
import { Button } from '../components/shared/Button';
import { Input, Select } from '../components/shared/Input';
import { Modal } from '../components/shared/Modal';
import { Badge } from '../components/shared/Badge';
import { usePlan } from '../hooks/usePlan';
import { Link } from 'react-router-dom';
import { formatPrice } from '../lib/format';

const STAGES: { key: DealStage; label: string }[] = [
  { key: 'inquiry', label: 'Inquiry' },
  { key: 'site_visit', label: 'Site Visit' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'closing', label: 'Closing' },
  { key: 'closed', label: 'Closed' },
  { key: 'lost', label: 'Lost' },
];

const EMPTY_FORM = { contactId: '', propertyName: '', propertyValue: '', commissionPercent: '2' };

export function DealsPage() {
  useDocumentTitle('Deals');
  const [deals, setDeals] = useState<Deal[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selected, setSelected] = useState<Deal | null>(null);
  const [documents, setDocuments] = useState<DealDocument[]>([]);
  const [newDocName, setNewDocName] = useState('');
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const { limits } = usePlan();

  function load() {
    dealsApi.getDeals().then(setDeals);
    contactsApi.getContacts().then(setContacts);
    teamApi.getTeamMembers().then(setTeam);
  }
  useEffect(load, []);

  const activeDealCount = deals.filter((d) => d.stage !== 'closed' && d.stage !== 'lost').length;
  const atLimit = limits.activeDeals !== null && activeDealCount >= limits.activeDeals;

  async function loadDocuments(dealId: string) {
    const docs = await documentsApi.getDocuments(dealId);
    setDocuments(docs);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    try {
      await dealsApi.createDeal({
        contact_id: form.contactId || undefined,
        property_name: form.propertyName,
        property_value: Number(form.propertyValue),
        commission_percent: Number(form.commissionPercent),
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } catch (err: any) {
      setFormError(err.message || 'Could not save deal');
    }
  }

  // Every write here can be refused by the database (plan limits, permissions, network),
  // so surface the reason instead of letting the board silently snap back.
  async function run(action: () => Promise<unknown>, fallback: string) {
    setActionError('');
    try {
      await action();
    } catch (err: any) {
      setActionError(err?.message || fallback);
    }
  }

  async function refreshSelected(dealId: string) {
    if (selected?.id === dealId) setSelected(await dealsApi.getDeal(dealId));
  }

  async function handleStageChange(deal: Deal, stage: DealStage) {
    await run(async () => {
      await dealsApi.updateDealStage(deal, stage);
      await refreshSelected(deal.id);
    }, 'Could not move this deal.');
    load();
  }

  async function handleAgentChange(deal: Deal, agentId: string) {
    await run(async () => {
      await dealsApi.assignAgent(deal.id, agentId || null);
      await refreshSelected(deal.id);
    }, 'Could not assign this deal.');
    load();
  }

  async function handleAddDocument(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !newDocName.trim()) return;
    await run(async () => {
      await documentsApi.addDocument(selected.id, newDocName.trim());
      setNewDocName('');
    }, 'Could not add this document.');
    loadDocuments(selected.id);
  }

  async function handleAddChecklist() {
    if (!selected) return;
    // Skip items already on the list so clicking twice doesn't duplicate the checklist.
    const existing = new Set(documents.map((d) => d.name.toLowerCase()));
    await run(async () => {
      for (const name of documentsApi.DEFAULT_DOCUMENT_CHECKLIST) {
        if (!existing.has(name.toLowerCase())) await documentsApi.addDocument(selected.id, name);
      }
    }, 'Could not add the checklist.');
    loadDocuments(selected.id);
  }

  async function handleToggleDoc(doc: DealDocument) {
    await run(() => documentsApi.toggleDocumentStatus(doc.id, doc.status === 'done' ? 'pending' : 'done'), 'Could not update this document.');
    if (selected) loadDocuments(selected.id);
  }

  function openDeal(deal: Deal) {
    setSelected(deal);
    loadDocuments(deal.id);
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Deals Pipeline</h1>
        <Button onClick={() => (atLimit ? setFormError('limit') : setShowForm(true))}>+ Log Deal</Button>
      </div>
      {atLimit && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          You've reached the Free plan's 5-active-deal limit. <Link to="/pricing" className="underline font-medium">Upgrade to Growth</Link> for unlimited deals.
        </p>
      )}

      {actionError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2 flex items-start justify-between gap-3">
          <span>
            {actionError}
            {/limit/i.test(actionError) && <> <Link to="/pricing" className="underline font-medium">See plans</Link></>}
          </span>
          <button onClick={() => setActionError('')} aria-label="Dismiss" className="text-red-400 hover:text-red-700">×</button>
        </p>
      )}

      <div className="flex gap-3 overflow-x-auto pb-2">
        {STAGES.map((stage) => {
          const stageDeals = deals.filter((d) => d.stage === stage.key);
          return (
            <div key={stage.key} className="min-w-[170px] flex-1 bg-gray-50/70 rounded-2xl border border-gray-100 p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-sm text-gray-700">{stage.label}</h3>
                <span className="text-xs text-gray-400 bg-white border border-gray-100 rounded-full px-1.5 py-0.5">{stageDeals.length}</span>
              </div>
              <div className="flex flex-col gap-2">
                {stageDeals.map((deal) => (
                  <div key={deal.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 cursor-pointer hover:shadow-card hover:-translate-y-0.5 transition-all duration-150" onClick={() => openDeal(deal)}>
                    <p className="font-medium text-sm">{deal.property_name}</p>
                    {deal.contact && <p className="text-xs text-gray-500">{deal.contact.name}</p>}
                    <p className="text-sm text-gray-700 mt-1">{formatPrice(deal.property_value)}</p>
                    <p className="text-xs text-brand-700 font-medium">Commission: {formatPrice(deal.expected_commission)}</p>
                    {deal.assigned_agent && <p className="text-xs text-gray-400 mt-1">Agent: {deal.assigned_agent.name}</p>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <Modal title="Log New Deal" onClose={() => setShowForm(false)}>
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Select label="Contact (optional)" value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>
              <option value="">No contact linked</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Input label="Property Name" required value={form.propertyName} onChange={(e) => setForm({ ...form, propertyName: e.target.value })} />
            <Input label="Property Value (₹)" type="number" required value={form.propertyValue} onChange={(e) => setForm({ ...form, propertyValue: e.target.value })} />
            <Input label="Commission %" type="number" step="0.1" value={form.commissionPercent} onChange={(e) => setForm({ ...form, commissionPercent: e.target.value })} />
            {formError && formError !== 'limit' && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{formError}</p>}
            <Button type="submit" className="mt-2">Save Deal</Button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal title={selected.property_name} onClose={() => setSelected(null)}>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Badge value={selected.stage} />
              {selected.contact && <span className="text-sm text-gray-600">{selected.contact.name}</span>}
            </div>
            <p className="text-sm"><strong>Value:</strong> {formatPrice(selected.property_value)}</p>
            <p className="text-sm"><strong>Expected Commission:</strong> {formatPrice(selected.expected_commission)} ({selected.commission_percent}%)</p>

            {actionError && (
              <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                {actionError}
                {/limit/i.test(actionError) && <> <Link to="/pricing" className="underline font-medium">See plans</Link></>}
              </p>
            )}

            <Select label="Move to Stage" value={selected.stage} onChange={(e) => handleStageChange(selected, e.target.value as DealStage)}>
              {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </Select>

            <Select label="Assigned Agent" value={selected.assigned_agent_id || ''} onChange={(e) => handleAgentChange(selected, e.target.value)}>
              <option value="">Unassigned</option>
              {team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>

            <div className="border-t pt-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium">Documents</h3>
                {documents.length === 0 && (
                  <Button variant="secondary" onClick={handleAddChecklist}>Add standard checklist</Button>
                )}
              </div>
              <form onSubmit={handleAddDocument} className="flex gap-2 mb-3">
                <Input placeholder="Add a document..." value={newDocName} onChange={(e) => setNewDocName(e.target.value)} className="flex-1" />
                <Button type="submit">Add</Button>
              </form>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                {documents.length ? documents.map((doc) => (
                  <label key={doc.id} className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg p-2.5 cursor-pointer">
                    <input type="checkbox" checked={doc.status === 'done'} onChange={() => handleToggleDoc(doc)} />
                    <span className={doc.status === 'done' ? 'line-through text-gray-400' : ''}>{doc.name}</span>
                  </label>
                )) : <p className="text-sm text-gray-400">No documents added yet.</p>}
              </div>
            </div>

            <div className="border-t pt-3">
              <h3 className="font-medium mb-2">Activity Log</h3>
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                {selected.activity_logs?.length ? selected.activity_logs.map((log) => (
                  <div key={log.id} className="text-sm bg-gray-50 rounded-lg p-2.5">
                    <p>{log.message}</p>
                    <p className="text-xs text-gray-400">{new Date(log.created_at).toLocaleString('en-IN')}</p>
                  </div>
                )) : <p className="text-sm text-gray-400">No activity yet.</p>}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
