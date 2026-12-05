// Modular WhatsApp provider.
// - 'mock' (default): queues messages, returns a wa.me deep link (works everywhere).
// - 'baileys': calls the standalone Baileys worker in whatsapp-worker/ (one persistent
//   process per WhatsApp number; pair by QR). Set WHATSAPP_WORKER_URL + WHATSAPP_WORKER_SECRET.
// - 'cloudapi': Meta WhatsApp Cloud API via fetch (recommended for production SaaS).
export interface WhatsAppMessage { to: string; text: string; }
export interface WhatsAppResult { ok: boolean; provider: string; queued: boolean; waLink: string; detail: string; }
export const waLink = (phone: string, text: string) => `https://wa.me/91${phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(text)}`;
export async function sendWhatsApp(msg: WhatsAppMessage, provider = 'mock'): Promise<WhatsAppResult> {
  const link = waLink(msg.to, msg.text);
  if (provider === 'cloudapi') {
    const token = process.env.WHATSAPP_CLOUD_TOKEN; const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    if (!token || !phoneId) return { ok: false, provider, queued: true, waLink: link, detail: 'Cloud API env vars missing — queued, use wa.me link' };
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: '91' + msg.to.replace(/\D/g, '').slice(-10), type: 'text', text: { body: msg.text } }) });
    return { ok: res.ok, provider, queued: !res.ok, waLink: link, detail: res.ok ? 'Sent via WhatsApp Cloud API' : 'Cloud API failed — queued' };
  }
  if (provider === 'baileys') {
    const workerUrl = process.env.WHATSAPP_WORKER_URL; const secret = process.env.WHATSAPP_WORKER_SECRET;
    if (!workerUrl) return { ok: false, provider, queued: true, waLink: link, detail: 'Baileys worker URL not set (WHATSAPP_WORKER_URL). Run whatsapp-worker/ and set WHATSAPP_PROVIDER=baileys + WHATSAPP_WORKER_URL. Fallback wa.me link ready.' };
    try {
      const res = await fetch(workerUrl.replace(/\/$/, '') + '/send', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(secret ? { 'x-worker-secret': secret } : {}) }, body: JSON.stringify({ to: msg.to, text: msg.text }) });
      const j: any = await res.json().catch(() => ({}));
      return { ok: res.ok, provider, queued: !res.ok, waLink: link, detail: res.ok ? 'Sent via Baileys worker ✓' : (j.error || 'Baileys worker failed — queued, use wa.me link') };
    } catch { return { ok: false, provider, queued: true, waLink: link, detail: 'Baileys worker unreachable — check WHATSAPP_WORKER_URL and that the worker is running. Fallback wa.me link ready.' }; }
  }
  return { ok: true, provider: 'mock', queued: true, waLink: link, detail: 'Queued (mock provider). Use the wa.me link to send instantly.' };
}

// Client-side: send via server route (uses WHATSAPP_PROVIDER env server-side; falls back to wa.me link)
export async function waSend(to: string, text: string): Promise<WhatsAppResult> {
  const link = waLink(to, text);
  try {
    const res = await fetch('/api/whatsapp/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to, text }) });
    const j: any = await res.json().catch(() => ({}));
    return { ok: !!j.ok, provider: j.provider || 'mock', queued: j.queued !== false, waLink: j.waLink || link, detail: j.detail || 'Queued' };
  } catch { return { ok: false, provider: 'mock', queued: true, waLink: link, detail: 'Offline — tap the WhatsApp button to send manually' }; }
}
export const waTemplates = {
  receipt: (shop: string, orderNo: string, total: number, points: number) => `Namaste! 🙏 Bill ${orderNo} from ${shop} — Total ₹${Number(total).toFixed(2)}${points ? ` · You earned ${points} loyalty pts ⭐` : ''}. Thank you, visit again!`,
  orderConfirmation: (shop: string, orderNo: string, total: number) => `Namaste! 🙏 Your order ${orderNo} at ${shop} (₹${Number(total).toFixed(2)}) is confirmed and sent to the kitchen. Please pay via UPI QR/cash at the counter. Dhanyavaad!`,
  lowStock: (shop: string, items: string[]) => `⚠️ Low stock at ${shop}: ${items.join(', ')}. Please purchase urgently. — RasoiCloud`,
  khataReminder: (shop: string, name: string, balance: number) => `Namaste ${name}! 🙏 From ${shop}: your khata balance is ₹${Number(balance).toFixed(2)} pending. Please clear it at your convenience. Dhanyavaad!`,
  daySummary: (shop: string, d: { date: string; total_sales: number; cash_sales: number; upi_sales: number; card_sales: number; credit_sales: number; expenses: number; opening_cash: number; expected_cash: number; actual_cash: number; shortage: number; closing_by: string }) =>
    `📋 Day Closing — ${shop} (${d.date})\nTotal sales: ₹${d.total_sales.toFixed(2)} (Cash ₹${d.cash_sales.toFixed(2)} · UPI ₹${d.upi_sales.toFixed(2)} · Card ₹${d.card_sales.toFixed(2)} · Khata ₹${d.credit_sales.toFixed(2)})\nExpenses: ₹${d.expenses.toFixed(2)}\nOpening cash ₹${d.opening_cash.toFixed(2)} → Expected ₹${d.expected_cash.toFixed(2)} → Actual ₹${d.actual_cash.toFixed(2)} (${d.shortage > 0 ? 'Shortage ₹' + d.shortage.toFixed(2) + ' ⚠️' : d.shortage < 0 ? 'Surplus ₹' + Math.abs(d.shortage).toFixed(2) : 'Matched ✓'})\nClosed by ${d.closing_by}`,
  expiryReminder: (shop: string, plan: string, daysLeft: number, endDate: string) => daysLeft < 0
    ? `⚠️ ${shop}: your RasoiCloud ${plan} plan expired on ${endDate}. Renew now to keep billing uninterrupted: https://rasoicloud-mvp.vercel.app/dashboard/billing`
    : `⏰ ${shop}: your RasoiCloud ${plan} plan ends in ${daysLeft} day(s) (${endDate}). Renew early to avoid interruption: https://rasoicloud-mvp.vercel.app/dashboard/billing`,
  weMissYou: (shop: string, name: string, code: string) => `Namaste ${name}! 🙏 We miss you at ${shop}. Come back soon — use code ${code} for a welcome treat! See you shortly.`,
};
