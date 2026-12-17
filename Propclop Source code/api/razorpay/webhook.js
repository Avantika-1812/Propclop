
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { extendFrom } from '../_lib/billing.js';

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function verifySignature(rawBody, signature, secret) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const signatureBuf = Buffer.from(signature, 'utf8');
  if (expectedBuf.length !== signatureBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
}

export const config = {
  api: { bodyParser: false },
};

async function getRawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawBody = await getRawBody(req);
  const signature = req.headers['x-razorpay-signature'];
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!signature || !verifySignature(rawBody, signature, secret)) {
    return res.status(400).json({ error: 'Invalid signature' });
  }

  const event = JSON.parse(rawBody);

  if (event.event === 'payment_link.paid') {
    const paymentLink = event.payload.payment_link.entity;
    const payment = event.payload.payment.entity;
    const { user_id, type, plan, property_id } = paymentLink.notes || {};
    const kind = type === 'boost' ? 'boost' : 'subscription';

    // Process each payment exactly once (see supabase/phase15). If the table doesn't exist
    // yet, fall through and process anyway rather than refusing a real payment.
    const claim = await supabaseAdmin.from('processed_payments').insert({ payment_id: payment.id, kind });
    if (claim.error && claim.error.code === '23505') {
      return res.status(200).json({ received: true, duplicate: true });
    }
    const claimed = !claim.error;

    try {
      if (type === 'boost' && property_id) {
        const { data: current, error: readError } = await supabaseAdmin
          .from('properties').select('boosted_until').eq('id', property_id).single();
        if (readError) throw readError;
        const { error } = await supabaseAdmin
          .from('properties')
          .update({ boosted_until: extendFrom(current?.boosted_until, 14).toISOString() })
          .eq('id', property_id);
        if (error) throw error;
      } else if (user_id && plan) {
        const { data: existing } = await supabaseAdmin
          .from('subscriptions').select('plan, status, current_period_end').eq('user_id', user_id).maybeSingle();
        // Renewing the same plan early keeps the unused days; switching plans starts a fresh period.
        const keepRemaining = existing && existing.status === 'active' && existing.plan === plan;
        const periodEnd = extendFrom(keepRemaining ? existing.current_period_end : null, 30);
        const { error } = await supabaseAdmin.from('subscriptions').upsert(
          {
            user_id,
            plan,
            status: 'active',
            current_period_end: periodEnd.toISOString(),
            razorpay_payment_id: payment.id,
          },
          { onConflict: 'user_id' }
        );
        if (error) throw error;
      }
    } catch (err) {
      console.error('Failed to activate payment', payment.id, err);
      // Release the claim and return an error so Razorpay retries the delivery.
      if (claimed) await supabaseAdmin.from('processed_payments').delete().eq('payment_id', payment.id);
      return res.status(500).json({ error: 'Activation failed; will retry' });
    }
  }

  return res.status(200).json({ received: true });
}
