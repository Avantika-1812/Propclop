import React, { useState } from 'react';
import { Modal } from '../shared/Modal';
import { Button } from '../shared/Button';
import { REPORT_REASONS, ReportReason, submitReport } from '../../api/listingReports';

export function ReportListing({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError('Pick what\'s wrong with this listing.');
    setError('');
    setSending(true);
    try {
      await submitReport(propertyId, reason, details);
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Could not send your report.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-xs text-gray-400 hover:text-gray-700 underline mt-4">
        Report this listing
      </button>
      {open && (
        <Modal title="Report this listing" onClose={() => setOpen(false)}>
          {sent ? (
            <div className="text-sm text-gray-700">
              <p className="mb-4">Thanks — the propclop team will look into it. Listings that turn out to be inaccurate are corrected or taken down.</p>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm text-gray-600 mb-2">What's wrong with it?</legend>
                {REPORT_REASONS.map((r) => (
                  <label key={r.value} className="flex items-center gap-2 text-sm text-gray-800">
                    <input type="radio" name="report-reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} />
                    {r.label}
                  </label>
                ))}
              </fieldset>
              <textarea
                aria-label="More details (optional)"
                placeholder="More details (optional)"
                maxLength={1000}
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-brand-900 focus:border-brand-900"
              />
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send report'}</Button>
              <p className="text-xs text-gray-400">Reports go only to the propclop team, not to the seller.</p>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
