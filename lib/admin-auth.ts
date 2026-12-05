// Server-side Super Admin authentication (Edge-compatible).
// Credentials live ONLY in server env vars (SUPER_ADMIN_EMAILS / SUPER_ADMIN_PASSWORD /
// ADMIN_SESSION_SECRET) — never in client code, never NEXT_PUBLIC.
// Session = httpOnly cookie containing email.exp.hmac — cannot be forged in the browser.
export const ADMIN_COOKIE = 'rc_admin';
const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export const adminConfigured = () => Boolean(process.env.SUPER_ADMIN_EMAILS && process.env.SUPER_ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
export const adminEmails = () => (process.env.SUPER_ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
export async function checkAdminCredentials(email: string, password: string): Promise<boolean> {
  if (!adminConfigured()) return false;
  const e = email.trim().toLowerCase();
  if (!adminEmails().includes(e)) return false;
  // compare via digests so length/timing leaks are avoided
  const ha = await crypto.subtle.digest('SHA-256', enc.encode(password));
  const hb = await crypto.subtle.digest('SHA-256', enc.encode(process.env.SUPER_ADMIN_PASSWORD!));
  return safeEqual(toHex(ha), toHex(hb));
}
export async function signAdminToken(email: string) {
  // Token subject is the allowlist INDEX (not the raw email) so the cookie value
  // stays cookie-safe ('@' would be URL-encoded by cookie serialization).
  const idx = adminEmails().indexOf(email.trim().toLowerCase());
  const payload = `${idx}.${Date.now() + 7 * 864e5}`;
  return `${payload}.${await hmac(process.env.ADMIN_SESSION_SECRET!, payload)}`;
}
export async function verifyAdminToken(token: string): Promise<string | null> {
  try {
    if (!process.env.ADMIN_SESSION_SECRET) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [idxStr, exp, sig] = parts;
    if (!idxStr || !exp || !sig || Date.now() > Number(exp)) return null;
    const email = adminEmails()[Number(idxStr)];
    if (!email) return null;
    const expected = await hmac(process.env.ADMIN_SESSION_SECRET, `${idxStr}.${exp}`);
    return safeEqual(expected, sig) ? email : null;
  } catch { return null; }
}
