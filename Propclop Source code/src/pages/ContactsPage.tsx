import React, { useEffect, useState } from 'react';
import { formatPrice } from '../lib/format';
import { whatsappLink } from '../lib/phone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Contact, ContactType, ContactStatus } from '../types';
import * as contactsApi from '../api/contacts';
import { Button } from '../components/shared/Button';
import { Input, Select, TextArea } from '../components/shared/Input';
import { Modal } from '../components/shared/Modal';
import { Badge } from '../components/shared/Badge';
import { EmptyState } from '../components/shared/EmptyState';
import { usePlan } from '../hooks/usePlan';
import { Link } from 'react-router-dom';

const EMPTY_FORM = {
  name: '', phone: '', email: '', type: 'buyer' as ContactType,
  budgetMin: '', budgetMax: '', preferredAreas: '', requirements: '', status: 'active' as ContactStatus,
};

export function ContactsPage() {
  useDocumentTitle('Contacts');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selected, setSelected] = useState<Contact | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState('');
  const [formError, setFormError] = useState('');
  const { limits } = usePlan();

  function load() {
    contactsApi.getContacts().then(setContacts).finally(() => setLoading(false));
  }
  useEffect(load, []);

  const atLimit = limits.contacts !== null && contacts.length >= limits.contacts;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (form.budgetMin && form.budgetMax && Number(form.budgetMin) > Number(form.budgetMax)) {
      setFormError('Minimum budget is higher than the maximum.');
      return;
    }
    try {
      await contactsApi.createContact({
        name: form.name, phone: form.phone, email: form.email || undefined, type: form.type,
        budget_min: form.budgetMin ? Number(form.budgetMin) : undefined,
        budget_max: form.budgetMax ? Number(form.budgetMax) : undefined,
        preferred_areas: form.preferredAreas || undefined,
        requirements: form.requirements || undefined,
        status: form.status,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } catch (err: any) {
      setFormError(err.message || 'Could not save contact');
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setNoteError('');
    try {
      await contactsApi.addContactNote(selected.id, noteText.trim());
      setSelected(await contactsApi.getContact(selected.id));
      setNoteText('');
      load();
    } catch (err: any) {
      setNoteError(err?.message || 'Could not save this note.'); // keep the text so nothing is lost
    }
  }

  const filtered = contacts.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search);
    const matchesType = typeFilter === 'all' || c.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Contacts</h1>
        <Button onClick={() => (atLimit ? setFormError('limit') : setShowForm(true))}>+ Add Contact</Button>
      </div>
      {atLimit && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          You've reached the Free plan's 20-contact limit. <Link to="/pricing" className="underline font-medium">Upgrade to Growth</Link> for unlimited contacts.
        </p>
      )}

      <div className="flex gap-2 flex-wrap">
        <Input placeholder="Search by name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="max-w-[160px]">
          <option value="all">All Types</option>
          <option value="buyer">Buyer</option>
          <option value="seller">Seller</option>
          <option value="investor">Investor</option>
        </Select>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading contacts...</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="No contacts yet" subtitle="Add your first client to get started." />
      ) : (
        <div className="card divide-y">
          {filtered.map((c) => (
            <div key={c.id} className="p-4 flex items-center justify-between gap-3 flex-wrap cursor-pointer hover:bg-gray-50" onClick={() => setSelected(c)}>
              <div>
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-gray-500">{c.phone} {c.email ? `• ${c.email}` : ''}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge value={c.type} />
                <Badge value={c.status} />
                <a href={whatsappLink(c.phone)} target="_blank" rel="noreferrer"
                  onClick={(e) => e.stopPropagation()} className="text-green-600 text-sm font-medium hover:underline">
                  WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <Modal title="Add Contact" onClose={() => setShowForm(false)}>
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Input label="Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as ContactType })}>
              <option value="buyer">Buyer</option>
              <option value="seller">Seller</option>
              <option value="investor">Investor</option>
            </Select>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Budget Min (₹)" type="number" value={form.budgetMin} onChange={(e) => setForm({ ...form, budgetMin: e.target.value })} />
              <Input label="Budget Max (₹)" type="number" value={form.budgetMax} onChange={(e) => setForm({ ...form, budgetMax: e.target.value })} />
            </div>
            <Input label="Preferred Areas" placeholder="e.g. Andheri, Powai" value={form.preferredAreas} onChange={(e) => setForm({ ...form, preferredAreas: e.target.value })} />
            <TextArea label="Requirements" value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
            {formError && formError !== 'limit' && <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{formError}</p>}
            <Button type="submit" className="mt-2">Save Contact</Button>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-gray-600">{selected.phone} {selected.email ? `• ${selected.email}` : ''}</p>
            <div className="flex gap-2"><Badge value={selected.type} /><Badge value={selected.status} /></div>
            {selected.requirements && <p className="text-sm"><strong>Requirements:</strong> {selected.requirements}</p>}
            {(selected.budget_min || selected.budget_max) ? (
              <p className="text-sm"><strong>Budget:</strong> {selected.budget_min && selected.budget_max ? `${formatPrice(selected.budget_min)} – ${formatPrice(selected.budget_max)}` : selected.budget_max ? `Up to ${formatPrice(selected.budget_max)}` : `From ${formatPrice(selected.budget_min!)}`}</p>
            ) : null}
            <div className="border-t pt-3">
              <h3 className="font-medium mb-2">Notes</h3>
              <form onSubmit={handleAddNote} className="flex gap-2 mb-3">
                <Input placeholder="Add a note..." value={noteText} onChange={(e) => setNoteText(e.target.value)} className="flex-1" />
                <Button type="submit">Add</Button>
              </form>
              {noteError && <p role="alert" className="text-xs text-red-600 -mt-2 mb-2">{noteError}</p>}
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                {selected.notes?.length ? selected.notes.map((n) => (
                  <div key={n.id} className="text-sm bg-gray-50 rounded-lg p-2.5">
                    <p>{n.content}</p>
                    <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString('en-IN')}</p>
                  </div>
                )) : <p className="text-sm text-gray-400">No notes yet.</p>}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
