'use client';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { inr } from '@/lib/utils';
import { useState } from 'react';
import { ChefHat, Receipt, UtensilsCrossed, Boxes, MessageCircle, Crown, QrCode, WifiOff, ArrowRight, Check, Store, Coffee, Building2, Smartphone, ShieldCheck, TrendingUp, Users, Printer } from 'lucide-react';

export default function Landing() {
  const { db, session } = useStore();
  const [yearly, setYearly] = useState(false);
  const plans = db.plans.filter(p => p.is_active).sort((a, b) => a.sort_order - b.sort_order);
  const feats = [
    [Receipt, 'GST POS Billing', 'CGST/SGST or IGST invoices, discounts, coupons & thermal receipts in seconds.'],
    [UtensilsCrossed, 'Tables, Takeaway & Delivery', 'Live table map, KOT routing to kitchen display, delivery orders.'],
    [Boxes, 'Inventory & Suppliers', 'Ingredients, stock levels, supplier purchases and low-stock alerts.'],
    [MessageCircle, 'WhatsApp CRM', 'Receipts, offers & payment reminders on WhatsApp (Baileys / Cloud API ready).'],
    [Crown, 'Loyalty & Referrals', 'Points on every bill, referral codes and repeat-customer history.'],
    [QrCode, 'QR UPI Payments', 'Dynamic UPI QR for every bill and for subscriptions.'],
    [Smartphone, 'Digital Menu & Ordering', 'Share your menu QR — customers order from their phones.'],
    [WifiOff, 'Works Offline (PWA)', 'Install on any phone. Billing keeps working offline and syncs safely — never double-billed.'],
    [ShieldCheck, 'Secure & Multi-tenant', 'Supabase Postgres with strict Row-Level Security. Your data never mixes with other businesses.'],
  ];
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-orange-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-black text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><ChefHat size={20} /></span>Rasoi<span className="text-brand">Cloud</span></Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
            <a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#categories">For your business</a><a href="#install">Install App</a>
          </nav>
          <div className="flex gap-2">
            <Link href="/login" className="btn-ghost">Login</Link>
            <Link href={session ? (session.role === 'super_admin' ? '/super-admin' : '/dashboard') : '/register'} className="btn-primary !px-4 sm:!px-5">{session ? 'Dashboard' : <><span className="sm:hidden">Start Free</span><span className="hidden sm:inline">Start Free Trial</span></>} <ArrowRight size={15} /></Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-ink text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/30 blur-3xl" />
        <div className="absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="chip bg-brand text-white">🇮🇳 Built for Indian food businesses</span>
            <h1 className="mt-5 text-[34px] font-black leading-[1.12] sm:text-4xl md:text-6xl">Your restaurant, <span className="text-brand">running on autopilot.</span></h1>
            <p className="mt-4 max-w-lg text-white/70 md:text-lg">POS billing with GST, kitchen display, tables, inventory, WhatsApp CRM and loyalty — in one installable app that works even when the internet doesn&apos;t.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary w-full !px-7 !py-3.5 !text-base sm:w-auto">Start 7-day free trial <ArrowRight size={18} /></Link>
              <Link href="/login" className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 font-bold hover:bg-white/10 sm:w-auto">Try Live Demo</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm">
              <span><b className="text-xl">2,400+</b><br /><span className="text-white/60">businesses</span></span>
              <span><b className="text-xl">₹18Cr+</b><br /><span className="text-white/60">bills processed / yr</span></span>
              <span><b className="text-xl">4.9★</b><br /><span className="text-white/60">owner rating</span></span>
            </div>
            <p className="mt-6 text-xs text-white/50">Demo logins — Owner: demo@rasoicloud.in / Demo@1234 · Super Admin: admin@rasoicloud.in / Admin@1234</p>
          </div>
          <div className="relative">
            <div className="card rotate-1 !bg-white text-ink shadow-soft">
              <div className="flex items-center justify-between"><b>POS Billing</b><span className="chip bg-green-100 text-leaf">● Live</span></div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                {[['Paneer Butter Masala', '₹249'], ['Butter Naan', '₹49'], ['Chicken Biryani', '₹279'], ['Masala Chai', '₹40'], ['Cold Coffee', '₹149'], ['Gulab Jamun', '₹89']].map(([n, p]) => (
                  <div key={n} className="rounded-xl bg-cream p-2.5"><div className="text-lg">🍛</div><div className="truncate text-xs font-bold">{n}</div><div className="text-brand font-black">{p}</div></div>
                ))}
              </div>
              <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><b>₹587</b></div>
                <div className="flex justify-between text-slate-500"><span>CGST 2.5% + SGST 2.5%</span><span>₹29</span></div>
                <div className="flex justify-between text-base"><span>Total</span><b className="text-brand">₹616</b></div>
              </div>
              <div className="mt-3 flex gap-2"><span className="btn-primary flex-1 !py-2 text-xs"><Printer size={14} /> Print GST Bill</span><span className="btn-ghost flex-1 !py-2 text-xs"><QrCode size={14} /> UPI QR</span></div>
            </div>
            <div className="card absolute -bottom-6 -left-2 -rotate-2 !py-3 shadow-soft md:-left-8">
              <div className="flex items-center gap-2 text-sm font-bold"><TrendingUp className="text-leaf" size={18} /> Today&apos;s sales <span className="text-leaf">+18%</span></div>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-center text-3xl font-black">One app. Three ways to run your business.</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-slate-500">Your dashboard unlocks exactly the features your plan includes — set by Super Admin, changeable anytime without redeploying.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[[Store, 'Food Stall', 'Fast billing, digital menu & UPI QR for counters and stalls.'], [Coffee, 'Cafe', 'Tables, KOT, inventory & WhatsApp CRM for cafes and bakeries.'], [Building2, 'Restaurant', 'Everything — multi-outlet, kitchen display, loyalty & reports.']].map(([Icon, t, d]: any) => (
            <div key={t} className="card text-center hover:shadow-soft transition"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-light text-brand"><Icon size={24} /></span><h3 className="mt-3 font-black text-lg">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p></div>
          ))}
        </div>
      </section>

      <section id="features" className="bg-white py-14">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-center text-3xl font-black">Everything Petpooja-class, at stall-friendly prices</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {feats.map(([Icon, t, d]: any) => (
              <div key={t} className="rounded-2xl border border-slate-100 bg-cream p-5 hover:border-brand/40 transition"><Icon className="text-brand" size={26} /><h3 className="mt-3 font-black">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-center text-3xl font-black">Simple, honest pricing</h2>
        <p className="mt-2 text-center text-slate-500">Prices below are loaded live from the database — Super Admin can change them anytime.</p>
        <div className="mt-6 flex justify-center">
          <div className="inline-flex rounded-full border bg-white p-1 text-sm font-bold">
            <button onClick={() => setYearly(false)} className={`rounded-full px-4 py-1.5 ${!yearly ? 'bg-brand text-white' : ''}`}>Monthly</button>
            <button onClick={() => setYearly(true)} className={`rounded-full px-4 py-1.5 ${yearly ? 'bg-brand text-white' : ''}`}>Yearly <span className="text-xs opacity-80">save ~17%</span></button>
          </div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {plans.map(p => (
            <div key={p.id} className={`card relative ${p.slug === 'restaurant' ? 'border-2 !border-brand shadow-soft' : ''}`}>
              {p.slug === 'restaurant' && <span className="chip absolute -top-3 left-1/2 -translate-x-1/2 bg-brand text-white">MOST POPULAR</span>}
              <h3 className="font-black text-xl">{p.name}</h3><p className="text-sm text-slate-500">{p.tagline}</p>
              <div className="mt-4"><span className="text-4xl font-black">{inr(yearly ? p.yearly_price : p.monthly_price)}</span><span className="text-slate-500"> /{yearly ? 'year' : 'month'}</span></div>
              <ul className="mt-4 space-y-2 text-sm">
                {Object.entries(p.features).map(([k, v]) => <li key={k} className="flex gap-2">{v ? <Check size={16} className="shrink-0 text-leaf" /> : <span className="text-slate-300">✕</span>}<span className={v ? '' : 'text-slate-400 line-through'}>{k}</span></li>)}
                <li className="flex gap-2"><Check size={16} className="text-leaf" /> Up to {p.limits.products} products · {p.limits.users} users</li>
              </ul>
              <Link href={`/register?plan=${p.slug}`} className={`${p.slug === 'restaurant' ? 'btn-primary' : 'btn-ghost'} mt-6 w-full`}>Start with {p.name}</Link>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-slate-400">Pay by UPI QR → upload screenshot + UTR → we verify manually and activate. No auto-activation, ever.</p>
      </section>

      <section id="install" className="bg-ink py-14 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-black">Install RasoiCloud like an app</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-white/75">
              <li><b className="text-white">Android / Desktop:</b> tap <b className="text-white">Install App</b> (bottom-right) or browser menu → “Install app”.</li>
              <li><b className="text-white">iPhone:</b> Safari → Share → “Add to Home Screen”.</li>
              <li>Open it full-screen — billing works offline, drafts sync safely when you&apos;re back online.</li>
            </ol>
            <Link href="/register" className="btn-primary mt-6">Create your business <ArrowRight size={16} /></Link>
          </div>
          <div className="card !bg-white/10 !border-white/10 text-center backdrop-blur">
            <Users className="mx-auto text-brand" size={36} />
            <p className="mt-3 text-lg font-bold">“Billing that never stops — even when the network does.”</p>
            <p className="mt-1 text-sm text-white/60">Spice Route Kitchen, Mumbai · Restaurant plan</p>
          </div>
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-slate-500">
        <p className="font-black text-ink">Rasoi<span className="text-brand">Cloud</span> · Made in India 🇮🇳</p>
        <p className="mt-1">POS · GST · KOT · Inventory · WhatsApp CRM · Loyalty — one subscription, zero hidden charges.</p>
        <p className="mt-2 text-xs">Demo: demo@rasoicloud.in / Demo@1234 · Super Admin: admin@rasoicloud.in / Admin@1234</p>
      </footer>
    </div>
  );
}
