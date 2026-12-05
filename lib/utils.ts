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
