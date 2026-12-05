import type { DB, OrderItem } from './types';
export const inr = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
export const inr2 = (n: number) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
export const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shop';
export function gstCalc(items: { price: number; qty: number; gst_rate: number }[], discountPct = 0) {
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const discount = Math.round(subtotal * (discountPct / 100) * 100) / 100;
  const taxable = subtotal - discount;
  // GST computed on discounted value pro-rata per line rate
  let gst = 0;
  items.forEach(i => { gst += (i.price * i.qty) * (1 - discountPct / 100) * (i.gst_rate / 100); });
  gst = Math.round(gst * 100) / 100;
  return { subtotal: Math.round(subtotal * 100) / 100, discount, taxable: Math.round(taxable * 100) / 100, gst, total: Math.round((taxable + gst) * 100) / 100 };
}
export const todayStr = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const upiString = (payee: string, name: string, amount: number, note: string) => `upi://pay?pa=${encodeURIComponent(payee)}&pn=${encodeURIComponent(name)}&am=${Number(amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;

// structuredClone is unavailable on older iOS Safari — safe fallback (data is plain JSON)
export function deepClone<T>(v: T): T {
  if (typeof structuredClone === 'function') { try { return structuredClone(v); } catch {} }
  return JSON.parse(JSON.stringify(v));
}

// Password hashing for local-first tenant/staff accounts (never store plaintext for new users).
export async function hashPassword(pw: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rasoicloud:' + pw));
    return 'sha256:' + Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < pw.length; i++) { const ch = pw.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    return 'sha256:fb' + (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16);
  }
}
export async function verifyPassword(stored: string, input: string): Promise<boolean> {
  if (stored && stored.startsWith('sha256:')) return (await hashPassword(input)) === stored;
  return stored === input; // legacy demo seed accounts only
}

// ---- Phase 3 helpers ----
export const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v || '');
export const daysUntil = (dateStr?: string) => { if (!dateStr) return 9999; const d = Math.ceil((new Date(dateStr + 'T23:59:59').getTime() - Date.now()) / 864e5); return d; };
export function playBeep(times = 2) {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext; if (!Ctx) return;
    const ctx = new Ctx(); let t = ctx.currentTime;
    for (let i = 0; i < times; i++) { const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.25); t += 0.3; }
    setTimeout(() => { try { ctx.close(); } catch {} }, 1500);
  } catch {}
}
export function downloadFile(filename: string, content: string, mime = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type: mime })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
// Recipe / BOM deduction: sign=1 deduct on sale, sign=-1 restore on void. Returns names of items now at/below reorder level.
export function applyRecipe(db: DB, tenantId: string, items: OrderItem[], sign: 1 | -1 = 1): string[] {
  const low: string[] = [];
  items.forEach(it => {
    const prod = db.products.find(p => p.tenant_id === tenantId && ((it.product_id && p.id === it.product_id) || p.name === it.name));
    (prod?.recipe || []).forEach(line => {
      const inv = db.inventory.find(x => x.tenant_id === tenantId && (x.id === line.inventory_id || x.name === line.name));
      if (!inv) return;
      inv.qty = Math.max(0, Math.round((inv.qty - sign * line.qty * it.qty) * 100) / 100);
      if (sign === 1 && inv.qty <= inv.reorder_level) low.push(inv.name);
    });
  });
  return low;
}
export function buildTenantBackup(db: DB, tenantId: string) {
  const t = db.tenants.find(x => x.id === tenantId);
  return {
    app: 'RasoiCloud', version: 1, exported_at: new Date().toISOString(), tenant: t,
    products: db.products.filter(x => x.tenant_id === tenantId),
    orders: db.orders.filter(x => x.tenant_id === tenantId),
    customers: db.customers.filter(x => x.tenant_id === tenantId),
    khata: (db.khata || []).filter(x => x.tenant_id === tenantId),
    day_closings: (db.day_closings || []).filter(x => x.tenant_id === tenantId),
    inventory: db.inventory.filter(x => x.tenant_id === tenantId),
    suppliers: db.suppliers.filter(x => x.tenant_id === tenantId),
    expenses: db.expenses.filter(x => x.tenant_id === tenantId),
    coupons: db.coupons.filter(x => x.tenant_id === tenantId),
    tables: db.tables.filter(x => x.tenant_id === tenantId),
  };
}
