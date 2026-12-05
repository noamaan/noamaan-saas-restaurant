'use client';
import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, uid, deepClone } from '@/lib/utils';
import { hasFeature, Locked } from '@/lib/ui';
import { MessageCircle, Star, Gift, Users, Smartphone } from 'lucide-react';
export default function Customers() {
  const { db, tenant, plan, update } = useStore();
  const [c, setC] = useState({ name: '', phone: '', email: '' });
  const [coupon, setCoupon] = useState({ code: '', discount_pct: '' });
  const [msg, setMsg] = useState('');
  const [waStatus, setWaStatus] = useState<any>(null);
  useEffect(() => { fetch('/api/whatsapp/status').then(r => r.json()).then(setWaStatus).catch(() => {}); }, []);
  if (!tenant) return null;
  const mine = db.customers.filter(x => x.tenant_id === tenant.id);
  const add = () => { if (!c.phone) return; update(prev => { const d = deepClone(prev); if (!d.customers.some(x => x.tenant_id === tenant.id && x.phone === c.phone)) d.customers.push({ id: uid(), tenant_id: tenant.id, name: c.name || 'Customer', phone: c.phone, email: c.email, loyalty_points: 0, total_spent: 0, visits: 0, referral_code: 'SPICE' + Math.floor(100 + Math.random() * 900), referred_by: '' }); return d; }); setC({ name: '', phone: '', email: '' }); };
  const sendWa = async (cust: any) => {
    const text = `Namaste ${cust.name}! 🙏 Thank you for visiting ${tenant.name}. You have ${cust.loyalty_points} loyalty points. Use code ${cust.referral_code} to refer a friend & earn rewards!`;
    try { const r = await fetch('/api/whatsapp/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: cust.phone, text }) }); const j = await r.json(); setMsg(j.detail || 'Queued'); if (j.waLink) window.open(j.waLink, '_blank'); }
    catch { window.open(`https://wa.me/91${cust.phone.slice(-10)}?text=${encodeURIComponent(text)}`, '_blank'); }
  };
  const addCoupon = () => { if (!coupon.code || !coupon.discount_pct) return; update(prev => { const d = deepClone(prev); d.coupons.push({ id: uid(), tenant_id: tenant.id, code: coupon.code.toUpperCase(), discount_pct: Number(coupon.discount_pct), active: true }); return d; }, 'coupon_created'); setCoupon({ code: '', discount_pct: '' }); };
  return (
    <div><h1 className="text-2xl font-black">Customers, CRM & Loyalty</h1><p className="text-slate-500">Purchase history auto-builds from POS bills with phone numbers. Points: ₹10 spent = 1 pt.</p>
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
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{mine.map(cu => (
        <div key={cu.id} className="card"><div className="flex justify-between"><b>{cu.name}</b><span className="chip bg-amber-100 text-amber-700"><Star size={12} /> {cu.loyalty_points} pts</span></div>
          <p className="mt-1 text-sm text-slate-500">{cu.phone} · {cu.visits} visits · spent {inr(cu.total_spent)}</p>
          <p className="mt-1 text-xs">Referral code: <b className="text-brand">{cu.referral_code}</b>{cu.referred_by && <> · referred by {cu.referred_by}</>}</p>
          {hasFeature(plan?.features, 'WhatsApp CRM') ? <button onClick={() => sendWa(cu)} className="btn-primary mt-3 !py-2 text-xs w-full"><MessageCircle size={15} /> Send WhatsApp (Baileys/Cloud ready)</button> : <p className="mt-3 text-xs text-slate-400">WhatsApp CRM unlocks on Cafe/Restaurant plans.</p>}
        </div>))}
      </div>
      {!mine.length && <p className="card mt-4 text-slate-400">No customers yet — they appear automatically when you bill with a phone number.</p>}
      <div className="card mt-4"><h3 className="flex items-center gap-2 font-black"><Gift className="text-brand" size={19} /> Coupons & Rewards</h3>
        <div className="mt-2 flex flex-wrap gap-2"><input className="input !w-40" placeholder="Code e.g. DIWALI20" value={coupon.code} onChange={e => setCoupon({ ...coupon, code: e.target.value })} /><input className="input !w-32" type="number" placeholder="% off" value={coupon.discount_pct} onChange={e => setCoupon({ ...coupon, discount_pct: e.target.value })} /><button onClick={addCoupon} className="btn-primary !py-2">Create Coupon</button></div>
        <div className="mt-2 flex flex-wrap gap-2">{db.coupons.filter(x => x.tenant_id === tenant.id).map(x => <span key={x.id} className="chip bg-brand-light text-brand">{x.code} · {x.discount_pct}% OFF</span>)}</div>
      </div>
    </div>
  );
}
