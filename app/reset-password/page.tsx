'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChefHat, KeyRound } from 'lucide-react';
import { getSupabase, getSupabaseUserEmail, updateSupabasePassword } from '@/lib/supabase';
import { useStore } from '@/lib/store';
export default function ResetPassword() {
  const router = useRouter(); const { applyLocalPasswordReset, ready } = useStore();
  const [email, setEmail] = useState<string | null>(null); const [checking, setChecking] = useState(true);
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState(false);
  useEffect(() => {
    const sb = getSupabase();
    let unsub: any;
    (async () => {
      const em = await getSupabaseUserEmail(); if (em) { setEmail(em); setChecking(false); return; }
      if (sb) { const { data } = sb.auth.onAuthStateChange(async (ev) => { if (ev === 'PASSWORD_RECOVERY' || ev === 'SIGNED_IN') { const e2 = await getSupabaseUserEmail(); if (e2) { setEmail(e2); setChecking(false); } } }); unsub = data.subscription; }
      setTimeout(() => setChecking(false), 4000);
    })();
    return () => { try { unsub?.unsubscribe(); } catch {} };
  }, []);
  const save = async (e: any) => {
    e.preventDefault(); setErr('');
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw !== pw2) { setErr('Passwords do not match.'); return; }
    if (!email) { setErr('Reset link is invalid or expired. Request a new one.'); return; }
    setBusy(true);
    const remote = await updateSupabasePassword(pw);
    await applyLocalPasswordReset(email, pw);
    setBusy(false);
    if (!remote) { setErr('Could not update the password on the server. Please request a fresh reset link.'); return; }
    setOk(true); setTimeout(() => router.push('/login'), 1500);
  };
  if (!ready) return <p className="p-10 text-center font-bold">Loading…</p>;
  return (
    <main className="grid min-h-screen place-items-center bg-cream p-5">
      <form onSubmit={save} className="card w-full max-w-md shadow-soft">
        <Link href="/" className="flex items-center gap-2 font-black"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><ChefHat size={20} /></span>RasoiCloud</Link>
        <h1 className="mt-4 flex items-center gap-2 text-2xl font-black"><KeyRound className="text-brand" /> Set a new password</h1>
        {checking ? <p className="mt-4 text-sm text-slate-500">Verifying your reset link…</p> : email ? <p className="mt-1 text-sm text-slate-500">For account <b>{email}</b></p> : <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">This reset link is invalid or has expired. <Link href="/forgot-password" className="underline">Request a new one</Link>.</p>}
        {ok ? <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">✅ Password updated. Taking you to login…</p> : (<>
          <label className="mt-4 block text-sm font-bold">New password<input className="input mt-1" type="password" autoComplete="new-password" required value={pw} onChange={e => setPw(e.target.value)} /></label>
          <label className="mt-3 block text-sm font-bold">Confirm password<input className="input mt-1" type="password" autoComplete="new-password" required value={pw2} onChange={e => setPw2(e.target.value)} /></label>
          {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy || !email} className="btn-primary mt-4 w-full">{busy ? 'Saving…' : 'Update password'}</button>
        </>)}
      </form>
    </main>
  );
}
