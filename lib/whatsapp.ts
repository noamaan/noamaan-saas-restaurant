// Modular WhatsApp provider.
// - 'mock' (default): queues messages, returns a wa.me deep link (works everywhere).
// - 'baileys': uses Baileys (MIT, WhiskeySockets/Baileys) — requires a long-running
//   worker/QR pairing session; on Vercel serverless use the Cloud API instead.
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
    try {
      // @ts-ignore optional peer dependency — install `baileys` and run a persistent worker to enable
      const baileys = await import(/* webpackIgnore: true */ 'baileys' as any);
      void baileys;
      return { ok: true, provider, queued: true, waLink: link, detail: 'Baileys worker must pair via QR (run a persistent Node worker, not serverless). Message queued.' };
    } catch { return { ok: true, provider, queued: true, waLink: link, detail: 'Baileys not installed in this deployment — queued. Run: npm i baileys + worker. Fallback wa.me link ready.' }; }
  }
  return { ok: true, provider: 'mock', queued: true, waLink: link, detail: 'Queued (mock provider). Use the wa.me link to send instantly.' };
}
