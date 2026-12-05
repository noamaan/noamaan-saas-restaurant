import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/admin-auth';
export async function GET(req: NextRequest) {
  const email = await verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value || '');
  if (!email) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, email });
}
