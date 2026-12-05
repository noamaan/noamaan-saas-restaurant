'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, fmtDate, deepClone, applyRecipe, verifyPassword, uid } from '@/lib/utils';
import { hasFeature, Locked } from '@/lib/ui';
import type { KhataTxn, Order } from '@/lib/types';
import { syncKhata } from '@/lib/supabase';
export default function Orders() {
  const { db, tenant, plan, session, update } = useStore(); const [filter, setFilter] = useState('all');
  const [voidOrder, setVoidOrder] = useState<Order | null>(null);
  const [reason, setReason] = useState('Customer cancelled'); const [note, setNote] = useState('');
  const [pinEmail, setPinEmail] = useState(''); const [pinPw, setPinPw] = useState(''); const [err, setErr] = useState('');
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'KOT') && plan && tenant.category === 'stall') return <Locked feature="KOT & Kitchen Display" />;
  const mine = db.orders.filter(o => o.tenant_id === tenant.id).slice().reverse();
  const shown = mine.filter(o => filter === 'all' || o.order_type === filter || o.status === filter);
  const setKot = (id: string, s: any) => update(prev => { const d = deepClone(prev); const o = d.orders.find(x => x.id === id); if (o) { o.kot_status = s; o.synced = false; } return d; }, 'kot_' + s);
  const confirmVoid = async () => {
    if (!voidOrder) return;
    const e = pinEmail.trim().toLowerCase();
    const mgr = db.users.find(u => u.email.toLowerCase() === e && u.tenantId === tenant.id && (u.staffRole === 'owner' || u.staffRole === 'manager'));
    if (!mgr) { setErr('No owner/manager found with that email for this business.'); return; }
    if (!(await verifyPassword(mgr.password, pinPw))) { setErr('Incorrect manager password/PIN.'); return; }
    const holder: { txn?: KhataTxn } = {};
    const target = voidOrder;
    update(prev => {
      const d = deepClone(prev); const o = d.orders.find(x => x.id === target.id); if (!o) return d;
      o.status = 'cancelled'; o.void_reason = reason + (note ? ' — ' + note : ''); o.voided_by = mgr.name + ' (' + mgr.email + ')'; o.voided_at = new Date().toISOString(); o.synced = false;
      if (o.table_label) { const t = d.tables.find(x => x.tenant_id === tenant.id && x.label === o.table_label); if (t) t.status = 'free'; }
      applyRecipe(d, tenant.id, o.items, -1); // restore deducted stock
      if (o.payment_method === 'credit' && o.customer_phone) {
        const cust = d.customers.find(c => c.tenant_id === tenant.id && c.phone === o.customer_phone);
        if (cust) { cust.credit_balance = Math.max(0, Math.round(((cust.credit_balance || 0) - o.total) * 100) / 100); }
        const txn: KhataTxn = { id: uid(), tenant_id: tenant.id, customer_ref: cust?.id || '', customer_name: o.customer_name || cust?.name || 'Customer', phone: o.customer_phone, type: 'payment', amount: o.total, order_no: o.order_no, note: 'Void reversal: ' + o.void_reason, created_by: session?.email || '', created_at: new Date().toISOString() };
        (d.khata = d.khata || []).push(txn); holder.txn = txn;
      }
      return d;
    }, `bill_voided ${target.order_no} ${inr(target.total)} by ${mgr.email} — ${reason}`);
    if (holder.txn) syncKhata(holder.txn);
    setVoidOrder(null); setPinPw(''); setNote(''); setErr('');
  };
  return (
    <div><h1 className="text-2xl font-black">Orders & KOT</h1><p className="text-slate-500">Dine-in, takeaway & delivery — kitchen status included. Cancelling a bill needs a manager PIN + reason and is recorded.</p>
      <div className="mt-4 flex flex-wrap gap-2">{['all', 'dine_in', 'takeaway', 'delivery', 'open', 'paid', 'cancelled'].map(f => <button key={f} onClick={() => setFilter(f)} className={`chip !px-4 !py-2 capitalize ${filter === f ? 'bg-brand text-white' : 'bg-white border'}`}>{f}</button>)}</div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map(o => (
        <div key={o.id} className={`card ${o.status === 'cancelled' ? 'opacity-70' : ''}`}>
          <div className="flex justify-between"><b>{o.order_no}</b><span className={`chip ${o.status === 'paid' ? 'bg-green-100 text-leaf' : o.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>{o.status}</span></div>
          <p className="mt-1 text-xs text-slate-400 capitalize">{o.order_type.replace('_', ' ')} {o.table_label} · {fmtDate(o.created_at)} · {o.customer_name || 'Walk-in'} · {o.payment_method}{o.created_by ? ' · by ' + o.created_by : ''} {o.synced ? '· ✓ synced' : '· ⏳ unsynced'}</p>
          {o.status === 'cancelled' && <p className="mt-1 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-700">Voided{o.void_reason ? ': ' + o.void_reason : ''}{o.voided_by ? ' · by ' + o.voided_by : ''}</p>}
          <ul className="mt-2 text-sm">{o.items.map((i, k) => <li key={k} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{inr(i.price * i.qty)}</span></li>)}</ul>
          <div className="mt-2 flex justify-between border-t pt-2 font-black"><span>Total</span><span className="text-brand">{inr(o.total)}</span></div>
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-bold">KOT:</span>
            {['new', 'preparing', 'ready', 'served'].map(s => <button key={s} onClick={() => setKot(o.id, s)} className={`chip capitalize ${o.kot_status === s ? 'bg-ink text-white' : 'bg-cream'}`}>{s}</button>)}
            {o.status !== 'cancelled' && <button onClick={() => { setVoidOrder(o); setErr(''); }} className="chip bg-red-50 text-red-600 ml-auto">Void Bill</button>}
          </div>
        </div>))}</div>
      {!shown.length && <p className="card mt-4 text-slate-400">No orders yet. Create one from POS Billing.</p>}
      {voidOrder && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" onClick={() => setVoidOrder(null)}>
          <div className="card w-full max-w-md shadow-soft" onClick={e => e.stopPropagation()}>
            <h3 className="font-black">🔐 Void Bill {voidOrder.order_no} — {inr(voidOrder.total)}</h3>
            <p className="mt-1 text-sm text-slate-500">Stock will be restored{voidOrder.payment_method === 'credit' ? ' and the Khata entry reversed' : ''}. This void is permanently recorded with the manager's name.</p>
            <label className="mt-3 block text-sm font-bold">Reason *<select className="input mt-1" value={reason} onChange={e => setReason(e.target.value)}>{['Customer cancelled', 'Wrong order entered', 'Item unavailable', 'Duplicate bill', 'Pricing mistake', 'Other'].map(r => <option key={r}>{r}</option>)}</select></label>
            <input className="input mt-2" placeholder="Note (optional)" value={note} onChange={e => setNote(e.target.value)} />
            <input className="input mt-2" placeholder="Manager email *" value={pinEmail} onChange={e => setPinEmail(e.target.value)} />
            <input className="input mt-2" type="password" placeholder="Manager password / PIN *" value={pinPw} onChange={e => setPinPw(e.target.value)} />
            {err && <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-600">{err}</p>}
            <div className="mt-3 flex gap-2"><button onClick={confirmVoid} className="btn-primary flex-1 !bg-red-600">Void Bill</button><button onClick={() => setVoidOrder(null)} className="btn-ghost">Back</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
