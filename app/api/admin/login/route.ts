import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, adminConfigured, checkAdminCredentials, signAdminToken } from '@/lib/admin-auth';
export async function POST(req: NextRequest) {
  if (!adminConfigured()) return NextResponse.json({ ok: false, error: 'Super Admin not configured on server (set SUPER_ADMIN_EMAILS, SUPER_ADMIN_PASSWORD, ADMIN_SESSION_SECRET)' }, { status: 503 });
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password || !(await checkAdminCredentials(String(email), String(password))))
    return NextResponse.json({ ok: false, error: 'Invalid Super Admin credentials' }, { status: 401 });
  const token = await signAdminToken(String(email));
  const res = NextResponse.json({ ok: true, email: String(email).trim().toLowerCase() });
  res.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400 });
  return res;
}
