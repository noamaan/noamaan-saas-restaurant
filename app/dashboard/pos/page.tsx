'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useStore } from '@/lib/store';
import { inr, inr2, uid, gstCalc, upiString , deepClone } from '@/lib/utils';
import type { Order, OrderItem } from '@/lib/types';
import { Plus, Minus, Trash2, Printer, QrCode, CheckCircle2, WifiOff } from 'lucide-react';

export default function POS() {
  const { db, tenant, update, syncPendingOrders, pendingSync } = useStore();
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [cat, setCat] = useState('All');
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'delivery'>('takeaway');
  const [table, setTable] = useState('T1');
  const [custName, setCustName] = useState(''); const [custPhone, setCustPhone] = useState('');
  const [discountPct, setDiscountPct] = useState(0); const [coupon, setCoupon] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [receipt, setReceipt] = useState<Order | null>(null);
  const [qr, setQr] = useState(''); const [msg, setMsg] = useState('');
  const [online, setOnline] = useState(true);
  useEffect(() => { const s = () => setOnline(true), o = () => setOnline(false); setOnline(navigator.onLine); window.addEventListener('online', s); window.addEventListener('offline', o); return () => { window.removeEventListener('online', s); window.removeEventListener('offline', o); }; }, []);
  useEffect(() => { try { const d = localStorage.getItem('pos-draft'); if (d) { const p = JSON.parse(d); setCart(p.cart || []); setCustName(p.custName || ''); setCustPhone(p.custPhone || ''); } } catch {} }, []);
  useEffect(() => { try { localStorage.setItem('pos-draft', JSON.stringify({ cart, custName, custPhone })); } catch {} }, [cart, custName, custPhone]);
  if (!tenant) return null;
  const products = db.products.filter(p => p.tenant_id === tenant.id && p.available);
  const cats = ['All', ...Array.from(new Set(products.map(p => p.category)))];
  const tables = db.tables.filter(t => t.tenant_id === tenant.id);
  const calc = gstCalc(cart, discountPct);
  const foundCust = custPhone ? db.customers.find(c => c.tenant_id === tenant.id && c.phone === custPhone) : undefined;
  const add = (p: any) => setCart(prev => { const ex = prev.find(i => i.name === p.name); return ex ? prev.map(i => i.name === p.name ? { ...i, qty: i.qty + 1 } : i) : [...prev, { name: p.name, price: p.price, qty: 1, gst_rate: p.gst_rate }]; });
  const applyCoupon = () => { const c = db.coupons.find(x => x.tenant_id === tenant.id && x.code.toUpperCase() === coupon.trim().toUpperCase() && x.active); if (!c) { setMsg('Invalid or inactive coupon'); return; } setDiscountPct(c.discount_pct); setMsg(`Coupon applied: ${c.discount_pct}% off`); };

  const place = async () => {
    if (!cart.length) return;
    const orderNo = 'BILL-' + String(db.orders.filter(o => o.tenant_id === tenant.id).length + 1).padStart(4, '0');
    const order: Order = { id: uid(), client_id: uid(), tenant_id: tenant.id, order_no: orderNo, order_type: orderType, table_label: orderType === 'dine_in' ? table : '', customer_name: custName, customer_phone: custPhone, items: cart, subtotal: calc.subtotal, discount: calc.discount, discount_pct: discountPct, gst_amount: calc.gst, total: calc.total, payment_method: payMethod, status: 'paid', kot_status: orderType === 'delivery' ? 'new' : 'new', synced: false, sync_target: '', created_at: new Date().toISOString() };
    update(prev => {
      const d = deepClone(prev); d.orders.push(order);
      if (orderType === 'dine_in') { const t = d.tables.find(x => x.tenant_id === tenant.id && x.label === table); if (t) t.status = 'occupied'; }
      if (custPhone) {
        const points = Math.floor(calc.total / 10);
        const ex = d.customers.find(c => c.tenant_id === tenant.id && c.phone === custPhone);
        if (ex) { ex.total_spent += calc.total; ex.visits += 1; ex.loyalty_points += points; if (custName) ex.name = custName; }
        else d.customers.push({ id: uid(), tenant_id: tenant.id, name: custName || 'Walk-in customer', phone: custPhone, email: '', loyalty_points: points, total_spent: calc.total, visits: 1, referral_code: 'SPICE' + Math.floor(100 + Math.random() * 900), referred_by: '' });
      }
      return d;
    }, `bill_created ${orderNo} ${inr(calc.total)} (${orderType})`);
    setReceipt(order); setCart([]); setDiscountPct(0); setCoupon(''); setCustName(''); setCustPhone('');
    try { localStorage.removeItem('pos-draft'); } catch {}
    setTimeout(async () => { const n = await syncPendingOrders(); setMsg(n ? `Bill ${orderNo} synced to server ✓` : (navigator.onLine ? `Bill ${orderNo} saved — will sync shortly` : `Offline: Bill ${orderNo} saved on device, will sync automatically. Not yet marked synced.`)); }, 400);
    if (payMethod === 'upi' && tenant.upi_id) QRCode.toDataURL(upiString(tenant.upi_id, tenant.name, calc.total, orderNo), { width: 220 }).then(setQr).catch(() => {});
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-black">POS Billing</h1>
        <span className={`chip ${online ? 'bg-green-100 text-leaf' : 'bg-red-100 text-red-600'}`}>{online ? '● Online' : '● Offline — saving locally'}</span>
        {pendingSync > 0 && <button onClick={() => syncPendingOrders()} className="chip bg-amber-100 text-amber-700">{pendingSync} pending sync — tap to sync</button>}
      </div>
      {msg && <p className="mt-2 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-700">{msg}</p>}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">{cats.map(c => <button key={c} onClick={() => setCat(c)} className={`chip whitespace-nowrap !px-4 !py-2 ${cat === c ? 'bg-brand text-white' : 'bg-white border'}`}>{c}</button>)}</div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {products.filter(p => cat === 'All' || p.category === cat).map(p => (
              <button key={p.id} onClick={() => add(p)} className="card !p-3 text-left hover:border-brand transition">
                <div className="text-2xl">{p.veg ? '🟢' : '🔴'} 🍛</div><div className="mt-1 text-sm font-bold leading-tight">{p.name}</div>
                <div className="text-brand font-black">{inr(p.price)} <span className="text-[11px] font-normal text-slate-400">+{p.gst_rate}% GST</span></div>
              </button>))}
            {!products.length && <p className="col-span-full text-slate-400">No products yet — add from Menu / Products.</p>}
          </div>
        </div>
        <div id="pos-cart" className="card h-fit scroll-mt-24 shadow-soft lg:sticky lg:top-20">
          <h3 className="font-black">Current Bill</h3>
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-cream p-1 text-xs font-bold">
            {(['dine_in', 'takeaway', 'delivery'] as const).map(t => <button key={t} onClick={() => setOrderType(t)} className={`rounded-lg py-2 capitalize ${orderType === t ? 'bg-brand text-white' : ''}`}>{t.replace('_', ' ')}</button>)}
          </div>
          {orderType === 'dine_in' && <select className="input mt-2" value={table} onChange={e => setTable(e.target.value)}>{tables.map(t => <option key={t.id} value={t.label}>{t.label} ({t.seats} seats · {t.status})</option>)}{!tables.length && <option>T1</option>}</select>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input className="input" placeholder="Customer name" value={custName} onChange={e => setCustName(e.target.value)} />
            <input className="input" placeholder="Phone (loyalty)" value={custPhone} onChange={e => setCustPhone(e.target.value)} />
          </div>
          {foundCust && <p className="mt-1 text-xs font-bold text-leaf">⭐ {foundCust.name} · {foundCust.loyalty_points} pts · {foundCust.visits} visits</p>}
          <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
            {cart.map((i, idx) => <div key={idx} className="flex items-center gap-2 text-sm"><span className="flex-1 truncate font-semibold">{i.name}</span><span className="text-slate-400">{inr(i.price)}</span>
              <button onClick={() => setCart(cart.map((x, j) => j === idx ? { ...x, qty: Math.max(0, x.qty - 1) } : x).filter(x => x.qty > 0))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream active:scale-95"><Minus size={16} /></button><b>{i.qty}</b>
              <button onClick={() => setCart(cart.map((x, j) => j === idx ? { ...x, qty: x.qty + 1 } : x))} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-brand active:scale-95"><Plus size={16} /></button>
              <b className="w-16 text-right">{inr(i.price * i.qty)}</b></div>)}
            {!cart.length && <p className="py-6 text-center text-sm text-slate-400">Tap items to add them here</p>}
          </div>
          <div className="mt-2 flex gap-2"><input className="input" placeholder="Coupon code" value={coupon} onChange={e => setCoupon(e.target.value)} /><button onClick={applyCoupon} className="btn-ghost shrink-0">Apply</button></div>
          <label className="mt-2 block text-xs font-bold text-slate-500">Discount % <input type="number" min={0} max={100} className="input mt-1" value={discountPct} onChange={e => setDiscountPct(Number(e.target.value))} /></label>
          <div className="mt-3 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{inr2(calc.subtotal)}</span></div>
            {calc.discount > 0 && <div className="flex justify-between text-leaf"><span>Discount</span><span>−{inr2(calc.discount)}</span></div>}
            <div className="flex justify-between text-slate-500"><span>{tenant.same_state_gst === false ? 'IGST' : 'CGST 50% + SGST 50%'}</span><span>{inr2(calc.gst)}</span></div>
            <div className="flex justify-between text-lg font-black"><span>Total</span><span className="text-brand">{inr2(calc.total)}</span></div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1 text-xs font-bold">{['cash', 'upi', 'card'].map(m => <button key={m} onClick={() => setPayMethod(m)} className={`rounded-lg border py-2 capitalize ${payMethod === m ? 'border-brand bg-brand-light text-brand' : ''}`}>{m}</button>)}</div>
          <button disabled={!cart.length} onClick={place} className="btn-primary mt-3 w-full !py-3 disabled:opacity-40">{online ? <CheckCircle2 size={18} /> : <WifiOff size={18} />} {online ? 'Place Order & Print Bill' : 'Save Offline Bill'}</button>
          <p className="mt-2 text-center text-[11px] text-slate-400">Offline bills keep a unique ID — syncing can never create a duplicate.</p>
        </div>
      </div>


      {cart.length > 0 && (
        <div className="no-print fixed inset-x-3 z-40 flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-soft lg:hidden" style={{ bottom: 'calc(64px + env(safe-area-inset-bottom))' }}>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{cart.reduce((a, i) => a + i.qty, 0)} item(s) · {inr(calc.total)}</div>
            <div className="text-[11px] text-white/60">{orderType.replace('_', ' ')} {orderType === 'dine_in' ? '· ' + table : ''} · tap View Bill to checkout</div>
          </div>
          <button onClick={() => document.getElementById('pos-cart')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="btn-primary shrink-0 !py-2.5">View Bill 🧾</button>
        </div>
      )}
      {receipt && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" onClick={() => setReceipt(null)}>
          <div className="card w-full max-w-sm shadow-soft" onClick={e => e.stopPropagation()}>
            <div className="text-center"><h3 className="text-xl font-black">{tenant.name}</h3><p className="text-xs text-slate-500">{tenant.city} · GSTIN {tenant.gstin || '—'}</p><p className="text-xs font-bold">{receipt.order_no} · {receipt.order_type} {receipt.table_label}</p></div>
            <div className="mt-3 border-t border-dashed pt-3 text-sm">
              {receipt.items.map((i, k) => <div key={k} className="flex justify-between"><span>{i.name} × {i.qty}</span><span>{inr2(i.price * i.qty)}</span></div>)}
              <div className="mt-2 space-y-1 border-t border-dashed pt-2">
                <div className="flex justify-between"><span>Subtotal</span><span>{inr2(receipt.subtotal)}</span></div>
                {receipt.discount > 0 && <div className="flex justify-between text-leaf"><span>Discount</span><span>−{inr2(receipt.discount)}</span></div>}
                <div className="flex justify-between"><span>GST (5%)</span><span>{inr2(receipt.gst_amount)}</span></div>
                <div className="flex justify-between text-base font-black"><span>Total ({receipt.payment_method.toUpperCase()})</span><span>{inr2(receipt.total)}</span></div>
              </div>
            </div>
            {payMethod === 'upi' && qr && <div className="mt-3 text-center"><img src={qr} alt="UPI QR" className="mx-auto h-44 w-44" /><p className="text-xs font-bold">Scan to pay {inr2(receipt.total)} · {tenant.upi_id}</p></div>}
            <p className="mt-2 text-center text-xs text-slate-400">{receipt.synced ? '✓ Synced to server' : '⏳ Saved on device — will sync when online'} · Thank you! Visit again 🙏</p>
            <div className="mt-3 flex gap-2"><button onClick={() => window.print()} className="btn-primary flex-1"><Printer size={16} /> Print</button><button onClick={() => setReceipt(null)} className="btn-ghost flex-1">New Bill</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
