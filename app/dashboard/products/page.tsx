'use client';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { inr, uid, deepClone } from '@/lib/utils';
import { Trash2, Plus, ChefHat, X } from 'lucide-react';
import type { Product } from '@/lib/types';
export default function Products() {
  const { db, tenant, update } = useStore();
  const [f, setF] = useState({ name: '', category: 'Main Course', price: '', gst_rate: '5', veg: true, hsn: '' });
  const [editing, setEditing] = useState<Product | null>(null);
  const [line, setLine] = useState({ inventory_id: '', qty: '' });
  if (!tenant) return null;
  const mine = db.products.filter(p => p.tenant_id === tenant.id);
  const inv = db.inventory.filter(i => i.tenant_id === tenant.id);
  const add = () => { if (!f.name || !f.price) return; update(prev => { const d = deepClone(prev); d.products.push({ id: uid(), tenant_id: tenant.id, name: f.name, category: f.category, price: Number(f.price), gst_rate: Number(f.gst_rate) || 5, veg: f.veg, available: true, description: '', hsn: f.hsn, recipe: [] }); return d; }, 'product_added ' + f.name); setF({ ...f, name: '', price: '', hsn: '' }); };
  const toggle = (id: string) => update(prev => { const d = deepClone(prev); const p = d.products.find(x => x.id === id); if (p) p.available = !p.available; return d; });
  const del = (id: string) => update(prev => { const d = deepClone(prev); d.products = d.products.filter(x => x.id !== id); return d; });
  const liveEditing = editing ? mine.find(p => p.id === editing.id) || null : null;
  const addLine = () => {
    if (!liveEditing || !line.inventory_id || !line.qty) return;
    const item = inv.find(i => i.id === line.inventory_id); if (!item) return;
    update(prev => { const d = deepClone(prev); const p = d.products.find(x => x.id === liveEditing.id); if (p) { p.recipe = [...(p.recipe || []), { inventory_id: item.id, name: item.name, qty: Number(line.qty) || 0, unit: item.unit }]; } return d; }, 'recipe_updated ' + liveEditing.name);
    setLine({ inventory_id: '', qty: '' });
  };
  const removeLine = (idx: number) => { if (!liveEditing) return; update(prev => { const d = deepClone(prev); const p = d.products.find(x => x.id === liveEditing.id); if (p?.recipe) p.recipe = p.recipe.filter((_, i) => i !== idx); return d; }); };
  return (
    <div><h1 className="text-2xl font-black">Menu / Products</h1><p className="text-slate-500">{mine.length} items · also shown on your public digital menu. Add a recipe (BOM) to any dish and stock deducts automatically on every bill.</p>
      <div className="card mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto_auto]">
        <input className="input" placeholder="Item name" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
        <input className="input" placeholder="Category" value={f.category} onChange={e => setF({ ...f, category: e.target.value })} />
        <input className="input" type="number" placeholder="Price ₹" value={f.price} onChange={e => setF({ ...f, price: e.target.value })} />
        <input className="input" placeholder="HSN (opt.)" value={f.hsn} onChange={e => setF({ ...f, hsn: e.target.value })} />
        <select className="input" value={f.gst_rate} onChange={e => setF({ ...f, gst_rate: e.target.value })}><option value="0">GST 0%</option><option value="5">GST 5%</option><option value="12">GST 12%</option><option value="18">GST 18%</option></select>
        <select className="input !w-24" value={f.veg ? 'veg' : 'nonveg'} onChange={e => setF({ ...f, veg: e.target.value === 'veg' })}><option value="veg">🟢 Veg</option><option value="nonveg">🔴 Non-veg</option></select>
        <button onClick={add} className="btn-primary"><Plus size={16} /> Add</button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{mine.map(p => (
        <div key={p.id} className="card !py-3"><div className="flex items-center gap-3"><span className="text-xl">{p.veg ? '🟢' : '🔴'}</span><div className="flex-1 min-w-0"><b className="text-sm">{p.name}</b><div className="text-xs text-slate-400">{p.category} · GST {p.gst_rate}%{p.hsn ? ' · HSN ' + p.hsn : ''}</div>{(p.recipe || []).length > 0 && <div className="text-[11px] font-semibold text-brand">📦 {(p.recipe || []).map(r => `${r.name} ${r.qty}${r.unit || ''}`).join(' + ')}</div>}</div><b className="text-brand">{inr(p.price)}</b>
          <button onClick={() => toggle(p.id)} className={`chip ${p.available ? 'bg-green-100 text-leaf' : 'bg-slate-100 text-slate-400'}`}>{p.available ? 'Available' : 'Sold out'}</button>
          <button onClick={() => del(p.id)} className="text-red-500"><Trash2 size={17} /></button></div>
          <button onClick={() => setEditing(editing?.id === p.id ? null : p)} className="mt-2 flex items-center gap-1 text-xs font-bold text-brand"><ChefHat size={13} /> {editing?.id === p.id ? 'Close recipe' : 'Recipe / BOM — auto stock deduction'}</button>
        </div>))}
      </div>
      {liveEditing && (
        <div className="card mt-4 border-brand/30 shadow-soft">
          <h3 className="font-black">🍳 Recipe for {liveEditing.name}</h3>
          <p className="text-sm text-slate-500">Per 1 serving. On every bill, this much stock is deducted automatically. Voiding a bill restores it.</p>
          <div className="mt-2 space-y-1.5">{(liveEditing.recipe || []).map((r, i) => <div key={i} className="flex items-center justify-between rounded-xl bg-cream px-3 py-2 text-sm"><span><b>{r.name}</b> — {r.qty} {r.unit || ''} / serving</span><button onClick={() => removeLine(i)} className="text-red-500"><X size={15} /></button></div>)}{!(liveEditing.recipe || []).length && <p className="text-sm text-slate-400">No ingredients yet — add below. Example: Biryani → Basmati Rice 0.15 kg.</p>}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <select className="input !w-56" value={line.inventory_id} onChange={e => setLine({ ...line, inventory_id: e.target.value })}><option value="">Select ingredient…</option>{inv.map(i => <option key={i.id} value={i.id}>{i.name} ({i.qty} {i.unit} in stock)</option>)}</select>
            <input className="input !w-32" type="number" step="0.01" min={0} placeholder="Qty / serving" value={line.qty} onChange={e => setLine({ ...line, qty: e.target.value })} />
            <button onClick={addLine} className="btn-primary !py-2"><Plus size={15} /> Add Ingredient</button>
          </div>
          {!inv.length && <p className="mt-2 text-xs text-amber-700">No inventory items yet — add ingredients first from the Inventory page.</p>}
        </div>
      )}
    </div>
  );
}
