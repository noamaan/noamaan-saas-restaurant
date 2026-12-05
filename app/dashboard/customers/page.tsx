'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, uid, deepClone, fmtDate } from '@/lib/utils';
import { hasFeature } from '@/lib/ui';
import { waSend, waTemplates, waLink } from '@/lib/whatsapp';
import { syncKhata } from '@/lib/supabase';
import type { KhataTxn } from '@/lib/types';
import { MessageCircle, Star, Gift, Users, Smartphone, NotebookText, IndianRupee, HeartHandshake } from 'lucide-react';
export default function Customers() {
  const { db, tenant, plan, session, update } = useStore();
  const [c, setC] = useState({ name: '', phone: '', email: '' });
  const [coupon, setCoupon] = useState({ code: '', discount_pct: '' });
  const [msg, setMsg] = useState('');
  const [waStatus, setWaStatus] = useState<any>(null);
  const [payAmt, setPayAmt] = useState<Record<string, string>>({});
  const [openHist, setOpenHist] = useState<string | null>(null);
  useEffect(() => { fetch('/api/whatsapp/status').then(r => r.json()).then(setWaStatus).catch(() => {}); }, []);
  if (!tenant) return null;
  const mine = db.customers.filter(x => x.tenant_id === tenant.id);
  const khata = db.khata || [];
  const add = () => { if (!c.phone) return; update(prev => { const d = deepClone(prev); if (!d.customers.some(x => x.tenant_id === tenant.id && x.phone === c.phone)) d.customers.push({ id: uid(), tenant_id: tenant.id, name: c.name || 'Customer', phone: c.phone, email: c.email, loyalty_points: 0, total_spent: 0, visits: 0, referral_code: 'SPICE' + Math.floor(100 + Math.random() * 900), referred_by: '', credit_balance: 0, gstin: '' }); return d; }); setC({ name: '', phone: '', email: '' }); };
  const sendWa = async (cust: any) => {
    const text = `Namaste ${cust.name}! 🙏 Thank you for visiting ${tenant.name}. You have ${cust.loyalty_points} loyalty points. Use code ${cust.referral_code} to refer a friend & earn rewards!`;
    try { const r = await fetch('/api/whatsapp/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: cust.phone, text }) }); const j = await r.json(); setMsg(j.detail || 'Queued'); if (j.waLink) window.open(j.waLink, '_blank'); }
    catch { window.open(`https://wa.me/91${cust.phone.slice(-10)}?text=${encodeURIComponent(text)}`, '_blank'); }
  };
  const sendReminder = async (cust: any) => {
    const text = waTemplates.khataReminder(tenant.name, cust.name, cust.credit_balance || 0);
    const r = await waSend(cust.phone, text); setMsg(`Khata reminder for ${cust.name}: ${r.detail}`); window.open(r.waLink, '_blank');
  };
  const recordPayment = (cust: any) => {
    const amt = Math.round((Number(payAmt[cust.id]) || 0) * 100) / 100;
    if (!amt || amt <= 0) { setMsg('Enter a payment amount first.'); return; }
    const pay = Math.min(amt, cust.credit_balance || 0);
    const txn: KhataTxn = { id: uid(), tenant_id: tenant.id, customer_ref: cust.id, customer_name: cust.name, phone: cust.phone, type: 'payment', amount: pay, order_no: '', note: 'Khata payment received', created_by: session?.email || '', created_at: new Date().toISOString() };
    update(prev => { const d = deepClone(prev); const cu = d.customers.find(x => x.id === cust.id); if (cu) cu.credit_balance = Math.max(0, Math.round(((cu.credit_balance || 0) - pay) * 100) / 100); (d.khata = d.khata || []).push(txn); return d; }, `khata_payment ${cust.name} ${inr(pay)}`);
    syncKhata(txn);
    setPayAmt({ ...payAmt, [cust.id]: '' });
    setMsg(`✅ ${inr(pay)} received from ${cust.name}. ${pay < amt ? 'Only ' + inr(pay) + ' was due, excess ignored.' : ''} Balance now ${inr(Math.max(0, (cust.credit_balance || 0) - pay))}.`);
  };
  const addCoupon = () => { if (!coupon.code || !coupon.discount_pct) return; update(prev => { const d = deepClone(prev); d.coupons.push({ id: uid(), tenant_id: tenant.id, code: coupon.code.toUpperCase(), discount_pct: Number(coupon.discount_pct), active: true }); return d; }, 'coupon_created'); setCoupon({ code: '', discount_pct: '' }); };
  const lastVisit = (phone: string) => { const os = db.orders.filter(o => o.tenant_id === tenant.id && o.customer_phone === phone && o.status !== 'cancelled'); return os.length ? os.map(o => o.created_at).sort().slice(-1)[0] : null; };
  const inactive = mine.filter(cu => { const lv = lastVisit(cu.phone); return lv && (Date.now() - new Date(lv).getTime()) > 30 * 864e5; });
  const totalDue = mine.reduce((a, cu) => a + (cu.credit_balance || 0), 0);
  return (
    <div><h1 className="text-2xl font-black">Customers, CRM, Loyalty & Khata</h1><p className="text-slate-500">Purchase history auto-builds from POS bills with phone numbers. Points: ₹10 spent = 1 pt. Credit (Khata) bills show as due balance here.</p>
      {waStatus && (
        <div className={`card mt-4 flex flex-wrap items-center gap-3 !py-3 ${waStatus.connected ? '!border-green-200 bg-green-50' : ''}`}>
          <Smartphone className={waStatus.connected ? 'text-leaf' : 'text-brand'} size={22} />
          <div className="min-w-48 flex-1 text-sm">
            <b>WhatsApp: {waStatus.provider === 'baileys' ? (waStatus.connected ? `Baileys connected ✓ ${waStatus.number || ''}` : 'Baileys not paired') : waStatus.provider === 'cloudapi' ? 'Cloud API' : 'Demo mode (wa.me links)'}</b>
            <div className="text-slate-500">{waStatus.detail}</div>
          </div>
          {waStatus.provider === 'mock' && <span className="text-xs text-slate-400">To auto-send: run <code className="rounded bg-cream px-1">whatsapp-worker/</code> (Baileys) — steps in repo README</span>}
        </div>
      )}
      {msg && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">{msg}</p>}
      <div className="card mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"><input className="input" placeholder="Name" value={c.name} onChange={e => setC({ ...c, name: e.target.value })} /><input className="input" placeholder="Phone" value={c.phone} onChange={e => setC({ ...c, phone: e.target.value })} /><input className="input" placeholder="Email (optional)" value={c.email} onChange={e => setC({ ...c, email: e.target.value })} /><button onClick={add} className="btn-primary"><Users size={16} /> Add Customer</button></div>
      {totalDue > 0 && <div className="card mt-4 border-amber-200 bg-amber-50"><h3 className="flex items-center gap-2 font-black text-amber-800"><NotebookText size={18} /> Total Khata Outstanding: {inr(totalDue)}</h3><p className="text-sm text-amber-700">Tap “WhatsApp Reminder” on any customer below to ask for payment politely.</p></div>}
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{mine.map(cu => (
        <div key={cu.id} className="card"><div className="flex justify-between gap-2"><b className="truncate">{cu.name}</b><span className="chip shrink-0 bg-amber-100 text-amber-700"><Star size={12} /> {cu.loyalty_points} pts</span></div>
          <p className="mt-1 text-sm text-slate-500">{cu.phone} · {cu.visits} visits · spent {inr(cu.total_spent)}</p>
          <p className="mt-1 text-xs">Referral code: <b className="text-brand">{cu.referral_code}</b>{cu.referred_by && <> · referred by {cu.referred_by}</>}</p>
          {(cu.credit_balance || 0) > 0 ? (
            <div className="mt-2 rounded-xl bg-red-50 p-2.5">
              <p className="text-sm font-black text-red-700">Khata due: {inr(cu.credit_balance || 0)}</p>
              <div className="mt-2 flex gap-1.5"><input className="input !py-1.5" type="number" min={0} placeholder="₹ received" value={payAmt[cu.id] || ''} onChange={e => setPayAmt({ ...payAmt, [cu.id]: e.target.value })} /><button onClick={() => recordPayment(cu)} className="btn-primary shrink-0 !py-1.5 !text-xs"><IndianRupee size={13} /> Payment</button></div>
              <button onClick={() => sendReminder(cu)} className="btn-ghost mt-2 w-full !py-1.5 !text-xs"><MessageCircle size={13} /> WhatsApp Reminder</button>
            </div>
          ) : <p className="mt-2 text-xs font-semibold text-leaf">Khata clear ✓</p>}
          <button onClick={() => setOpenHist(openHist === cu.id ? null : cu.id)} className="mt-2 text-xs font-bold text-brand underline">{openHist === cu.id ? 'Hide khata history' : 'Khata history'}</button>
          {openHist === cu.id && <div className="mt-1 space-y-1 text-xs">{khata.filter(t => t.customer_ref === cu.id || t.phone === cu.phone).slice().reverse().map(t => <div key={t.id} className="flex justify-between border-b py-1 last:border-0"><span>{fmtDate(t.created_at)} · {t.type === 'credit' ? 'Bill ' + t.order_no : 'Payment'}<span className="text-slate-400"> · {t.note}</span></span><b className={t.type === 'credit' ? 'text-red-600' : 'text-leaf'}>{t.type === 'credit' ? '+' : '−'}{inr(t.amount)}</b></div>)}{!khata.some(t => t.customer_ref === cu.id || t.phone === cu.phone) && <p className="text-slate-400">No khata transactions yet.</p>}</div>}
          {hasFeature(plan?.features, 'WhatsApp CRM') ? <button onClick={() => sendWa(cu)} className="btn-primary mt-3 !py-2 text-xs w-full"><MessageCircle size={15} /> Send WhatsApp (Baileys/Cloud ready)</button> : <p className="mt-3 text-xs text-slate-400">WhatsApp CRM unlocks on Cafe/Restaurant plans.</p>}
        </div>))}
      </div>
      {!mine.length && <p className="card mt-4 text-slate-400">No customers yet — they appear automatically when you bill with a phone number.</p>}
      {inactive.length > 0 && (
        <div className="card mt-4 border-pink-200 bg-pink-50"><h3 className="flex items-center gap-2 font-black text-pink-800"><HeartHandshake size={19} /> We Miss You — inactive 30+ days ({inactive.length})</h3>
          <div className="mt-2 space-y-1.5">{inactive.map(cu => <div key={cu.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-sm"><span><b>{cu.name}</b> <span className="text-slate-400">· last visit {fmtDate(lastVisit(cu.phone) || '')}</span></span><a href={waLink(cu.phone, waTemplates.weMissYou(tenant.name, cu.name, cu.referral_code))} target="_blank" className="chip bg-green-600 text-white"><MessageCircle size={13} /> Send “We miss you” offer</a></div>)}</div>
        </div>
      )}
      <div className="card mt-4"><h3 className="flex items-center gap-2 font-black"><Gift className="text-brand" size={19} /> Coupons & Rewards</h3>
        <div className="mt-2 flex flex-wrap gap-2"><input className="input !w-40" placeholder="Code e.g. DIWALI20" value={coupon.code} onChange={e => setCoupon({ ...coupon, code: e.target.value })} /><input className="input !w-32" type="number" placeholder="% off" value={coupon.discount_pct} onChange={e => setCoupon({ ...coupon, discount_pct: e.target.value })} /><button onClick={addCoupon} className="btn-primary !py-2">Create Coupon</button></div>
        <div className="mt-2 flex flex-wrap gap-2">{db.coupons.filter(x => x.tenant_id === tenant.id).map(x => <span key={x.id} className="chip bg-brand-light text-brand">{x.code} · {x.discount_pct}% OFF</span>)}</div>
      </div>
    </div>
  );
}
