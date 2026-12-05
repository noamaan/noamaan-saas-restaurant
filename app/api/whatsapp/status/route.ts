import { NextResponse } from 'next/server';
export async function GET() {
  const provider = process.env.WHATSAPP_PROVIDER || 'mock';
  if (provider === 'baileys') {
    const url = process.env.WHATSAPP_WORKER_URL;
    if (!url) return NextResponse.json({ provider, configured: false, connected: false, detail: 'WHATSAPP_WORKER_URL not set' });
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(url.replace(/\/$/, '') + '/status', { signal: ctrl.signal }); clearTimeout(t);
      const j: any = await r.json().catch(() => ({}));
      return NextResponse.json({ provider, configured: true, connected: !!j.connected, number: j.number || null, detail: j.connected ? 'Baileys worker connected' : 'Worker reachable but WhatsApp not paired — scan QR at worker /qr' });
    } catch { return NextResponse.json({ provider, configured: true, connected: false, detail: 'Worker unreachable — is it running? Check WHATSAPP_WORKER_URL' }); }
  }
  if (provider === 'cloudapi') return NextResponse.json({ provider, configured: Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID), connected: Boolean(process.env.WHATSAPP_CLOUD_TOKEN), detail: 'Meta Cloud API' });
  return NextResponse.json({ provider, configured: false, connected: false, detail: 'Demo mode — messages open via wa.me links. Connect the Baileys worker (whatsapp-worker/) to auto-send.' });
}
