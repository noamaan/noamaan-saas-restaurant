'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useStore } from '@/lib/store';
import { inr, inr2, uid, gstCalc, upiString , deepClone, applyRecipe, verifyPassword } from '@/lib/utils';
import type { KhataTxn, Order, OrderItem } from '@/lib/types';
import { waSend, waTemplates, waLink } from '@/lib/whatsapp';
import { syncKhata } from '@/lib/supabase';
import { Plus, Minus, Trash2, Printer, QrCode, CheckCircle2, WifiOff } from 'lucide-react';

async function printBluetooth(text: string): Promise<string> {
  const nav: any = typeof navigator !== 'undefined' ? navigator : {};
  if (!nav.bluetooth) return 'Bluetooth printing needs Chrome on Android/Windows (Web Bluetooth). Please use the Print button on this device, or a browser-print thermal printer.';
  try {
    const device = await nav.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455'] });
    const server = await device.gatt.connect();
    const uuids = ['49535343-fe7d-4ae5-8fa9-9fafd205e455', '49535343-1e4d-4bd9-ba61-23c647249616', '0000fee7-0000-1000-8000-00805f9b34fb', '000018f0-0000-1000-8000-00805f9b34fb'];
    let wrote = false;
    for (const u of uuids) { try { const svc = await server.getPrimaryService(u); const chars = await svc.getCharacteristics(); for (const c of chars) { if (c.properties?.write || c.properties?.writeWithoutResponse) { const data = new TextEncoder().encode(text + '\n\n'); await c.writeValue(data); wrote = true; break; } } } catch {} if (wrote) break; }
    try { device.gatt.disconnect(); } catch {}
    return wrote ? 'Receipt sent to Bluetooth printer ✓' : 'Printer connected but no printable service found. Use Print (browser) for this model.';
  } catch (e: any) { return 'Bluetooth print cancelled/unavailable: ' + (e?.message || 'unknown error'); }
}
export default function POS() {
  const { db, tenant, session, update, syncPendingOrders, pendingSync } = useStore();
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
  const [showPin, setShowPin] = useState(false); const [pinEmail, setPinEmail] = useState(''); const [pinPw, setPinPw] = useState(''); const [pinErr, setPinErr] = useState(''); const [btMsg, setBtMsg] = useState('');
  useEffect(() => { const s = () => setOnline(true), o = () => setOnline(false); setOnline(navigator.onLine); window.addEventListener('online', s); window.addEventListener('offline', o); return () => { window.removeEventListener('online', s); window.removeEventListener('offline', o); }; }, []);
  useEffect(() => { try { const d = localStorage.getItem('pos-draft'); if (d) { const p = JSON.parse(d); setCart(p.cart || []); setCustName(p.custName || ''); setCustPhone(p.custPhone || ''); } } catch {} }, []);
  useEffect(() => { try { localStorage.setItem('pos-draft', JSON.stringify({ cart, custName, custPhone })); } catch {} }, [cart, custName, custPhone]);
  if (!tenant) return null;
  const products = db.products.filter(p => p.tenant_id === tenant.id && p.available);
  const cats = ['All', ...Array.from(new Set(products.map(p => p.category)))];
  const tables = db.tables.filter(t => t.tenant_id === tenant.id);
  const calc = gstCalc(cart, discountPct);
  const foundCust = custPhone ? db.customers.find(c => c.tenant_id === tenant.id && c.phone === custPhone) : undefined;
  const add = (p: any) => setCart(prev => { const ex = prev.find(i => (i.product_id && i.product_id === p.id) || i.name === p.name); return ex ? prev.map(i => i === ex ? { ...i, qty: i.qty + 1 } : i) : [...prev, { name: p.name, price: p.price, qty: 1, gst_rate: p.gst_rate, product_id: p.id }]; });
  const applyCoupon = () => { const c = db.coupons.find(x => x.tenant_id === tenant.id && x.code.toUpperCase() === coupon.trim().toUpperCase() && x.active); if (!c) { setMsg('Invalid or inactive coupon'); return; } setDiscountPct(c.discount_pct); setMsg(`Coupon applied: ${c.discount_pct}% off`); };

  const place = async (approved = false) => {
    if (!cart.length) return;
    const discLimit = tenant.discount_limit_pct ?? 20;
    if (discountPct > discLimit && !approved) { setShowPin(true); setPinErr(`Discount ${discountPct}% is above your ${discLimit}% limit — a manager PIN is required.`); return; }
    if (payMethod === 'credit' && !custPhone.trim()) { setMsg('Khata (credit) billing needs the customer phone number — enter it above the bill.'); return; }
    const orderNo = 'BILL-' + String(db.orders.filter(o => o.tenant_id === tenant.id).length + 1).padStart(4, '0');
    const order: Order = { id: uid(), client_id: uid(), tenant_id: tenant.id, order_no: orderNo, order_type: orderType, table_label: orderType === 'dine_in' ? table : '', customer_name: custName, customer_phone: custPhone, items: cart, subtotal: calc.subtotal, discount: calc.discount, discount_pct: discountPct, gst_amount: calc.gst, total: calc.total, payment_method: payMethod, created_by: session?.email || '', status: 'paid', kot_status: orderType === 'delivery' ? 'new' : 'new', synced: false, sync_target: '', created_at: new Date().toISOString() };
    const khataHolder: { txn?: KhataTxn } = {};
    const lowStock: string[] = [];
    update(prev => {
      const d = deepClone(prev); d.orders.push(order);
      if (orderType === 'dine_in') { const t = d.tables.find(x => x.tenant_id === tenant.id && x.label === table); if (t) t.status = 'occupied'; }
      let custId = '';
      if (custPhone) {
        const points = Math.floor(calc.total / 10);
        const ex = d.customers.find(c => c.tenant_id === tenant.id && c.phone === custPhone);
        if (ex) { custId = ex.id; ex.total_spent += calc.total; ex.visits += 1; ex.loyalty_points += points; if (custName) ex.name = custName; }
        else { custId = uid(); d.customers.push({ id: custId, tenant_id: tenant.id, name: custName || 'Walk-in customer', phone: custPhone, email: '', loyalty_points: points, total_spent: calc.total, visits: 1, referral_code: 'SPICE' + Math.floor(100 + Math.random() * 900), referred_by: '', credit_balance: 0, gstin: '' }); }
        if (payMethod === 'credit') {
          const cust = d.customers.find(c => c.id === custId); if (cust) cust.credit_balance = Math.round(((cust.credit_balance || 0) + calc.total) * 100) / 100;
          const txn: KhataTxn = { id: uid(), tenant_id: tenant.id, customer_ref: custId, customer_name: custName || cust?.name || 'Customer', phone: custPhone, type: 'credit', amount: calc.total, order_no: orderNo, note: 'Khata bill ' + orderNo, created_by: session?.email || '', created_at: new Date().toISOString() };
          (d.khata = d.khata || []).push(txn); khataHolder.txn = txn;
        }
      }
      lowStock.push(...applyRecipe(d, tenant.id, cart, 1));
      return d;
    }, `bill_created ${orderNo} ${inr(calc.total)} (${orderType}${payMethod === 'credit' ? ', khata' : ''}${discountPct > (tenant.discount_limit_pct ?? 20) ? ', discount manager-approved' : ''})`);
    setReceipt(order); setCart([]); setDiscountPct(0); setCoupon(''); setCustName(''); setCustPhone('');
    try { localStorage.removeItem('pos-draft'); } catch {}
    if (khataHolder.txn) syncKhata(khataHolder.txn);
    if (custPhone) { const pts = payMethod === 'credit' ? 0 : Math.floor(calc.total / 10); waSend(custPhone, payMethod === 'credit' ? `Namaste ${custName || 'ji'}! 🙏 Bill ${orderNo} from ${tenant.name} — ₹${calc.total.toFixed(2)} added to your Khata. Please pay when convenient. Dhanyavaad!` : waTemplates.receipt(tenant.name, orderNo, calc.total, pts)).catch(() => {}); }
    if (lowStock.length && tenant.phone) waSend(tenant.phone, waTemplates.lowStock(tenant.name, Array.from(new Set(lowStock)))).catch(() => {});
    setTimeout(async () => { const n = await syncPendingOrders(); setMsg(n ? `Bill ${orderNo} synced to server ✓` : (navigator.onLine ? `Bill ${orderNo} saved — will sync shortly` : `Offline: Bill ${orderNo} saved on device, will sync automatically. Not yet marked synced.`)); }, 400);
    if (payMethod === 'upi' && tenant.upi_id) QRCode.toDataURL(upiString(tenant.upi_id, tenant.name, calc.total, orderNo), { width: 220 }).then(setQr).catch(() => {});
  };

  const verifyManager = async () => {
    const e = pinEmail.trim().toLowerCase();
    const mgr = db.users.find(u => u.email.toLowerCase() === e && u.tenantId === tenant.id && (u.staffRole === 'owner' || u.staffRole === 'manager'));
    if (!mgr) { setPinErr('No owner/manager found with that email for this business.'); return; }
    if (!(await verifyPassword(mgr.password, pinPw))) { setPinErr('Incorrect manager password/PIN.'); return; }
    setShowPin(false); setPinPw(''); setPinErr(''); place(true);
  };
  const receiptText = receipt ? [tenant.name, tenant.address || tenant.city, tenant.fssai_no ? 'FSSAI ' + tenant.fssai_no : '', tenant.gstin ? 'GSTIN ' + tenant.gstin : '', receipt.order_no + ' ' + receipt.order_type, ...receipt.items.map(i => `${i.name} x${i.qty}  ${inr2(i.price * i.qty)}`), 'Total (' + receipt.payment_method.toUpperCase() + ') ' + inr2(receipt.total), 'Thank you! Visit again'].filter(Boolean).join('\n') : '';
  return (
    <div className="pb-28 lg:pb-2">
      <div className="flex flex-wrap items-center gap-2"><h1 className="text-lg font-black md:text-xl">POS Billing</h1>
        <span className={`chip ${online ? 'bg-green-100 text-leaf' : 'bg-red-100 text-red-600'}`}>{online ? '● Online' : '● Offline — saving locally'}</span>
        {pendingSync > 0 && <button onClick={() => syncPendingOrders()} className="chip bg-amber-100 text-amber-700">{pendingSync} pending sync — tap to sync</button>}
      </div>
      {msg && <p className="mt-2 rounded-xl bg-green-50 px-3 py-2 text-[13px] font-semibold text-green-700">{msg}</p>}
      <div className="mt-3 grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">{cats.map(c => <button key={c} onClick={() => setCat(c)} className={`chip whitespace-nowrap !px-3 !py-1.5 !text-[11px] ${cat === c ? 'bg-brand text-white' : 'bg-white border'}`}>{c}</button>)}</div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 min-[480px]:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
            {products.filter(p => cat === 'All' || p.category === cat).map(p => (
              <button key={p.id} onClick={() => add(p)} className="rounded-xl border border-slate-200/80 bg-white p-2 text-left shadow-sm transition hover:border-brand active:scale-[.96]">
                <div className="flex items-center justify-between text-[10px] leading-none"><span>{p.veg ? '🟢' : '🔴'}</span><span className="text-[13px] leading-none">🍛</span></div>
                <div className="mt-1 min-h-[26px] text-[11.5px] font-bold leading-[1.12] line-clamp-2">{p.name}</div>
                <div className="mt-0.5 text-[12.5px] font-extrabold text-brand">{inr(p.price)} <span className="text-[8.5px] font-medium text-slate-400">+{p.gst_rate}% GST</span></div>
              </button>))}
            {!products.length && <p className="col-span-full text-slate-400">No products yet — add from Menu / Products.</p>}
          </div>
        </div>
        <div id="pos-cart" className="card scroll-mt-20 !p-3 shadow-soft lg:sticky lg:top-3 lg:max-h-[calc(100dvh-1.5rem)] lg:overflow-y-auto">
          <h3 className="text-sm font-black">Current Bill</h3>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-cream p-1 text-[11px] font-bold">
            {(['dine_in', 'takeaway', 'delivery'] as const).map(t => <button key={t} onClick={() => setOrderType(t)} className={`rounded-md py-1.5 capitalize ${orderType === t ? 'bg-brand text-white' : ''}`}>{t.replace('_', ' ')}</button>)}
          </div>
          {orderType === 'dine_in' && <select className="input mt-2" value={table} onChange={e => setTable(e.target.value)}>{tables.map(t => <option key={t.id} value={t.label}>{t.label} ({t.seats} seats · {t.status})</option>)}{!tables.length && <option>T1</option>}</select>}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input className="input" placeholder="Customer name" value={custName} onChange={e => setCustName(e.target.value)} />
            <input className="input" placeholder="Phone (loyalty)" value={custPhone} onChange={e => setCustPhone(e.target.value)} />
          </div>
          {foundCust && <p className="mt-1 text-xs font-bold text-leaf">⭐ {foundCust.name} · {foundCust.loyalty_points} pts · {foundCust.visits} visits{(foundCust.credit_balance || 0) > 0 && <span className="text-red-600"> · Khata due {inr(foundCust.credit_balance || 0)}</span>}</p>}
          <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-0.5 lg:max-h-52">
            {cart.map((i, idx) => <div key={idx} className="flex items-center gap-1.5 text-[13px]"><span className="min-w-0 flex-1 truncate font-semibold">{i.name}</span><span className="hidden text-slate-400 min-[420px]:inline">{inr(i.price)}</span>
              <button aria-label="Decrease" onClick={() => setCart(cart.map((x, j) => j === idx ? { ...x, qty: Math.max(0, x.qty - 1) } : x).filter(x => x.qty > 0))} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream active:scale-95"><Minus size={14} /></button><b className="w-5 text-center">{i.qty}</b>
              <button aria-label="Increase" onClick={() => setCart(cart.map((x, j) => j === idx ? { ...x, qty: x.qty + 1 } : x))} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-light text-brand active:scale-95"><Plus size={14} /></button>
              <b className="w-14 shrink-0 text-right">{inr(i.price * i.qty)}</b></div>)}
            {!cart.length && <p className="py-4 text-center text-[13px] text-slate-400">Tap items to add them here</p>}
          </div>
          <div className="mt-2 flex gap-2"><input className="input" placeholder="Coupon code" value={coupon} onChange={e => setCoupon(e.target.value)} /><button onClick={applyCoupon} className="btn-ghost shrink-0">Apply</button></div>
          <label className="mt-2 block text-xs font-bold text-slate-500">Discount % <input type="number" min={0} max={100} className="input mt-1" value={discountPct} onChange={e => setDiscountPct(Number(e.target.value))} /></label>
          <div className="mt-2 space-y-0.5 border-t pt-2 text-[13px]">
            <div className="flex justify-between"><span>Subtotal</span><span>{inr2(calc.subtotal)}</span></div>
            {calc.discount > 0 && <div className="flex justify-between text-leaf"><span>Discount</span><span>−{inr2(calc.discount)}</span></div>}
            <div className="flex justify-between text-slate-500"><span>{tenant.same_state_gst === false ? 'IGST' : 'CGST 50% + SGST 50%'}</span><span>{inr2(calc.gst)}</span></div>
            <div className="flex justify-between pt-0.5 text-base font-black"><span>Total</span><span className="text-brand">{inr2(calc.total)}</span></div>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1 text-[11px] font-bold">{['cash', 'upi', 'card', 'credit'].map(m => <button key={m} onClick={() => setPayMethod(m)} className={`rounded-lg border py-1.5 ${payMethod === m ? 'border-brand bg-brand-light text-brand' : ''}`}>{m === 'credit' ? 'Khata' : m}</button>)}</div>
          <button disabled={!cart.length} onClick={() => place(false)} className="btn-primary mt-2.5 w-full !py-2.5 text-sm disabled:opacity-40">{online ? <CheckCircle2 size={18} /> : <WifiOff size={18} />} {online ? 'Place Order & Print Bill' : 'Save Offline Bill'}</button>
          <p className="mt-2 text-center text-[11px] text-slate-400">Offline bills keep a unique ID — syncing can never create a duplicate.</p>
        </div>
      </div>


      {cart.length > 0 && (
        <div className="no-print fixed inset-x-3 z-40 flex items-center gap-2.5 rounded-xl bg-ink px-3 py-2 text-white shadow-soft lg:hidden" style={{ bottom: 'calc(60px + env(safe-area-inset-bottom))' }}>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-bold">{cart.reduce((a, i) => a + i.qty, 0)} item(s) · {inr(calc.total)}</div>
            <div className="truncate text-[10px] text-white/60">{orderType.replace('_', ' ')} {orderType === 'dine_in' ? '· ' + table : ''}</div>
          </div>
          <button onClick={() => document.getElementById('pos-cart')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="btn-primary shrink-0 !px-4 !py-2 !text-xs" style={{ minHeight: 38 }}>View Bill 🧾</button>
        </div>
      )}
      {showPin && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={() => setShowPin(false)}>
          <div className="card w-full max-w-sm shadow-soft" onClick={e => e.stopPropagation()}>
            <h3 className="font-black">🔐 Manager Approval Required</h3>
            <p className="mt-1 text-sm text-slate-500">Discount above {tenant.discount_limit_pct ?? 20}% needs an owner/manager password. This approval is recorded in the activity log.</p>
            <input className="input mt-3" placeholder="Manager email" value={pinEmail} onChange={e => setPinEmail(e.target.value)} />
            <input className="input mt-2" type="password" placeholder="Manager password / PIN" value={pinPw} onChange={e => setPinPw(e.target.value)} />
            {pinErr && <p className="mt-2 rounded-lg bg-red-50 p-2 text-xs font-semibold text-red-600">{pinErr}</p>}
            <div className="mt-3 flex gap-2"><button onClick={verifyManager} className="btn-primary flex-1">Approve & Bill</button><button onClick={() => setShowPin(false)} className="btn-ghost">Cancel</button></div>
          </div>
        </div>
      )}
      {receipt && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" onClick={() => setReceipt(null)}>
          <div className="card print-receipt w-full max-w-sm shadow-soft" onClick={e => e.stopPropagation()}>
            <div className="text-center">{tenant.logo_url && <img src={tenant.logo_url} alt="logo" className="mx-auto mb-1 h-14 w-14 rounded-xl object-cover" />}<h3 className="text-xl font-black">{tenant.name}</h3><p className="text-xs text-slate-500">{tenant.address || tenant.city} · {tenant.phone}</p>{tenant.fssai_no && <p className="text-[11px] text-slate-500">FSSAI No: {tenant.fssai_no}</p>}<p className="text-xs text-slate-500">GSTIN {tenant.gstin || '—'}</p><p className="text-xs font-bold">{receipt.order_no} · {receipt.order_type} {receipt.table_label}</p></div>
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
            {btMsg && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-center text-xs font-semibold text-amber-800">{btMsg}</p>}
            <div className="mt-3 flex flex-wrap gap-2">{receipt.customer_phone && <a href={waLink(receipt.customer_phone, waTemplates.receipt(tenant.name, receipt.order_no, receipt.total, Math.floor(receipt.total / 10)))} target="_blank" className="btn-ghost flex-1 !py-2 text-xs">WhatsApp Receipt</a>}<button onClick={async () => setBtMsg(await printBluetooth(receiptText))} className="btn-ghost flex-1 !py-2 text-xs">Bluetooth Print</button><button onClick={() => window.print()} className="btn-primary flex-1"><Printer size={16} /> Print</button><button onClick={() => setReceipt(null)} className="btn-ghost flex-1">New Bill</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
