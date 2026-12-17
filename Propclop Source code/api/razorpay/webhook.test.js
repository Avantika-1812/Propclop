import crypto from 'crypto';
import { Readable } from 'stream';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { extendFrom } from '../_lib/billing.js';

// ---- In-memory stand-in for the Supabase tables the webhook touches ----
const db = { processed_payments: [], properties: [], subscriptions: [] };
const failures = { propertiesUpdate: false };

function table(name) {
  const rows = db[name];
  let filter = () => true;
  const builder = {
    select() { return builder; },
    eq(col, val) { const prev = filter; filter = (r) => prev(r) && r[col] === val; return builder; },
    single: async () => ({ data: rows.find(filter) ?? null, error: rows.find(filter) ? null : { code: 'PGRST116' } }),
    maybeSingle: async () => ({ data: rows.find(filter) ?? null, error: null }),
    insert: async (row) => {
      if (name === 'processed_payments' && rows.some((r) => r.payment_id === row.payment_id)) return { error: { code: '23505' } };
      rows.push({ ...row });
      return { error: null };
    },
    update(changes) {
      return {
        eq: async (col, val) => {
          if (name === 'properties' && failures.propertiesUpdate) return { error: { message: 'db down' } };
          rows.filter((r) => r[col] === val).forEach((r) => Object.assign(r, changes));
          return { error: null };
        },
      };
    },
    upsert: async (row) => {
      const existing = rows.find((r) => r.user_id === row.user_id);
      if (existing) Object.assign(existing, row); else rows.push({ ...row });
      return { error: null };
    },
    delete() {
      return { eq: async (col, val) => { db[name] = db[name].filter((r) => r[col] !== val); return { error: null }; } };
    },
  };
  return builder;
}

vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: (name) => table(name) }) }));

const SECRET = 'test-webhook-secret';
process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
const { default: handler } = await import('./webhook.js');

function deliver(event, { badSignature = false } = {}) {
  const body = JSON.stringify(event);
  const signature = badSignature ? 'nope' : crypto.createHmac('sha256', SECRET).update(body).digest('hex');
  const req = Object.assign(Readable.from([Buffer.from(body)]), { method: 'POST', headers: { 'x-razorpay-signature': signature } });
  const res = { code: 0, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  return handler(req, res).then(() => res);
}

const paid = (paymentId, notes) => ({
  event: 'payment_link.paid',
  payload: { payment_link: { entity: { notes } }, payment: { entity: { id: paymentId } } },
});

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  db.processed_payments = [];
  db.properties = [{ id: 'home-1', boosted_until: null }];
  db.subscriptions = [];
  failures.propertiesUpdate = false;
});

describe('extendFrom', () => {
  const now = new Date('2026-11-15T00:00:00Z');
  it('starts from now when nothing is active', () => {
    expect(extendFrom(null, 14, now).toISOString()).toBe('2026-11-29T00:00:00.000Z');
  });
  it('keeps remaining days when renewing early', () => {
    expect(extendFrom('2026-11-20T00:00:00Z', 14, now).toISOString()).toBe('2026-12-04T00:00:00.000Z');
  });
  it('ignores an end date already in the past', () => {
    expect(extendFrom('2026-11-01T00:00:00Z', 14, now).toISOString()).toBe('2026-11-29T00:00:00.000Z');
  });
});

describe('razorpay webhook', () => {
  it('rejects a bad signature without touching the database', async () => {
    const res = await deliver(paid('pay_1', { type: 'boost', property_id: 'home-1' }), { badSignature: true });
    expect(res.code).toBe(400);
    expect(db.properties[0].boosted_until).toBeNull();
  });

  it('activates a 14-day boost', async () => {
    const res = await deliver(paid('pay_1', { type: 'boost', property_id: 'home-1' }));
    expect(res.code).toBe(200);
    const days = (new Date(db.properties[0].boosted_until).getTime() - Date.now()) / DAY;
    expect(days).toBeGreaterThan(13.9);
    expect(days).toBeLessThan(14.1);
  });

  it('extends an active boost instead of restarting it', async () => {
    db.properties[0].boosted_until = new Date(Date.now() + 5 * DAY).toISOString();
    await deliver(paid('pay_2', { type: 'boost', property_id: 'home-1' }));
    const days = (new Date(db.properties[0].boosted_until).getTime() - Date.now()) / DAY;
    expect(days).toBeGreaterThan(18.9);
    expect(days).toBeLessThan(19.1);
  });

  it('ignores a duplicate delivery of the same payment', async () => {
    await deliver(paid('pay_3', { type: 'boost', property_id: 'home-1' }));
    const after1 = db.properties[0].boosted_until;
    const res = await deliver(paid('pay_3', { type: 'boost', property_id: 'home-1' }));
    expect(res.body).toEqual({ received: true, duplicate: true });
    expect(db.properties[0].boosted_until).toBe(after1);
  });

  it('returns 500 and releases the claim when activation fails, so a retry succeeds', async () => {
    failures.propertiesUpdate = true;
    const first = await deliver(paid('pay_4', { type: 'boost', property_id: 'home-1' }));
    expect(first.code).toBe(500);
    expect(db.processed_payments).toHaveLength(0);

    failures.propertiesUpdate = false;
    const retry = await deliver(paid('pay_4', { type: 'boost', property_id: 'home-1' }));
    expect(retry.code).toBe(200);
    expect(db.properties[0].boosted_until).not.toBeNull();
  });

  it('renewing the same plan early keeps unused days; switching plans starts fresh', async () => {
    db.subscriptions = [{ user_id: 'u1', plan: 'growth', status: 'active', current_period_end: new Date(Date.now() + 10 * DAY).toISOString() }];
    await deliver(paid('pay_5', { user_id: 'u1', plan: 'growth' }));
    let days = (new Date(db.subscriptions[0].current_period_end).getTime() - Date.now()) / DAY;
    expect(Math.round(days)).toBe(40);

    await deliver(paid('pay_6', { user_id: 'u1', plan: 'scale' }));
    days = (new Date(db.subscriptions[0].current_period_end).getTime() - Date.now()) / DAY;
    expect(Math.round(days)).toBe(30);
    expect(db.subscriptions[0].plan).toBe('scale');
  });
});
