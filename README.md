# RasoiCloud — Indian Restaurant SaaS (POS + GST + KOT + CRM)

Production-style multi-tenant SaaS for Food Stalls, Cafes & Restaurants.
One Next.js codebase, one Supabase Postgres database, one Super Admin.

## Live accounts (demo)
- Restaurant owner: `demo@rasoicloud.in` / `Demo@1234` → `/dashboard`
- Stall owner: `chai@rasoicloud.in` / `Chai@1234`
- Demo staff (Spice Route): cashier `cashier@rasoicloud.in` / `Cashier@1234`, kitchen `kitchen@rasoicloud.in` / `Kitchen@1234`
- **Super Admin:** `/admin-login` — authenticated **server-side** (httpOnly HMAC cookie + middleware).
  Credentials come only from server env vars `SUPER_ADMIN_EMAILS`, `SUPER_ADMIN_PASSWORD`,
  `ADMIN_SESSION_SECRET`. There is no seeded/public admin account. Set them in Vercel → redeploy.

## Plans (dynamic — never hardcoded in UI)
Seeded into Supabase `plans` table and editable in Super Admin → Plans & Pricing:
Food Stall ₹99/mo · ₹999/yr | Cafe ₹199/mo · ₹1,599/yr | Restaurant ₹249/mo · ₹1,999/yr.
Landing, registration and billing all read plans from the DB (local-first cache + Supabase sync).

## Features
- POS billing with CGST/SGST or IGST, discounts, coupons, thermal-style receipts, UPI QR (dynamic)
- Dine-in tables, takeaway, delivery · KOT + Kitchen Display
- Menu/products, public digital menu `/menu/<slug>` with online ordering
- Inventory, suppliers, low-stock WhatsApp reorder, expenses
- Sales analytics, GST summary, CSV export for CA
- Customers CRM, loyalty points (₹10 = 1 pt), referrals, coupons
- WhatsApp: modular provider (`lib/whatsapp.ts`) — mock/wa.me now, Baileys worker or Meta Cloud API in prod
- Subscriptions: UPI QR → upload screenshot + UTR → **pending until Super Admin manually approves** (never auto-activates)
- Super Admin: MRR/revenue, approve/reject payments, activate/suspend, upgrade/downgrade, extend, plan CRUD, platform UPI, activity log

## PWA
Installable (Android/Desktop prompt, iOS via Add to Home Screen). Manifest + icons in `public/`,
service worker `public/sw.js` (app-shell cache, offline page, update toast), offline POS drafts in
localStorage with client-UUID idempotency — bills are **never marked synced until server/local
confirmation**, and Supabase `orders` has `unique(tenant_id, client_id)` so syncs cannot duplicate.

## Tech & licenses (verified on GitHub)
Next.js (MIT), React (MIT), Tailwind CSS (MIT), Supabase JS (MIT), Baileys `WhiskeySockets/Baileys` (MIT).
Petpooja is proprietary — inspired by its UX only; no code reused from it.

## Supabase
Project `rasoicloud-mvp` (`rpxisnhcfxdykulxpjct`, ap-south-1). Migration: `supabase/migrations/20261205000000_init.sql`
— tenants, profiles, plans, payment_submissions, products, orders, customers, inventory, suppliers,
expenses, coupons, activity_logs, platform_settings; RLS enabled on all tables with tenant-isolation
policies (`is_tenant_member`, `is_super_admin`); storage bucket `payment-proofs`.
The app is local-first: it works fully offline/demo, and syncs plans/orders/tenants/payments to
Supabase when `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set (Vercel env).

## Run locally
```bash
npm install
cp .env.example .env.local   # fill Supabase keys
npm run dev                  # http://localhost:3000
npm run build
```

## Deploy (Vercel)
Import this repo in Vercel (framework Next.js), set env vars from `.env.example`, deploy.
**Before going live you must:** set `NEXT_PUBLIC_PLATFORM_UPI_ID` (or Super Admin → Plans → Platform UPI)
to your real UPI ID, create your real Super Admin user, and point Supabase Auth Site URL to your domain.

## WhatsApp via Baileys (how to connect your number)
1. Run the worker (one per restaurant number, Node 18+, 24x7 on PC/VPS/Railway/Render):
   `cd whatsapp-worker && npm install && cp .env.example .env && npm start`
2. Scan the QR: phone WhatsApp → Linked devices → Link a device (or open worker `/qr`).
3. Set in Vercel env: `WHATSAPP_PROVIDER=baileys`, `WHATSAPP_WORKER_URL=https://<worker>`,
   `WHATSAPP_WORKER_SECRET=<same secret as worker .env>` — then redeploy.
4. Dashboard → Customers & CRM shows live Baileys status; Send WhatsApp auto-sends.
Full step-by-step (incl. ngrok quick test + PM2/volume hosting): `whatsapp-worker/README.md`.
Baileys is unofficial — use a dedicated number, opt-in customers only. Official alternative:
Meta Cloud API via `WHATSAPP_PROVIDER=cloudapi` (no worker needed).
