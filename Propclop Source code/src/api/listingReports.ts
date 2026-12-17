import { supabase } from '../lib/supabaseClient';

export type ReportReason = 'sold_or_unavailable' | 'wrong_details' | 'suspected_fraud' | 'duplicate' | 'other';

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'sold_or_unavailable', label: 'Already sold or rented' },
  { value: 'wrong_details', label: 'Wrong price, photos or details' },
  { value: 'suspected_fraud', label: 'Looks like a scam or fake listing' },
  { value: 'duplicate', label: 'Duplicate of another listing' },
  { value: 'other', label: 'Something else' },
];

export const REASON_LABEL: Record<ReportReason, string> = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label])
) as Record<ReportReason, string>;

export interface ListingReport {
  id: string;
  property_id: string;
  reason: ReportReason;
  details: string | null;
  status: 'open' | 'resolved';
  created_at: string;
  property?: { id: string; title: string; location: string | null; listing_source: string } | null;
}

// Missing table (phase16 not run yet) → a friendly message instead of a Postgres error.
function friendly(error: { code?: string; message: string }): Error {
  if (error.code === '42P01' || error.code === 'PGRST205') return new Error('Reporting isn\'t available right now. Please try again later.');
  return new Error(error.message);
}

export async function submitReport(propertyId: string, reason: ReportReason, details: string): Promise<void> {
  const { error } = await supabase
    .from('listing_reports')
    .insert({ property_id: propertyId, reason, details: details.trim() || null });
  if (error) throw friendly(error);
}

// --- Admin ---

export async function getOpenReports(): Promise<ListingReport[]> {
  const { data, error } = await supabase
    .from('listing_reports')
    .select('*, property:properties(id, title, location, listing_source)')
    .eq('status', 'open')
    .order('created_at', { ascending: true });
  if (error) throw friendly(error);
  return data as unknown as ListingReport[];
}

export async function resolveReport(id: string): Promise<void> {
  const { error } = await supabase.from('listing_reports').update({ status: 'resolved' }).eq('id', id);
  if (error) throw friendly(error);
}
