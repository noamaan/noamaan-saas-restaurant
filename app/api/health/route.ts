import { NextResponse } from 'next/server';
export async function GET() { return NextResponse.json({ ok: true, service: 'rasoicloud', time: new Date().toISOString(), supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) }); }
