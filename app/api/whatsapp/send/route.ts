import { NextRequest, NextResponse } from 'next/server';
import { sendWhatsApp } from '@/lib/whatsapp';
export async function POST(req: NextRequest) {
  const { to, text } = await req.json().catch(() => ({}));
  if (!to || !text) return NextResponse.json({ ok: false, error: 'to and text required' }, { status: 400 });
  const provider = process.env.WHATSAPP_PROVIDER || 'mock';
  const result = await sendWhatsApp({ to, text }, provider);
  return NextResponse.json(result);
}
