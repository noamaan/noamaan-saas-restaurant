import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE, verifyAdminToken } from '@/lib/admin-auth';
// Server-side gate: /super-admin and /api/admin/* require a valid admin session cookie.
// A forged browser flag / localStorage session can never pass this.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === '/api/admin/login') return NextResponse.next();
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const email = token ? await verifyAdminToken(token) : null;
  if (email) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  const url = req.nextUrl.clone(); url.pathname = '/admin-login'; url.search = ''; url.searchParams.set('next', pathname);
  return NextResponse.redirect(url);
}
export const config = { matcher: ['/super-admin/:path*', '/api/admin/:path*'] };
