'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore } from '@/lib/store';
import { inr } from '@/lib/utils';
import type { Category } from '@/lib/types';
function Inner() {
  const { db, register } = useStore(); const router = useRouter(); const sp = useSearchParams();
  const plans = db.plans.filter(p => p.is_active);
  const [f, setF] = useState({ name: '', email: '', password: '', business: '', category: 'restaurant' as Category, city: '', phone: '', gstin: '', upiId: '', planId: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const chosenPlan = f.planId || plans.find(p => p.slug === (sp.get('plan') || f.category))?.id || plans[0]?.id || '';
  const set = (k: string, v: string) => setF({ ...f, [k]: v, ...(k === 'category' ? { planId: plans.find(p => p.slug === v)?.id || '' } : {}) });
  const submit = async (e: any) => { e.preventDefault(); setBusy(true); const r = await register({ ...f, planId: chosenPlan }); setBusy(false); if (r) setErr(r); else router.push('/dashboard'); };
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="font-black text-lg">Rasoi<span className="text-brand">Cloud</span></Link>
      <h1 className="mt-6 text-3xl font-black">Create your business account</h1>
      <p className="text-slate-500">7-day free trial · No card needed · GST, menu & POS ready in minutes</p>
      <form onSubmit={submit} className="card mt-6 grid gap-4 shadow-soft sm:grid-cols-2">
        <label className="text-sm font-bold">Your name<input required className="input mt-1" value={f.name} onChange={e => set('name', e.target.value)} placeholder="Aarav Sharma" /></label>
        <label className="text-sm font-bold">Email<input required type="email" inputMode="email" autoComplete="email" autoCapitalize="none" className="input mt-1" value={f.email} onChange={e => set('email', e.target.value)} placeholder="you@yourshop.in" /></label>
        <label className="text-sm font-bold">Password<input required minLength={6} type="password" autoComplete="new-password" className="input mt-1" value={f.password} onChange={e => set('password', e.target.value)} /></label>
        <label className="text-sm font-bold">Phone (WhatsApp)<input required type="tel" inputMode="tel" autoComplete="tel" className="input mt-1" value={f.phone} onChange={e => set('phone', e.target.value)} placeholder="98XXXXXXXX" /></label>
        <label className="text-sm font-bold sm:col-span-2">Business name<input required className="input mt-1" value={f.business} onChange={e => set('business', e.target.value)} placeholder="e.g. Spice Route Kitchen" /></label>
        <label className="text-sm font-bold">Business type<select className="input mt-1" value={f.category} onChange={e => set('category', e.target.value)}>{plans.map(p => <option key={p.id} value={p.category}>{p.name}</option>)}</select></label>
        <label className="text-sm font-bold">City<input required className="input mt-1" value={f.city} onChange={e => set('city', e.target.value)} placeholder="Mumbai" /></label>
        <label className="text-sm font-bold">GSTIN (optional)<input className="input mt-1" value={f.gstin} onChange={e => set('gstin', e.target.value)} placeholder="27AAKCS1234F1Z5" /></label>
        <label className="text-sm font-bold">UPI ID for payments<input required className="input mt-1" value={f.upiId} onChange={e => set('upiId', e.target.value)} placeholder="yourshop@okaxis" /></label>
        <div className="sm:col-span-2">
          <p className="text-sm font-bold">Choose plan <span className="font-normal text-slate-400">(prices set by Super Admin)</span></p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">{plans.map(p => (
            <button type="button" key={p.id} onClick={() => set('planId', p.id)} className={`rounded-xl border-2 p-3 text-left ${chosenPlan === p.id ? 'border-brand bg-brand-light' : 'border-slate-200'}`}>
              <b>{p.name}</b><div className="text-brand font-black">{inr(p.monthly_price)}/mo · {inr(p.yearly_price)}/yr</div>
            </button>))}</div>
        </div>
        {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600 sm:col-span-2">{err}</p>}
        <button disabled={busy} className="btn-primary sm:col-span-2 !py-3">{busy ? 'Creating…' : 'Create account & open POS →'}</button>
      </form>
    </main>
  );
}
export default function Register() { return <Suspense><Inner /></Suspense>; }
