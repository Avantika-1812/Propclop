import { supabase } from '../lib/supabaseClient';

export interface SubscriptionStatus {
  plan: string | null;
}

export async function getSubscriptionStatus(userId: string): Promise<SubscriptionStatus> {
  try {
    const { data: sub } = await supabase.from('subscriptions').select('*').eq('user_id', userId).maybeSingle();
    const now = new Date();
    const hasActivePaidPlan = sub?.status === 'active' && new Date(sub.current_period_end) > now;
    return { plan: hasActivePaidPlan ? sub.plan : null };
  } catch (err) {
    console.error('Error fetching subscription status:', err);
    return { plan: null };
  }
}

export async function createPaymentLink(plan: 'growth' | 'scale'): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('You must be signed in to subscribe');

  const res = await fetch('/api/razorpay/create-payment-link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ type: 'subscription', plan }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not start checkout');
  return data.short_url;
}
