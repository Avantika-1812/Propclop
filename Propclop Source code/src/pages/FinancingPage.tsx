import React, { useEffect, useState } from 'react';
import { formatPrice } from '../lib/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { Contact, FinancingCheck } from '../types';
import * as financingApi from '../api/financing';
import * as contactsApi from '../api/contacts';
import { Button } from '../components/shared/Button';
import { Input, Select } from '../components/shared/Input';
import { Badge } from '../components/shared/Badge';
import { EmptyState } from '../components/shared/EmptyState';
import { usePlan } from '../hooks/usePlan';
import { UpgradeGate } from '../components/shared/UpgradeGate';

const EMPTY_FORM = {
  contactId: '', monthlyIncome: '', existingEmi: '0', loanAmount: '', tenureYears: '20', interestRate: '8.5',
};

export function FinancingPage() {
  useDocumentTitle('Buyer Financing');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [checks, setChecks] = useState<FinancingCheck[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState<{ maxEligibleLoan: number; verdict: 'likely' | 'unlikely'; tips: string[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const { limits, loading: planLoading } = usePlan();

  function load() {
    contactsApi.getContacts().then(setContacts);
    financingApi.getFinancingChecks().then(setChecks);
  }
  useEffect(load, []);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      monthly_income: Number(form.monthlyIncome),
      existing_emi: Number(form.existingEmi),
      loan_amount_requested: Number(form.loanAmount),
      tenure_years: Number(form.tenureYears),
      interest_rate: Number(form.interestRate),
    };
    const { maxEligibleLoan, verdict } = financingApi.calculateFinancing(input);
    const tips = verdict === 'unlikely' ? financingApi.getImprovementTips(input, maxEligibleLoan) : [];
    setResult({ maxEligibleLoan, verdict, tips });
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    try {
      await financingApi.createFinancingCheck({
        contact_id: form.contactId || undefined,
        monthly_income: Number(form.monthlyIncome),
        existing_emi: Number(form.existingEmi),
        loan_amount_requested: Number(form.loanAmount),
        tenure_years: Number(form.tenureYears),
        interest_rate: Number(form.interestRate),
      });
      setForm(EMPTY_FORM);
      setResult(null);
      load();
    } finally {
      setSaving(false);
    }
  }

  if (planLoading) return null;
  if (!limits.buyerFinancing) return <UpgradeGate feature="Buyer Financing Checks" />;

  return (
    <div className="flex flex-col gap-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Buyer Financing Pre-Check</h1>
        <p className="text-sm text-gray-500">Quick eligibility estimate before pitching a property — not a bank guarantee.</p>
      </div>

      <div className="card p-4">
        <form onSubmit={handleCalculate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select label="Contact (optional)" value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })}>
            <option value="">No contact linked</option>
            {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <div />
          <Input label="Monthly Income (₹)" type="number" required value={form.monthlyIncome} onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })} />
          <Input label="Existing Monthly EMIs (₹)" type="number" value={form.existingEmi} onChange={(e) => setForm({ ...form, existingEmi: e.target.value })} />
          <Input label="Loan Amount Needed (₹)" type="number" required value={form.loanAmount} onChange={(e) => setForm({ ...form, loanAmount: e.target.value })} />
          <Input label="Tenure (years)" type="number" value={form.tenureYears} onChange={(e) => setForm({ ...form, tenureYears: e.target.value })} />
          <Input label="Interest Rate (% p.a.)" type="number" step="0.1" value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: e.target.value })} />
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full sm:w-auto">Check Eligibility</Button>
          </div>
        </form>

        {result && (
          <div className="mt-4 border-t pt-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Badge value={result.verdict} />
              <span className="text-sm font-medium">
                {result.verdict === 'likely' ? 'Likely to be approved' : 'Unlikely at requested amount'}
              </span>
            </div>
            <p className="text-sm text-gray-600">Estimated max eligible loan: <strong>{formatPrice(result.maxEligibleLoan)}</strong></p>
            {result.tips.length > 0 && (
              <ul className="text-sm text-gray-600 list-disc list-inside">
                {result.tips.map((tip, i) => <li key={i}>{tip}</li>)}
              </ul>
            )}
            <Button variant="secondary" onClick={handleSave} disabled={saving} className="mt-2 w-fit">
              {saving ? 'Saving...' : 'Save this check'}
            </Button>
          </div>
        )}
      </div>

      <div>
        <h2 className="font-semibold mb-2">Past Checks</h2>
        {checks.length === 0 ? (
          <EmptyState title="No checks saved yet" subtitle="Run a check above and save it to keep a record." />
        ) : (
          <div className="card divide-y">
            {checks.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-medium">Requested {formatPrice(c.loan_amount_requested)}</p>
                  <p className="text-xs text-gray-500">Eligible up to {formatPrice(c.max_eligible_loan)} • {new Date(c.created_at).toLocaleDateString('en-IN')}</p>
                </div>
                <Badge value={c.verdict} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
