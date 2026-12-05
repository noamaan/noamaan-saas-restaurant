# RasoiCloud — Indian Restaurant SaaS (POS + GST + KOT + CRM)

Production-style multi-tenant SaaS for Food Stalls, Cafes & Restaurants.
One Next.js codebase, one Supabase Postgres database, one Super Admin.

## Live accounts (demo)
- Super Admin: `admin@rasoicloud.in` / `Admin@1234` → `/super-admin`
- Restaurant owner: `demo@rasoicloud.in` / `Demo@1234` → `/dashboard`
- Stall owner: `chai@rasoicloud.in` / `Chai@1234`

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

## WhatsApp in production
Serverless Vercel cannot hold a persistent Baileys socket. Recommended: Meta WhatsApp Cloud API
(set `WHATSAPP_PROVIDER=cloudapi`, `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`), or run the
Baileys adapter (`lib/whatsapp.ts`) in a small persistent worker. The `wa.me` fallback always works.
