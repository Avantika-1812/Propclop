# Propclop

A real-estate marketplace for India. Every listing is reviewed by propclop before it goes live.

Four kinds of user share one product:

| Role | What they get |
|---|---|
| **Buyers & renters** | Search verified homes (budget, type, beds, sort), listing pages with EMI estimate and ₹/sqft, saved homes, inquiry tracking, affordability check |
| **Homeowners** | List a home directly; propclop handles every buyer inquiry on their behalf and their contact details are never shown publicly |
| **Brokers** | A full workspace — contacts, deals pipeline, commission tracking, properties, team, market intelligence, buyer financing, reports — plus a public profile and listings |
| **propclop team (admin)** | Listing review queue, leads inbox with response-time tracking, user directory |

Revenue: broker plans (Free / Growth ₹799 / Scale ₹1,999 per month) and ₹499 listing boosts, paid through Razorpay.

**Stack:** React 18 + TypeScript + Vite + Tailwind · Supabase (Postgres, Auth, Storage, Row Level Security) · Vercel (hosting + serverless functions) · Razorpay · Vitest

---

## Set up

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com) (pick the Mumbai region for Indian users).
2. In **SQL Editor**, run these files **in order**. Each one builds on the last:

   | File | What it adds |
   |---|---|
   | `schema.sql` | Profiles, contacts, deals, payments, notes, activity logs |
   | `phase2_schema.sql` | Properties, documents, team |
   | `phase3_schema.sql` | Buyer financing checks |
   | `phase4_schema.sql` | Subscriptions and 14-day trial |
   | `phase5_signup_trigger.sql` | Profile row created automatically at signup |
   | `phase6_public_listings.sql` | Public listings + broker profiles |
   | `phase7_revenue_model.sql` | Listing boosts |
   | `phase8_plan_limits.sql` | Plan limits enforced in the database |
   | `phase9_marketplace.sql` | Roles (broker/owner/buyer/admin), listing verification, leads, saved homes |
   | `phase9b_role_security_fix.sql` | Early role fix (superseded by phase 12, harmless to run) |
   | `phase10_listing_type.sql` | Sale vs rent |
   | `phase11_new_development.sql` | New-development flag |
   | `phase12_security_hardening.sql` | **Required.** Column-level write permissions, verification RPC, lead validation, storage isolation |
   | `phase13_plan_limit_fixes.sql` | Owner listing cap, sold listings free a slot, deal-limit bypass fix |
   | `phase14_broker_rera.sql` | Broker RERA registration numbers |
   | `phase15_lead_rate_limit.sql` | Caps inquiries per listing per hour; images-only, size-capped uploads; processes each Razorpay payment exactly once |
   | `phase16_listing_reports.sql` | "Report this listing" for buyers (reviewed in the admin Listings Queue); admins can fix a user's account type |

3. **Authentication → Providers**: keep Email enabled. Turn "Confirm email" off only while testing.
4. To make yourself an admin, run once in the SQL editor:
   `update profiles set role = 'admin' where id = '<your auth user id>';`

### 2. Environment variables

Copy `.env.example` to `.env` for local development. On Vercel, set all of these under **Project → Settings → Environment Variables**:

| Variable | Used by | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | App + serverless functions | Supabase → Settings → API |
| `VITE_SUPABASE_ANON_KEY` | App + `api/listing-preview`, `api/sitemap` | Public key; Row Level Security protects data |
| `SUPABASE_SERVICE_ROLE_KEY` | `api/razorpay/*` only | **Secret.** Never prefix with `VITE_` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | `api/razorpay/create-payment-link` | Secret |
| `RAZORPAY_WEBHOOK_SECRET` | `api/razorpay/webhook` | Secret; set the same value in the Razorpay dashboard |
| `PUBLIC_APP_URL` | Payment redirect after checkout | e.g. `https://propclop.in` |

### 3. Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (Vitest)
npm run build    # type-check + production build
```

The `api/` functions only run on Vercel (or `vercel dev`), so payments, link previews and the sitemap aren't available under `npm run dev`.

### 4. Deploy

Import the repo into [Vercel](https://vercel.com), add the environment variables above, and deploy. `vercel.json` routes:

- `/listing/:id` → `api/listing-preview` — adds the listing's photo, price and title to the page head so WhatsApp and social previews show the actual home
- `/sitemap.xml`, `/robots.txt` → `api/sitemap` — every live listing, generated from the database
- everything else → the single-page app

After deploying, add your domain under Supabase → **Authentication → URL Configuration**.

---

## Before launch

- [ ] Run migrations through `phase16`
- [ ] Fill in `src/lib/company.ts` (legal name, address, grievance officer, support email), have a lawyer review the Privacy Policy and Terms, then set `LEGAL_REVIEWED = true`
- [ ] Turn "Confirm email" back on in Supabase
- [ ] Switch Razorpay to live keys and register the webhook URL (`/api/razorpay/webhook`)

---

## How security works

The browser talks to Supabase directly, so the database is the security boundary, not the UI:

- **Row Level Security** isolates each user's rows; public listings are visible only when public, available and verified.
- **Column-level grants** (phase 12) decide which fields a user may write. A lister can't set `verification_status`, `boosted_until` or `listing_source`, and a user can't change their own `role`.
- **Triggers** derive trusted values (`listing_source` from the lister's role, lead `buyer_id` from the session), send materially edited listings back for review, reject inquiries on non-live listings, rate-limit duplicate inquiries, and enforce plan limits.
- **Admin actions** go through the `admin_set_verification` function, which checks the caller is an admin.
- **HTTP headers** (`vercel.json`) block framing (clickjacking), MIME sniffing and unneeded browser permissions, and enforce HTTPS. A Content-Security-Policy isn't set yet; add one carefully, since Razorpay redirects and remote listing photos must keep working.
- **Payments** are created server-side with the caller's identity taken from their access token. The webhook verifies Razorpay's HMAC signature, processes each payment exactly once, extends (never restarts) active boosts and plans, and returns an error on failure so Razorpay retries.

---

## Project structure

```
api/                       Vercel serverless functions (payments, listing previews, sitemap)
supabase/                  SQL migrations — run in order (see above)
src/
  api/                     Supabase queries per feature
  components/
    Layout/                App shells, nav, footer
    property/              Listing create/edit form, My Listings
    buyer/                 Inquiries, affordability check
    account/               Account settings
    shared/                Buttons, inputs, modal, error boundary…
  context/AuthContext.tsx  Session + profile
  hooks/                   usePlan, useDocumentTitle
  lib/                     Pure helpers with unit tests: format, finance, phone, search, leads
  pages/                   One file per route; admin/ for the propclop team
  App.tsx                  Routes, role-based guards, lazy loading
```

---

## Troubleshooting

- **Search shows "Could not load listings"** — a migration is missing. Run every file in `supabase/` in order.
- **"permission denied for table …" when saving** — the app is writing a column that phase 12 doesn't grant. Add it to the `grant update (...)` list in a new migration.
- **Listing doesn't appear in search** — it must be public, available and verified. Check the admin Listings Queue.
- **Signup works but login fails** — "Confirm email" is on; the user must click the link in their inbox first.
- **404 on refresh after deploying** — `vercel.json` wasn't deployed.
