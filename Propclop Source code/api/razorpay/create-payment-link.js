


import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PLAN_PRICES = { growth: 79900, scale: 199900 }; // in paise (₹799, ₹1,999)
const BOOST_PRICE = 49900; // ₹499 per 14-day boost

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Missing Authorization header' });
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  const { id: userId, email } = userData.user;
  if (!email) {
    return res.status(400).json({ error: 'Account has no email on file' });
  }

  const { type, plan, propertyId } = req.body;

  let amount, description, notes;

  if (type === 'boost') {
    if (!propertyId) {
      return res.status(400).json({ error: 'Missing propertyId' });
    }
    // Verify the caller actually owns this listing before letting them pay to boost it.
    const { data: property, error: propertyError } = await supabaseAdmin
      .from('properties')
      .select('id, user_id, title, is_public, status, verification_status')
      .eq('id', propertyId)
      .single();
    if (propertyError || !property || property.user_id !== userId) {
      return res.status(403).json({ error: 'You do not own this listing' });
    }
    // Never take money to feature a listing buyers can't see.
    if (!property.is_public || property.status !== 'available' || property.verification_status !== 'verified') {
      return res.status(400).json({ error: 'Only live, verified listings can be boosted. Make it public and wait for propclop review first.' });
    }
    amount = BOOST_PRICE;
    description = `Propclop — boost "${property.title}" for 14 days`;
    notes = { user_id: userId, type: 'boost', property_id: propertyId };
  } else {
    amount = PLAN_PRICES[plan];
    if (!amount) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    description = `Propclop — ${plan} plan (monthly)`;
    notes = { user_id: userId, type: 'subscription', plan };
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  try {
    const response = await fetch('https://api.razorpay.com/v1/payment_links', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount,
        currency: 'INR',
        description,
        customer: { email },
        notify: { email: true, sms: false },
        notes,
        // Send people back to where the purchase makes sense, with a flag the page uses to confirm it.
        callback_url: type === 'boost'
          ? `${process.env.PUBLIC_APP_URL}/properties?boosted=1`
          : `${process.env.PUBLIC_APP_URL}/?subscribed=1`,
        callback_method: 'get',
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.description || 'Razorpay error' });
    }

    return res.status(200).json({ short_url: data.short_url });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create payment link' });
  }
}
