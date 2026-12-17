import React from 'react';
import { useSearchParams } from 'react-router-dom';

// Razorpay sends the customer back with ?subscribed=1 or ?boosted=1. Activation happens a moment
// later via the webhook, so confirm the payment and set expectations rather than showing stale state.
export function PaymentReturnBanner({ param, message }: { param: 'subscribed' | 'boosted'; message: string }) {
  const [params, setParams] = useSearchParams();
  if (params.get(param) !== '1') return null;

  function dismiss() {
    const next = new URLSearchParams(params);
    next.delete(param);
    setParams(next, { replace: true });
  }

  return (
    <div role="status" className="text-sm text-green-800 bg-green-50 border border-green-100 rounded-lg px-4 py-3 flex items-start justify-between gap-3 mb-4">
      <span>
        <strong className="font-semibold">Payment received — thank you.</strong> {message}
      </span>
      <button onClick={dismiss} aria-label="Dismiss" className="text-green-600 hover:text-green-900">×</button>
    </div>
  );
}
