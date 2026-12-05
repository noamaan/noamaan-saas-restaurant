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
