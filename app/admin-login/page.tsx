'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Lock } from 'lucide-react';
function Inner() {
  const router = useRouter(); const sp = useSearchParams();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const submit = async (e: any) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(j.error || 'Invalid credentials'); setBusy(false); return; }
      router.push(sp.get('next') || '/super-admin'); router.refresh();
    } catch { setErr('Could not reach server. Try again.'); setBusy(false); }
  };
  return (
    <main className="grid min-h-screen place-items-center bg-ink p-4">
      <form onSubmit={submit} className="card w-full max-w-sm shadow-soft">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink text-brand"><ShieldCheck size={26} /></span>
        <h1 className="mt-3 text-center text-xl font-black">Super Admin</h1>
        <p className="text-center text-sm text-slate-500">Restricted access — credentials are verified on the server.</p>
        <label className="mt-4 block text-sm font-bold">Admin email<input className="input mt-1" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="mt-3 block text-sm font-bold">Password<input className="input mt-1" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
        <button disabled={busy} className="btn-primary mt-4 w-full !bg-ink"><Lock size={16} /> {busy ? 'Verifying…' : 'Login to Super Admin'}</button>
        <p className="mt-3 text-center text-xs text-slate-400"><Link href="/" className="underline">← Back to RasoiCloud</Link></p>
      </form>
    </main>
  );
}
export default function AdminLogin() { return <Suspense><Inner /></Suspense>; }
