import { supabase } from '../lib/supabaseClient';

export async function createBoostPaymentLink(propertyId: string): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('You must be signed in to boost a listing');

  const res = await fetch('/api/razorpay/create-payment-link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ type: 'boost', propertyId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not start checkout');
  return data.short_url;
}
