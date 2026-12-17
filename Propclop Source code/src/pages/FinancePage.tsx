import React, { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Payment, Deal } from '../types';
import * as paymentsApi from '../api/payments';
import * as dealsApi from '../api/deals';
import { Button } from '../components/shared/Button';
import { Input, Select } from '../components/shared/Input';
import { Modal } from '../components/shared/Modal';
import { Badge } from '../components/shared/Badge';
import { EmptyState } from '../components/shared/EmptyState';
import { Link } from 'react-router-dom';

const EMPTY_FORM = { dealId: '', amount: '', type: 'advance' as const, paidBy: '', notes: '' };

export function FinancePage() {
  useDocumentTitle('Finance');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [summary, setSummary] = useState({ totalPending: 0, totalReceived: 0, thisMonthReceived: 0 });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  function load() {
    paymentsApi.getPayments().then(setPayments);
    paymentsApi.getFinanceSummary().then(setSummary);
    dealsApi.getDeals().then(setDeals);
  }
  useEffect(load, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!form.dealId) return setFormError('Choose which deal this payment is for.');
    if (!Number.isFinite(amount) || amount <= 0) return setFormError('Enter an amount greater than zero.');
    setSaving(true);
    try {
      await paymentsApi.createPayment({
        deal_id: form.dealId, amount, type: form.type,
        paid_by: form.paidBy.trim() || undefined, notes: form.notes.trim() || undefined,
      });
      setForm(EMPTY_FORM);
      setShowForm(false);
      load();
    } catch (err: any) {
      // Keep the form open with what they typed — a payment that silently fails to save is worse than an error.
      setFormError(err?.message || 'Could not save this payment.');
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkReceived(id: string) {
    setActionError('');
    try {
      await paymentsApi.markPaymentReceived(id);
    } catch (err: any) {
      setActionError(err?.message || 'Could not mark this payment as received.');
    }
    load();
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Finance</h1>
        <Button onClick={() => setShowForm(true)}>+ Add Payment</Button>
      </div>

      {actionError && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{actionError}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card p-4">
          <p className="text-sm text-gray-500">Total Pending</p>
          <p className="text-2xl font-bold text-yellow-600">₹{summary.totalPending.toLocaleString('en-IN')}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Total Received</p>
          <p className="text-2xl font-bold text-green-600">₹{summary.totalReceived.toLocaleString('en-IN')}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Received This Month</p>
          <p className="text-2xl font-bold text-brand-700">₹{summary.thisMonthReceived.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState title="No payments logged yet" subtitle="Add a payment record linked to a deal." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-500">
              <tr><th className="p-3">Deal</th><th className="p-3">Amount</th><th className="p-3">Type</th><th className="p-3">Status</th><th className="p-3">Paid By</th><th className="p-3"></th></tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">{p.deal?.property_name || '—'}</td>
                  <td className="p-3 font-medium">₹{p.amount.toLocaleString('en-IN')}</td>
                  <td className="p-3 capitalize">{p.type}</td>
                  <td className="p-3"><Badge value={p.status} /></td>
                  <td className="p-3">{p.paid_by || '—'}</td>
                  <td className="p-3">
                    {p.status === 'pending' && <Button variant="secondary" onClick={() => handleMarkReceived(p.id)}>Mark Received</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <Modal title="Add Payment" onClose={() => setShowForm(false)}>
          {deals.length === 0 ? (
            <div className="text-sm text-gray-600">
              <p className="mb-3">Payments are logged against a deal, and you don't have any deals yet.</p>
              <Link to="/deals" className="font-semibold text-brand-900 underline">Log your first deal →</Link>
            </div>
          ) : (
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            <Select label="Deal" required value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })}>
              <option value="">Select a deal</option>
              {deals.map((d) => <option key={d.id} value={d.id}>{d.property_name}</option>)}
            </Select>
            <Input label="Amount (₹)" type="number" min={1} inputMode="numeric" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })}>
              <option value="advance">Advance</option>
              <option value="partial">Partial</option>
              <option value="full">Full</option>
            </Select>
            <Input label="Paid By (optional)" value={form.paidBy} onChange={(e) => setForm({ ...form, paidBy: e.target.value })} />
            {formError && <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{formError}</p>}
            <Button type="submit" disabled={saving} className="mt-2">{saving ? 'Saving…' : 'Save Payment'}</Button>
          </form>
          )}
        </Modal>
      )}
    </div>
  );
}
