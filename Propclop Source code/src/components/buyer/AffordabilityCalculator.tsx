import React, { useState } from 'react';
import { formatPrice } from '../../lib/format';
import { calculateFinancing, getImprovementTips } from '../../api/financing';
import { Input } from '../shared/Input';
import { Button } from '../shared/Button';

const EMPTY_FORM = { monthlyIncome: '', existingEmi: '0', loanAmount: '', tenureYears: '20', interestRate: '8.5' };

export function AffordabilityCalculator() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [result, setResult] = useState<{ maxEligibleLoan: number; verdict: 'likely' | 'unlikely'; tips: string[] } | null>(null);

  function handleCalculate(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      monthly_income: Number(form.monthlyIncome),
      existing_emi: Number(form.existingEmi),
      loan_amount_requested: Number(form.loanAmount),
      tenure_years: Number(form.tenureYears),
      interest_rate: Number(form.interestRate),
    };
    const { maxEligibleLoan, verdict } = calculateFinancing(input);
    const tips = verdict === 'unlikely' ? getImprovementTips(input, maxEligibleLoan) : [];
    setResult({ maxEligibleLoan, verdict, tips });
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 tracking-tight mb-1">Affordability Check</h2>
      <p className="text-sm text-gray-500 mb-6">Estimate the loan amount you'd likely qualify for, based on your income — a useful number to know before you inquire about a home.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-3xl">
        <form onSubmit={handleCalculate} className="flex flex-col gap-3">
          <Input label="Monthly Income (₹)" type="number" required value={form.monthlyIncome} onChange={(e) => setForm({ ...form, monthlyIncome: e.target.value })} />
          <Input label="Existing Monthly EMIs (₹)" type="number" value={form.existingEmi} onChange={(e) => setForm({ ...form, existingEmi: e.target.value })} />
          <Input label="Loan Amount You Want (₹)" type="number" required value={form.loanAmount} onChange={(e) => setForm({ ...form, loanAmount: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Tenure (years)" type="number" value={form.tenureYears} onChange={(e) => setForm({ ...form, tenureYears: e.target.value })} />
            <Input label="Interest Rate (%)" type="number" step="0.1" value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: e.target.value })} />
          </div>
          <Button type="submit" className="mt-2">Calculate</Button>
        </form>

        {result && (
          <div className="card p-5 h-fit">
            <p className="text-sm text-gray-500 mb-1">You're likely eligible for up to</p>
            <p className="font-serif text-2xl font-medium text-gray-900 mb-3">{formatPrice(result.maxEligibleLoan)}</p>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${result.verdict === 'likely' ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
              {result.verdict === 'likely' ? 'Within your budget' : 'Above your current eligibility'}
            </span>
            {result.tips.length > 0 && (
              <ul className="mt-4 flex flex-col gap-2 text-sm text-gray-600 list-disc list-inside">
                {result.tips.map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
            <p className="text-xs text-gray-400 mt-4">This is an estimate based on standard lending rules of thumb, not an offer from any lender.</p>
          </div>
        )}
      </div>
    </div>
  );
}
