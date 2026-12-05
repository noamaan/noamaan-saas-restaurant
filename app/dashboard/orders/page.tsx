'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, fmtDate } from '@/lib/utils';
import { hasFeature, Locked } from '@/lib/ui';
export default function Orders() {
  const { db, tenant, plan, update } = useStore(); const [filter, setFilter] = useState('all');
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'KOT') && plan && tenant.category === 'stall') return <Locked feature="KOT & Kitchen Display" />;
  const mine = db.orders.filter(o => o.tenant_id === tenant.id).slice().reverse();
  const shown = mine.filter(o => filter === 'all' || o.order_type === filter || o.status === filter);
  const setKot = (id: string, s: any) => update(prev => { const d = structuredClone(prev); const o = d.orders.find(x => x.id === id); if (o) o.kot_status = s; return d; }, 'kot_' + s);
  const setStatus = (id: string, s: any) => update(prev => { const d = structuredClone(prev); const o = d.orders.find(x => x.id === id); if (o) { o.status = s; if (s === 'cancelled' && o.table_label) { const t = d.tables.find(x => x.tenant_id === tenant.id && x.label === o.table_label); if (t) t.status = 'free'; } } return d; });
  return (
    <div><h1 className="text-2xl font-black">Orders & KOT</h1><p className="text-slate-500">Dine-in, takeaway & delivery — kitchen status included</p>
      <div className="mt-4 flex flex-wrap gap-2">{['all', 'dine_in', 'takeaway', 'delivery', 'open', 'paid'].map(f => <button key={f} onClick={() => setFilter(f)} className={`chip !px-4 !py-2 capitalize ${filter === f ? 'bg-brand text-white' : 'bg-white border'}`}>{f}</button>)}</div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map(o => (
        <div key={o.id} className="card">
          <div className="flex justify-between"><b>{o.order_no}</b><span className={`chip ${o.status === 'paid' ? 'bg-green-100 text-leaf' : o.status === 'cancelled' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'}`}>{o.status}</span></div>
          <p className="mt-1 text-xs text-slate-400 capitalize">{o.order_type.replace('_', ' ')} {o.table_label} · {fmtDate(o.created_at)} · {o.customer_name || 'Walk-in'} {o.synced ? '· ✓ synced' : '· ⏳ unsynced'}</p>
          <ul className="mt-2 text-sm">{o.items.map((i, k) => <li key={k} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{inr(i.price * i.qty)}</span></li>)}</ul>
          <div className="mt-2 flex justify-between border-t pt-2 font-black"><span>Total</span><span className="text-brand">{inr(o.total)}</span></div>
          <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-bold">KOT:</span>
            {['new', 'preparing', 'ready', 'served'].map(s => <button key={s} onClick={() => setKot(o.id, s)} className={`chip capitalize ${o.kot_status === s ? 'bg-ink text-white' : 'bg-cream'}`}>{s}</button>)}
            {o.status !== 'cancelled' && <button onClick={() => setStatus(o.id, 'cancelled')} className="chip bg-red-50 text-red-600 ml-auto">Cancel</button>}
          </div>
        </div>))}</div>
      {!shown.length && <p className="card mt-4 text-slate-400">No orders yet. Create one from POS Billing.</p>}
    </div>
  );
}
