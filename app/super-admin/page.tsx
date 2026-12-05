'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { inr, uid, fmtDate , deepClone, daysUntil } from '@/lib/utils';
import { waSend, waTemplates } from '@/lib/whatsapp';
import type { Plan } from '@/lib/types';
import { syncTenant } from '@/lib/supabase';
import { ShieldCheck, LogOut, Check, X, Plus, Trash2, IndianRupee, Building2, Clock, Activity } from 'lucide-react';

export default function SuperAdmin() {
  const { db, approvePayment, rejectPayment, savePlan, deletePlan, update } = useStore();
  const router = useRouter();
  const [tab, setTab] = useState<'overview' | 'tenants' | 'payments' | 'plans' | 'activity'>('overview');
  const [editing, setEditing] = useState<Plan | null>(null);
  const [newPlan, setNewPlan] = useState(false);
  const [me, setMe] = useState<string | null>(null);
  useEffect(() => { fetch('/api/admin/me').then(r => { if (!r.ok) throw new Error('no'); return r.json(); }).then(j => setMe(j.email)).catch(() => router.replace('/admin-login')); }, [router]);
  const mrr = useMemo(() => db.tenants.filter(t => t.status === 'active').reduce((a, t) => { const p = db.plans.find(x => x.id === t.plan_id); return a + (p ? p.monthly_price : 0); }, 0), [db]);
  const approvedRevenue = db.payments.filter(p => p.status === 'approved').reduce((a, p) => a + p.amount, 0);
  if (!me) return <p className="grid min-h-screen place-items-center font-bold">Verifying Super Admin session…</p>;
  const pending = db.payments.filter(p => p.status === 'pending');
  const tenantAction = (id: string, patch: any, label: string) => { update(prev => { const d = deepClone(prev); const t = d.tenants.find(x => x.id === id); if (t) Object.assign(t, patch); return d; }, label); const t = db.tenants.find(x => x.id === id); if (t) syncTenant({ ...t, ...patch }); };
  const blankPlan = (): Plan => ({ id: uid(), slug: 'plan-' + Math.random().toString(36).slice(2, 6), name: '', category: 'stall', tagline: '', monthly_price: 99, yearly_price: 999, features: { 'POS Billing': true }, limits: { products: 50, orders_per_month: 1000, users: 1, outlets: 1 }, is_active: true, sort_order: db.plans.length + 1 });
  const saveEditing = () => { if (!editing || !editing.name) return; savePlan(editing); setEditing(null); setNewPlan(false); };

  return (
    <div className="min-h-screen bg-[#F4F6FB]">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 text-white">
        <span className="flex items-center gap-2 font-black"><ShieldCheck className="text-brand" /> RasoiCloud Super Admin</span>
        <span className="flex items-center gap-3 text-sm"><span className="hidden sm:inline text-white/60">{me}</span><button onClick={async () => { await fetch('/api/admin/logout', { method: 'POST' }); router.push('/admin-login'); router.refresh(); }} className="chip bg-white/10 text-white"><LogOut size={13} /> Logout</button></span>
      </header>
      <div className="mx-auto max-w-7xl p-4">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {([['overview', 'Overview'], ['payments', `Payments (${pending.length} pending)`], ['tenants', 'Businesses'], ['plans', 'Plans & Pricing'], ['activity', 'Activity']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`chip whitespace-nowrap !px-4 !py-2.5 !text-sm ${tab === k ? 'bg-brand text-white' : 'bg-white border'}`}>{l}</button>))}
        </div>

        {tab === 'overview' && <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[[IndianRupee, 'Monthly Recurring', inr(mrr)], [Building2, 'Businesses', db.tenants.length], [Clock, 'Pending Verifications', pending.length], [Check, 'Collected Revenue', inr(approvedRevenue)]].map(([Icon, t, v]: any) => (
              <div key={t} className="card"><Icon className="text-brand" size={22} /><div className="mt-1 text-2xl font-black">{v}</div><div className="text-sm font-bold">{t}</div></div>))}
          </div>
          <div className="card mt-4"><h3 className="font-black">Needs your attention</h3>
            {pending.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-3 text-sm last:border-0"><span><b>{p.tenant_name}</b> · {inr(p.amount)} ({p.period}) · UTR {p.utr}</span><button onClick={() => setTab('payments')} className="btn-primary !py-1.5 text-xs">Review →</button></div>)}
            {!pending.length && <p className="py-3 text-sm text-slate-400">🎉 No pending payments. All caught up!</p>}
          </div>
        </>}

        {tab === 'payments' && <div className="mt-4 space-y-3">
          {db.payments.slice().reverse().map(p => (
            <div key={p.id} className="card flex flex-wrap gap-4">
              <div className="flex-1 min-w-56">
                <div className="flex flex-wrap items-center gap-2"><b>{p.tenant_name || db.tenants.find(t => t.id === p.tenant_id)?.name}</b><span className={`chip ${p.status === 'approved' ? 'bg-green-100 text-leaf' : p.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>{p.status}</span></div>
                <p className="mt-1 text-sm text-slate-500">{inr(p.amount)} · {p.period} · UTR <b>{p.utr}</b> · {fmtDate(p.created_at)} · Plan: {db.plans.find(x => x.id === p.plan_id)?.name}</p>
                {p.admin_note && <p className="text-xs text-slate-400">{p.admin_note}</p>}
                {p.status === 'pending' && <div className="mt-3 flex gap-2"><button onClick={() => approvePayment(p)} className="btn-primary !py-2 text-xs"><Check size={14} /> Approve & Activate</button><button onClick={() => rejectPayment(p, 'UTR could not be verified — please re-check and resubmit')} className="btn-ghost !py-2 text-xs !border-red-200 !text-red-600"><X size={14} /> Reject</button></div>}
              </div>
              {p.screenshot_url ? <a href={p.screenshot_url} target="_blank"><img src={p.screenshot_url} alt="Payment screenshot" className="h-32 w-28 rounded-xl object-cover border" /></a> : <span className="chip bg-cream h-fit">No screenshot uploaded</span>}
            </div>))}
          {!db.payments.length && <p className="card text-slate-400">No payment submissions yet.</p>}
        </div>}

        {tab === 'tenants' && <div className="mt-4 space-y-3">
          {db.tenants.map(t => (
            <div key={t.id} className="card flex flex-wrap items-center gap-3">
              <div className="min-w-52 flex-1"><b>{t.name}</b> <span className="chip bg-brand-light text-brand capitalize">{t.category}</span> <span className={`chip ${t.status === 'active' ? 'bg-green-100 text-leaf' : t.status === 'suspended' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>{t.status}</span>
                <p className="mt-1 text-xs text-slate-400">{t.city} · {t.phone} · plan {db.plans.find(p => p.id === t.plan_id)?.name || '—'} · ends {fmtDate(t.subscription_end)} · {db.orders.filter(o => o.tenant_id === t.id).length} orders</p></div>
              <select className="input !w-44" value={t.plan_id} onChange={e => tenantAction(t.id, { plan_id: e.target.value }, 'plan_changed ' + t.name)}>{db.plans.map(p => <option key={p.id} value={p.id}>{p.name} ({inr(p.monthly_price)}/mo)</option>)}</select>
              <button onClick={() => tenantAction(t.id, { status: 'active', subscription_end: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) }, 'activated ' + t.name)} className="btn-ghost !py-2 text-xs">Activate +30d</button>
              <button onClick={() => tenantAction(t.id, { subscription_end: new Date(new Date(t.subscription_end || Date.now()).getTime() + 30 * 864e5).toISOString().slice(0, 10) }, 'extended ' + t.name)} className="btn-ghost !py-2 text-xs">Extend +30d</button>
              <button onClick={async () => { if (!t.phone) return; const r = await waSend(t.phone, waTemplates.expiryReminder(t.name, db.plans.find(x => x.id === t.plan_id)?.name || 'plan', daysUntil(t.subscription_end), fmtDate(t.subscription_end))); alert('Expiry reminder for ' + t.name + ': ' + r.detail); }} className="btn-ghost !py-2 text-xs">WhatsApp Expiry Reminder</button>
              {t.status !== 'suspended' ? <button onClick={() => tenantAction(t.id, { status: 'suspended' }, 'suspended ' + t.name)} className="btn-ghost !py-2 text-xs !text-red-600 !border-red-200">Suspend</button> : <button onClick={() => tenantAction(t.id, { status: 'active' }, 'unsuspended ' + t.name)} className="btn-primary !py-2 text-xs">Unsuspend</button>}
            </div>))}
        </div>}

        {tab === 'plans' && <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-500 max-w-xl">Dynamic pricing — edits save to the database and reflect on the landing page & billing instantly. <b>No redeployment.</b></p><button onClick={() => { setEditing(blankPlan()); setNewPlan(true); }} className="btn-primary"><Plus size={16} /> New Plan</button></div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">{db.plans.map(p => (
            <div key={p.id} className="card"><div className="flex justify-between"><b>{p.name}</b><span className="chip bg-brand-light text-brand capitalize">{p.category}</span></div>
              <p className="mt-1 text-sm text-slate-500">{p.tagline}</p>
              <div className="mt-2 text-xl font-black">{inr(p.monthly_price)}<span className="text-sm font-normal text-slate-400">/mo · {inr(p.yearly_price)}/yr</span></div>
              <p className="mt-1 text-xs text-slate-400">{Object.entries(p.limits).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
              <div className="mt-3 flex gap-2"><button onClick={() => { setEditing(deepClone(p)); setNewPlan(false); }} className="btn-primary !py-1.5 text-xs flex-1">Edit prices & features</button><button onClick={() => deletePlan(p.id)} className="btn-ghost !py-1.5 text-xs !text-red-600"><Trash2 size={14} /></button></div>
            </div>))}
          </div>
          {editing && <div className="card mt-4 border-2 !border-brand shadow-soft">
            <h3 className="font-black">{newPlan ? 'Create plan' : 'Edit: ' + editing.name}</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-sm font-bold">Name<input className="input mt-1" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></label>
              <label className="text-sm font-bold">Category<select className="input mt-1" value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as any })}><option value="stall">Food Stall</option><option value="cafe">Cafe</option><option value="restaurant">Restaurant</option></select></label>
              <label className="text-sm font-bold">Monthly ₹<input type="number" className="input mt-1" value={editing.monthly_price} onChange={e => setEditing({ ...editing, monthly_price: Number(e.target.value) })} /></label>
              <label className="text-sm font-bold">Yearly ₹<input type="number" className="input mt-1" value={editing.yearly_price} onChange={e => setEditing({ ...editing, yearly_price: Number(e.target.value) })} /></label>
              <label className="text-sm font-bold sm:col-span-2">Tagline<input className="input mt-1" value={editing.tagline} onChange={e => setEditing({ ...editing, tagline: e.target.value })} /></label>
              <label className="text-sm font-bold">Active?<select className="input mt-1" value={String(editing.is_active)} onChange={e => setEditing({ ...editing, is_active: e.target.value === 'true' })}><option value="true">Yes</option><option value="false">No</option></select></label>
            </div>
            <p className="mt-4 text-sm font-black">Features</p>
            <div className="mt-2 flex flex-wrap gap-2">{Object.keys(editing.features).map(k => (
              <label key={k} className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold"><input type="checkbox" checked={!!editing.features[k]} onChange={e => setEditing({ ...editing, features: { ...editing.features, [k]: e.target.checked } })} />{k}</label>))}
              <FeatureAdder onAdd={(name) => setEditing({ ...editing, features: { ...editing.features, [name]: true } })} />
            </div>
            <p className="mt-4 text-sm font-black">Usage limits</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(editing.limits).map(([k, v]) => (
              <label key={k} className="text-xs font-bold capitalize">{k}<input type="number" className="input mt-1" value={v} onChange={e => setEditing({ ...editing, limits: { ...editing.limits, [k]: Number(e.target.value) } })} /></label>))}
            </div>
            <div className="mt-4 flex gap-2"><button onClick={saveEditing} className="btn-primary">Save Plan (live instantly)</button><button onClick={() => setEditing(null)} className="btn-ghost">Cancel</button></div>
          </div>}
          <div className="card mt-4"><h3 className="font-black">Platform UPI (subscription payments)</h3>
            <p className="text-sm text-slate-500">Customers pay this UPI ID via the QR on their billing page. Change it here — updates live.</p>
            <PlatformUpi /></div>
        </div>}

        {tab === 'activity' && <div className="card mt-4"><h3 className="flex items-center gap-2 font-black"><Activity className="text-brand" /> Recent activity</h3>
          {db.activity.slice(0, 60).map(a => <div key={a.id} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm last:border-0"><span><b>{a.action}</b> <span className="text-slate-400">{a.detail}</span></span><span className="text-xs text-slate-400">{a.actor} · {fmtDate(a.created_at)}</span></div>)}
        </div>}
      </div>
    </div>
  );
}
function FeatureAdder({ onAdd }: { onAdd: (n: string) => void }) { const [v, setV] = useState(''); return <span className="flex gap-1"><input className="input !w-36 !py-1.5" placeholder="New feature…" value={v} onChange={e => setV(e.target.value)} /><button className="btn-ghost !py-1.5 text-xs" onClick={() => { if (v.trim()) { onAdd(v.trim()); setV(''); } }}>+ Add</button></span>; }
function PlatformUpi() { const { db, update } = useStore(); const [v, setV] = useState(db.settings.platformUpiId); const [done, setDone] = useState(''); return <div className="mt-2 flex flex-wrap gap-2"><input className="input !w-64" value={v} onChange={e => setV(e.target.value)} /><button className="btn-primary !py-2" onClick={() => { update(prev => ({ ...prev, settings: { ...prev.settings, platformUpiId: v } }), 'platform_upi_updated'); setDone('Saved ✓ QR codes now use ' + v); }}>Save UPI ID</button>{done && <span className="text-sm font-bold text-leaf">{done}</span>}</div>; }
