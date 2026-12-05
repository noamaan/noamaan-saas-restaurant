'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, uid } from '@/lib/utils';
import { Trash2, Plus } from 'lucide-react';
export default function Products() {
  const { db, tenant, update } = useStore();
  const [f, setF] = useState({ name: '', category: 'Main Course', price: '', gst_rate: '5', veg: true });
  if (!tenant) return null;
  const mine = db.products.filter(p => p.tenant_id === tenant.id);
  const add = () => { if (!f.name || !f.price) return; update(prev => { const d = structuredClone(prev); d.products.push({ id: uid(), tenant_id: tenant.id, name: f.name, category: f.category, price: Number(f.price), gst_rate: Number(f.gst_rate) || 5, veg: f.veg, available: true, description: '' }); return d; }, 'product_added ' + f.name); setF({ ...f, name: '', price: '' }); };
  const toggle = (id: string) => update(prev => { const d = structuredClone(prev); const p = d.products.find(x => x.id === id); if (p) p.available = !p.available; return d; });
  const del = (id: string) => update(prev => { const d = structuredClone(prev); d.products = d.products.filter(x => x.id !== id); return d; });
  return (
    <div><h1 className="text-2xl font-black">Menu / Products</h1><p className="text-slate-500">{mine.length} items · also shown on your public digital menu</p>
      <div className="card mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto_auto]">
        <input className="input" placeholder="Item name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <input className="input" placeholder="Category" value={f.category} onChange={e => setF({ ...f, category: e.target.value })} />
        <input className="input" type="number" placeholder="Price ₹" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} />
        <select className="input" value={f.gst_rate} onChange={e => setF({ ...f, gst_rate: e.target.value })}><option value="0">GST 0%</option><option value="5">GST 5%</option><option value="12">GST 12%</option><option value="18">GST 18%</option></select>
        <select className="input !w-24" value={f.veg ? 'veg' : 'nonveg'} onChange={e => setF({ ...f, veg: e.target.value === 'veg' })}><option value="veg">🟢 Veg</option><option value="nonveg">🔴 Non-veg</option></select>
        <button onClick={add} className="btn-primary"><Plus size={16} /> Add</button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{mine.map(p => (
        <div key={p.id} className="card flex items-center gap-3 !py-3"><span className="text-xl">{p.veg ? '🟢' : '🔴'}</span><div className="flex-1"><b className="text-sm">{p.name}</b><div className="text-xs text-slate-400">{p.category} · GST {p.gst_rate}%</div></div><b className="text-brand">{inr(p.price)}</b>
          <button onClick={() => toggle(p.id)} className={`chip ${p.available ? 'bg-green-100 text-leaf' : 'bg-slate-100 text-slate-400'}`}>{p.available ? 'Available' : 'Sold out'}</button>
          <button onClick={() => del(p.id)} className="text-red-500"><Trash2 size={17} /></button></div>))}
      </div>
    </div>
  );
}
