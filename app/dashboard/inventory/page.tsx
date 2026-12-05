'use client';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { uid, inr, deepClone } from '@/lib/utils';
import { hasFeature, Locked } from '@/lib/ui';
import { AlertTriangle, Plus, Trash2, Send } from 'lucide-react';
import { waSend, waTemplates } from '@/lib/whatsapp';
export default function Inventory() {
  const { db, tenant, plan, update } = useStore();
  const [item, setItem] = useState({ name: '', unit: 'kg', qty: '', reorder_level: '', supplier_name: '' });
  const [sup, setSup] = useState({ name: '', phone: '', email: '' });
  const [exp, setExp] = useState({ title: '', amount: '', category: 'Ingredients' });
  const [alertMsg, setAlertMsg] = useState('');
  const alertedRef = useRef(false);
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'Inventory')) return <Locked feature="Inventory" />;
  const mine = db.inventory.filter(i => i.tenant_id === tenant.id);
  const low = mine.filter(i => i.qty <= i.reorder_level);
  const addItem = () => { if (!item.name) return; update(prev => { const d = deepClone(prev); d.inventory.push({ id: uid(), tenant_id: tenant.id, name: item.name, unit: item.unit, qty: Number(item.qty) || 0, reorder_level: Number(item.reorder_level) || 0, supplier_name: item.supplier_name }); return d; }, 'inventory_added'); setItem({ name: '', unit: 'kg', qty: '', reorder_level: '', supplier_name: '' }); };
  const adjust = (id: string, delta: number) => update(prev => { const d = deepClone(prev); const i = d.inventory.find(x => x.id === id); if (i) i.qty = Math.max(0, +(i.qty + delta).toFixed(2)); return d; });
  const del = (id: string) => update(prev => { const d = deepClone(prev); d.inventory = d.inventory.filter(x => x.id !== id); return d; });
  const addSup = () => { if (!sup.name) return; update(prev => { const d = deepClone(prev); d.suppliers.push({ id: uid(), tenant_id: tenant.id, ...sup }); return d; }); setSup({ name: '', phone: '', email: '' }); };
  const addExp = () => { if (!exp.title || !exp.amount) return; update(prev => { const d = deepClone(prev); d.expenses.push({ id: uid(), tenant_id: tenant.id, title: exp.title, amount: Number(exp.amount), category: exp.category, created_at: new Date().toISOString() }); return d; }, 'expense_added'); setExp({ title: '', amount: '', category: 'Ingredients' }); };
  useEffect(() => {
    if (alertedRef.current || !low.length || !tenant.phone) return;
    const key = 'lowstock-alert-' + tenant.id + '-' + new Date().toISOString().slice(0, 10);
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch {}
    alertedRef.current = true;
    waSend(tenant.phone, waTemplates.lowStock(tenant.name, low.map(i => `${i.name} (${i.qty} ${i.unit} left)`))).then(r => setAlertMsg('Owner WhatsApp low-stock alert: ' + r.detail)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id, low.length]);
  const waFor = (i: any) => { const s = db.suppliers.find(x => x.tenant_id === tenant.id && x.name === i.supplier_name); const msg = encodeURIComponent(`Namaste ${i.supplier_name}, we need ${i.name} (running low at ${i.qty} ${i.unit}). Please deliver urgently. — ${tenant.name}`); return s?.phone ? `https://wa.me/91${s.phone.slice(-10)}?text=${msg}` : `https://wa.me/?text=${msg}`; };
  return (
    <div><h1 className="text-2xl font-black">Inventory, Suppliers & Expenses</h1>
      {alertMsg && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">{alertMsg}</p>}
      {low.length > 0 && <div className="card mt-4 border-red-200 bg-red-50"><h3 className="flex items-center gap-2 font-black text-red-600"><AlertTriangle size={18} /> Low-stock alerts ({low.length})</h3><button onClick={async () => { if (tenant.phone) { const r = await waSend(tenant.phone, waTemplates.lowStock(tenant.name, low.map(i => `${i.name} (${i.qty} ${i.unit} left)`))); setAlertMsg('Owner alert sent: ' + r.detail); } }} className="btn-primary mt-2 !py-1.5 !text-xs"><Send size={13} /> Alert owner on WhatsApp now</button>{low.map(i => <div key={i.id} className="mt-1 flex flex-wrap items-center gap-2 text-sm"><span><b>{i.name}</b> — {i.qty} {i.unit} left (reorder at {i.reorder_level})</span><a href={waFor(i)} target="_blank" className="chip bg-green-600 text-white">Order on WhatsApp</a></div>)}</div>}
      <div className="card mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <input className="input" placeholder="Ingredient" value={item.name} onChange={e => setItem({ ...item, name: e.target.value })} />
        <select className="input" value={item.unit} onChange={e => setItem({ ...item, unit: e.target.value })}>{['kg', 'g', 'L', 'pc', 'packets'].map(u => <option key={u}>{u}</option>)}</select>
        <input className="input" type="number" placeholder="Qty" value={item.qty} onChange={e => setItem({ ...item, qty: e.target.value })} />
        <input className="input" type="number" placeholder="Reorder level" value={item.reorder_level} onChange={e => setItem({ ...item, reorder_level: e.target.value })} />
        <select className="input" value={item.supplier_name} onChange={e => setItem({ ...item, supplier_name: e.target.value })}><option value="">Supplier…</option>{db.suppliers.filter(s => s.tenant_id === tenant.id).map(s => <option key={s.id}>{s.name}</option>)}</select>
        <button onClick={addItem} className="btn-primary"><Plus size={16} /> Add Stock</button>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="card"><h3 className="font-black">Stock register</h3><div className="mt-2 space-y-2">{mine.map(i => (
          <div key={i.id} className="flex flex-wrap items-center gap-2 border-b py-2 text-sm last:border-0"><span className="flex-1"><b>{i.name}</b> <span className="text-slate-400">· {i.supplier_name || '—'}</span></span>
            <button onClick={() => adjust(i.id, -1)} className="chip bg-cream">−1</button><b className={i.qty <= i.reorder_level ? 'text-red-600' : ''}>{i.qty} {i.unit}</b><button onClick={() => adjust(i.id, 1)} className="chip bg-cream">+1</button>
            <button onClick={() => adjust(i.id, 10)} className="chip bg-green-100 text-leaf">+10 purchase</button><button onClick={() => del(i.id)} className="text-red-500"><Trash2 size={15} /></button></div>))}
          {!mine.length && <p className="text-slate-400 text-sm">No stock items yet.</p>}</div></div>
        <div className="space-y-3">
          <div className="card"><h3 className="font-black">Suppliers</h3>
            <div className="mt-2 flex flex-wrap gap-2"><input className="input !w-40" placeholder="Name" value={sup.name} onChange={e => setSup({ ...sup, name: e.target.value })} /><input className="input !w-36" placeholder="Phone" value={sup.phone} onChange={e => setSup({ ...sup, phone: e.target.value })} /><button onClick={addSup} className="btn-primary !py-2">Add</button></div>
            {db.suppliers.filter(s => s.tenant_id === tenant.id).map(s => <div key={s.id} className="mt-2 flex justify-between text-sm border-b py-1.5"><span><b>{s.name}</b> · {s.phone}</span>{s.phone && <a className="chip bg-green-100 text-leaf" target="_blank" href={`https://wa.me/91${s.phone.slice(-10)}`}>WhatsApp</a>}</div>)}</div>
          <div className="card"><h3 className="font-black">Expenses <span className="text-sm text-slate-400">(total {inr(db.expenses.filter(e => e.tenant_id === tenant.id).reduce((a, e) => a + e.amount, 0))})</span></h3>
            <div className="mt-2 flex flex-wrap gap-2"><input className="input !w-44" placeholder="Title" value={exp.title} onChange={e => setExp({ ...exp, title: e.target.value })} /><input className="input !w-28" type="number" placeholder="₹ Amount" value={exp.amount} onChange={e => setExp({ ...exp, amount: e.target.value })} /><button onClick={addExp} className="btn-primary !py-2">Add</button></div>
            {db.expenses.filter(e => e.tenant_id === tenant.id).slice().reverse().map(e => <div key={e.id} className="mt-1.5 flex justify-between text-sm"><span>{e.title} <span className="text-slate-400">· {e.category}</span></span><b>{inr(e.amount)}</b></div>)}</div>
        </div>
      </div>
    </div>
  );
}
