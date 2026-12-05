'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { uid } from '@/lib/utils';
import { hasFeature, Locked } from '@/lib/ui';
export default function Tables() {
  const { db, tenant, plan, update } = useStore(); const [label, setLabel] = useState(''); const [seats, setSeats] = useState(4);
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'Tables')) return <Locked feature="Table Management" />;
  const mine = db.tables.filter(t => t.tenant_id === tenant.id);
  const setStatus = (id: string, s: any) => update(prev => { const d = structuredClone(prev); const t = d.tables.find(x => x.id === id); if (t) t.status = s; return d; });
  const add = () => { if (!label.trim()) return; update(prev => { const d = structuredClone(prev); d.tables.push({ id: uid(), tenant_id: tenant.id, label: label.trim().toUpperCase(), seats, status: 'free' }); return d; }, 'table_added'); setLabel(''); };
  const color = (s: string) => s === 'free' ? 'border-green-200 bg-green-50' : s === 'occupied' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50';
  return (
    <div><h1 className="text-2xl font-black">Table Management</h1>
      <div className="card mt-4 flex flex-wrap gap-2"><input className="input !w-32" placeholder="Label e.g. T9" value={label} onChange={e => setLabel(e.target.value)} /><input type="number" className="input !w-28" value={seats} onChange={e => setSeats(Number(e.target.value))} placeholder="Seats" /><button onClick={add} className="btn-primary">Add Table</button></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{mine.map(t => (
        <div key={t.id} className={`card border-2 text-center ${color(t.status)}`}><div className="text-3xl font-black">{t.label}</div><p className="text-sm text-slate-500">{t.seats} seats · {t.status}</p>
          <div className="mt-2 flex justify-center gap-1">{(['free', 'occupied', 'reserved'] as const).map(s => <button key={s} onClick={() => setStatus(t.id, s)} className={`chip capitalize ${t.status === s ? 'bg-ink text-white' : 'bg-white'}`}>{s}</button>)}</div></div>))}
      </div>
      {!mine.length && <p className="card mt-4 text-slate-400">No tables yet.</p>}
    </div>
  );
}
