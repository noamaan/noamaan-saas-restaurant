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
