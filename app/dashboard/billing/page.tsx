'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useStore } from '@/lib/store';
import { inr, uid, fmtDate, upiString, deepClone } from '@/lib/utils';
import { syncPayment } from '@/lib/supabase';
import { QrCode, Upload, ShieldCheck, Clock, BellRing } from 'lucide-react';
import { daysUntil } from '@/lib/utils';
import { waSend, waTemplates } from '@/lib/whatsapp';
export default function Billing() {
  const { db, tenant, plan, update } = useStore();
  const [planId, setPlanId] = useState(''); const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [utr, setUtr] = useState(''); const [shot, setShot] = useState(''); const [msg, setMsg] = useState('');
  const [qr, setQr] = useState(''); const [expMsg, setExpMsg] = useState('');
  const plans = db.plans.filter(p => p.is_active);
  useEffect(() => { if (!planId && tenant) setPlanId(tenant.plan_id); }, [tenant, planId]);
  const chosen = plans.find(p => p.id === planId) || plan;
  const amount = chosen ? (period === 'yearly' ? chosen.yearly_price : chosen.monthly_price) : 0;
  const daysLeft = daysUntil(tenant?.subscription_end);
  useEffect(() => {
    if (!tenant || !tenant.subscription_end) return;
    const d = daysUntil(tenant.subscription_end);
    if (d > 3) return;
    const key = 'expiry-alert-' + tenant.id + '-' + tenant.subscription_end;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch {}
    if (tenant.phone) waSend(tenant.phone, waTemplates.expiryReminder(tenant.name, plan?.name || 'plan', d, tenant.subscription_end)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id]);
  useEffect(() => { if (tenant && amount) QRCode.toDataURL(upiString(db.settings.platformUpiId, db.settings.platformName, amount, `RasoiCloud-${tenant.slug}-${period}`), { width: 240 }).then(setQr).catch(() => {}); }, [amount, tenant, period, db.settings.platformUpiId, db.settings.platformName]);
  if (!tenant) return null;
  const mine = db.payments.filter(p => p.tenant_id === tenant.id);
  const onShot = (e: any) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => setShot(String(r.result)); r.readAsDataURL(f); };
  const submit = () => {
    if (!utr.trim()) { setMsg('Please enter the UTR / reference number from your UPI app.'); return; }
    if (db.payments.some(p => p.utr === utr.trim())) { setMsg('This UTR was already submitted. Duplicate submissions are blocked.'); return; }
    const p = { id: uid(), tenant_id: tenant.id, tenant_name: tenant.name, plan_id: chosen?.id || '', period, amount, utr: utr.trim(), screenshot_url: shot, status: 'pending' as const, admin_note: '', created_at: new Date().toISOString() };
    update(prev => { const d = deepClone(prev); d.payments.push(p); const t = d.tenants.find(x => x.id === tenant.id); if (t && t.status === 'trial') t.status = 'pending'; return d; }, 'payment_submitted ' + p.utr);
    syncPayment(p);
    setMsg('✅ Submitted! Payment is PENDING verification. Your plan activates only after RasoiCloud Super Admin verifies the UTR — a screenshot alone never activates anything.');
    setUtr(''); setShot('');
  };
  return (
    <div><h1 className="text-2xl font-black">Subscription & Payments</h1>
      {tenant.subscription_end && daysLeft <= 7 && <div className={`card mt-4 flex flex-wrap items-center justify-between gap-3 ${daysLeft < 0 ? '!border-red-300 bg-red-50' : '!border-amber-300 bg-amber-50'}`}><p className="text-sm font-bold"><BellRing size={15} className="mr-1 inline" />{daysLeft < 0 ? `Your ${plan?.name || ''} plan expired on ${fmtDate(tenant.subscription_end)} — renew below to keep billing uninterrupted.` : `Your ${plan?.name || ''} plan ends in ${daysLeft} day(s) on ${fmtDate(tenant.subscription_end)} — renew early to avoid interruption.`}</p><button onClick={async () => { if (tenant.phone) { const r = await waSend(tenant.phone, waTemplates.expiryReminder(tenant.name, plan?.name || 'plan', daysLeft, tenant.subscription_end || '')); setExpMsg('Reminder: ' + r.detail); } }} className="btn-ghost !py-1.5 !text-xs">Send me WhatsApp reminder</button>{expMsg && <p className="w-full text-xs font-semibold">{expMsg}</p>}</div>}
      <div className="card mt-4 flex flex-wrap gap-4 shadow-soft"><div className="flex-1 min-w-52"><p className="text-sm text-slate-500">Current plan</p><h3 className="text-2xl font-black">{plan?.name || '—'} <span className="chip bg-green-100 text-leaf align-middle">{tenant.status}</span></h3><p className="text-sm">Valid till <b>{fmtDate(tenant.subscription_end)}</b> · {tenant.category}</p></div>
        <div className="text-sm"><p className="font-bold">Limits</p>{plan && Object.entries(plan.limits).map(([k, v]) => <p key={k} className="text-slate-500 capitalize">{k.replace('_', ' ')}: {v}</p>)}</div></div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card shadow-soft"><h3 className="font-black flex items-center gap-2"><QrCode className="text-brand" /> Pay via UPI QR</h3>
          <div className="mt-3 flex gap-2">{plans.map(p => <button key={p.id} onClick={() => setPlanId(p.id)} className={`chip !px-3 !py-2 ${planId === p.id ? 'bg-brand text-white' : 'bg-cream'}`}>{p.name}</button>)}</div>
          <div className="mt-2 inline-flex rounded-full border p-1 text-sm font-bold"><button onClick={() => setPeriod('monthly')} className={`rounded-full px-4 py-1 ${period === 'monthly' ? 'bg-brand text-white' : ''}`}>Monthly</button><button onClick={() => setPeriod('yearly')} className={`rounded-full px-4 py-1 ${period === 'yearly' ? 'bg-brand text-white' : ''}`}>Yearly</button></div>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {qr && <img src={qr} alt="Subscription UPI QR" className="h-44 w-44 rounded-2xl border p-2" />}
            <div><div className="text-3xl font-black text-brand">{inr(amount)}</div><p className="text-sm text-slate-500">Pay to <b>{db.settings.platformUpiId}</b><br />Note: RasoiCloud-{tenant.slug}-{period}</p>
            <a href={upiString(db.settings.platformUpiId, db.settings.platformName, amount, `RasoiCloud-${tenant.slug}-${period}`)} className="btn-ghost mt-2 !py-2 text-xs">Open UPI App</a></div>
          </div>
        </div>
        <div className="card shadow-soft"><h3 className="font-black flex items-center gap-2"><Upload className="text-brand" /> Upload proof — for manual verification</h3>
          <label className="mt-3 block text-sm font-bold">Payment screenshot<input type="file" accept="image/*" onChange={onShot} className="input mt-1" /></label>
          {shot && <img src={shot} alt="proof" className="mt-2 h-28 rounded-xl object-cover" />}
          <label className="mt-3 block text-sm font-bold">UTR / Reference number *<input className="input mt-1" placeholder="e.g. 612345678901" value={utr} onChange={e => setUtr(e.target.value)} /></label>
          <button onClick={submit} className="btn-primary mt-4 w-full"><ShieldCheck size={16} /> Submit for Verification</button>
          <p className="mt-2 flex gap-1 text-[11px] text-slate-400"><Clock size={13} /> Status stays “pending” until Super Admin approves. Usually verified within a few hours.</p>
          {msg && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">{msg}</p>}
        </div>
      </div>
      <div className="card mt-4"><h3 className="font-black">My payment history</h3>{mine.slice().reverse().map(p => <div key={p.id} className="flex flex-wrap justify-between gap-2 border-b py-2.5 text-sm last:border-0"><span>UTR {p.utr} · {p.period} · {fmtDate(p.created_at)}</span><span className="flex items-center gap-2"><b>{inr(p.amount)}</b><span className={`chip ${p.status === 'approved' ? 'bg-green-100 text-leaf' : p.status === 'rejected' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>{p.status}</span></span>{p.admin_note && <span className="w-full text-xs text-slate-400">{p.admin_note}</span>}</div>)}{!mine.length && <p className="text-sm text-slate-400">No payments yet.</p>}</div>
    </div>
  );
}
