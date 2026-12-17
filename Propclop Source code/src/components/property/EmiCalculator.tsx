import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { EMI_ASSUMPTIONS, loanBreakdown } from '../../lib/finance';
import { formatPrice } from '../../lib/format';

function Slider({
  label, value, display, min, max, step, onChange,
}: { label: string; value: number; display: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <label htmlFor={id} className="text-sm text-gray-600">{label}</label>
        <span className="text-sm font-semibold text-gray-900">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-brand-900"
      />
    </div>
  );
}

// Interactive version of the listing's EMI estimate: buyers can try their own down payment,
// rate and tenure. Defaults match EMI_ASSUMPTIONS so the headline number doesn't jump on open.
export function EmiCalculator({ price, showAffordLink }: { price: number; showAffordLink?: boolean }) {
  const [downPct, setDownPct] = useState(EMI_ASSUMPTIONS.downPaymentPct);
  const [rate, setRate] = useState(EMI_ASSUMPTIONS.annualRatePct);
  const [years, setYears] = useState(EMI_ASSUMPTIONS.tenureYears);
  const b = loanBreakdown(price, { downPaymentPct: downPct, annualRatePct: rate, tenureYears: years });
  const interestShare = b.loanAmount ? Math.round((b.totalInterest / (b.loanAmount + b.totalInterest)) * 100) : 0;

  return (
    <div className="border border-gray-200 rounded-lg p-5">
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Estimated EMI</p>
      <p className="font-serif text-3xl font-medium text-gray-900" aria-live="polite">
        ₹{b.emi.toLocaleString('en-IN')}<span className="text-base text-gray-500">/month</span>
      </p>
      <p className="text-xs text-gray-500 mt-1 mb-5">
        Loan of {formatPrice(b.loanAmount)} over {years} years at {rate}%.
      </p>

      <div className="grid sm:grid-cols-3 gap-5">
        <Slider label="Down payment" value={downPct} display={`${downPct}% · ${formatPrice(b.downPayment)}`} min={10} max={90} step={5} onChange={setDownPct} />
        <Slider label="Interest rate" value={rate} display={`${rate}%`} min={6.5} max={13} step={0.05} onChange={(v) => setRate(Number(v.toFixed(2)))} />
        <Slider label="Tenure" value={years} display={`${years} years`} min={5} max={30} step={1} onChange={setYears} />
      </div>

      {b.loanAmount > 0 && (
        <div className="mt-5 pt-4 border-t border-gray-100">
          <div className="flex h-2 rounded-full overflow-hidden bg-gray-100" aria-hidden="true">
            <div className="bg-brand-900" style={{ width: `${100 - interestShare}%` }} />
            <div className="bg-accent-500" style={{ width: `${interestShare}%` }} />
          </div>
          <dl className="grid grid-cols-2 gap-2 mt-3 text-sm">
            <div><dt className="text-gray-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-900 inline-block" />Principal</dt><dd className="font-medium text-gray-900">{formatPrice(b.loanAmount)}</dd></div>
            <div><dt className="text-gray-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-accent-500 inline-block" />Total interest</dt><dd className="font-medium text-gray-900">{formatPrice(b.totalInterest)}</dd></div>
          </dl>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-4">An estimate only. Your actual rate depends on your lender and credit profile; most banks fund up to 80% of a home's value.</p>
      {showAffordLink && (
        <Link to="/?tab=afford" className="text-xs font-medium text-brand-900 underline mt-2 inline-block">Check what you can afford →</Link>
      )}
    </div>
  );
}
