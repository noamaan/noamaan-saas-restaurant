'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useStore } from '@/lib/store';
import { inr, uid, gstCalc, deepClone, applyRecipe } from '@/lib/utils';
import { waSend, waTemplates } from '@/lib/whatsapp';
import { Plus, Minus, ShoppingBag, CheckCircle2 } from 'lucide-react';
export default function PublicMenu() {
  const slug = useParams().slug as string;
  const { db, update, syncPendingOrders } = useStore();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [placed, setPlaced] = useState('');
  const tenant = db.tenants.find(t => t.slug === slug);
  if (!tenant) return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-black">Menu not found</h1><p className="text-slate-500">This business hasn&apos;t published a menu yet.</p></div></main>;
  const items = db.products.filter(p => p.tenant_id === tenant.id && p.available);
  const cats = Array.from(new Set(items.map(i => i.category)));
  const cartItems = items.filter(i => cart[i.id]).map(i => ({ name: i.name, price: i.price, qty: cart[i.id], gst_rate: i.gst_rate, product_id: i.id }));
  const calc = gstCalc(cartItems, 0);
  const place = () => {
    if (!cartItems.length) return;
    const no = 'ORD-' + String(db.orders.filter(o => o.tenant_id === tenant.id).length + 1).padStart(4, '0');
    update(prev => { const d = deepClone(prev); d.orders.push({ id: uid(), client_id: uid(), tenant_id: tenant.id, order_no: no, order_type: 'takeaway', table_label: '', customer_name: name, customer_phone: phone, items: cartItems, subtotal: calc.subtotal, discount: 0, discount_pct: 0, gst_amount: calc.gst, total: calc.total, payment_method: 'upi', status: 'open', kot_status: 'new', created_by: 'Online Menu', synced: false, sync_target: '', created_at: new Date().toISOString() }); applyRecipe(d, tenant.id, cartItems, 1); return d; });
    if (phone.trim().length >= 10) waSend(phone, waTemplates.orderConfirmation(tenant.name, no, calc.total)).catch(() => {});
    setPlaced(no); setCart({}); setTimeout(() => syncPendingOrders(), 400);
  };
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <div className="text-center"><span className="text-5xl">🍽️</span><h1 className="mt-2 text-3xl font-black">{tenant.name}</h1><p className="text-slate-500 capitalize">{tenant.category} · {tenant.city} · GST prices included breakup at bill</p></div>
      {placed && <div className="card mt-5 border-green-200 bg-green-50 text-center"><CheckCircle2 className="mx-auto text-leaf" size={32} /><b>Order {placed} placed!</b><p className="text-sm">The kitchen has your ticket. Please pay at the counter via UPI QR / cash.</p></div>}
      {cats.map(c => <section key={c} className="mt-7"><h2 className="font-black text-xl">{c}</h2><div className="mt-2 space-y-2">{items.filter(i => i.category === c).map(i => (
        <div key={i.id} className="card flex items-center gap-3 !py-3"><span className="text-xl">{i.veg ? '🟢' : '🔴'}</span><div className="flex-1"><b className="text-sm">{i.name}</b><div className="text-xs text-slate-400">incl. GST breakup at billing</div></div><b className="text-brand">{inr(i.price)}</b>
          <span className="flex items-center gap-1"><button onClick={() => setCart({ ...cart, [i.id]: Math.max(0, (cart[i.id] || 0) - 1) })} className="grid h-8 w-8 place-items-center rounded-full bg-cream"><Minus size={15} /></button><b className="w-5 text-center">{cart[i.id] || 0}</b><button onClick={() => setCart({ ...cart, [i.id]: (cart[i.id] || 0) + 1 })} className="grid h-8 w-8 place-items-center rounded-full bg-brand text-white"><Plus size={15} /></button></span></div>))}
      </div></section>)}
      {cartItems.length > 0 && <div className="card sticky bottom-4 mt-7 shadow-soft">
        <div className="grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Your name" value={name} onChange={e => setName(e.target.value)} /><input className="input" placeholder="Phone" value={phone} onChange={e => setPhone(e.target.value)} /></div>
        <div className="mt-2 flex items-center justify-between"><span className="text-sm">Subtotal {inr(calc.subtotal)} + GST {inr(calc.gst)}</span><b className="text-lg text-brand">{inr(calc.total)}</b></div>
        <button onClick={place} className="btn-primary mt-2 w-full !py-3"><ShoppingBag size={18} /> Place Order — {inr(calc.total)}</button>
      </div>}
      <p className="mt-8 text-center text-xs text-slate-400">Powered by RasoiCloud · {tenant.name} · UPI: {tenant.upi_id}</p>
    </main>
  );
}
