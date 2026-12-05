'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { ChefHat, ShieldCheck } from 'lucide-react';
export default function Login() {
  const { login, ready } = useStore(); const router = useRouter();
  const [email, setEmail] = useState('demo@rasoicloud.in'); const [password, setPassword] = useState('Demo@1234');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const go = async (e?: any) => { e?.preventDefault(); setBusy(true); setErr(''); const r = await login(email, password); setBusy(false); if (r) setErr(r); else router.push(email.toLowerCase() === 'admin@rasoicloud.in' ? '/super-admin' : '/dashboard'); };
  const quick = async (em: string, pw: string) => { setEmail(em); setPassword(pw); setBusy(true); const r = await login(em, pw); setBusy(false); if (r) setErr(r); else router.push(em.includes('admin') ? '/super-admin' : '/dashboard'); };
  if (!ready) return <p className="p-10 text-center font-bold">Loading…</p>;
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <div className="hidden bg-ink p-10 text-white md:flex md:flex-col md:justify-between">
        <Link href="/" className="flex items-center gap-2 font-black text-xl"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand"><ChefHat size={22} /></span>RasoiCloud</Link>
        <div><h1 className="text-4xl font-black leading-tight">Back to business.</h1><p className="mt-3 text-white/60">Your POS, kitchen, inventory and customers — all in one place, on any device.</p></div>
        <p className="text-xs text-white/40">Protected by Supabase Auth + Row-Level Security.</p>
      </div>
      <div className="flex items-center justify-center p-5">
        <form onSubmit={go} className="card w-full max-w-md shadow-soft">
          <h1 className="text-2xl font-black">Login</h1><p className="text-sm text-slate-500">Welcome back to RasoiCloud</p>
          <label className="mt-5 block text-sm font-bold">Email<input className="input mt-1" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" required value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label className="mt-3 block text-sm font-bold">Password<input className="input mt-1" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
          {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy} className="btn-primary mt-5 w-full">{busy ? 'Signing in…' : 'Login to Dashboard'}</button>
          <div className="mt-4 grid gap-2">
            <button type="button" onClick={() => quick('demo@rasoicloud.in', 'Demo@1234')} className="btn-ghost w-full">⚡ Quick demo — Restaurant owner</button>
            <button type="button" onClick={() => quick('admin@rasoicloud.in', 'Admin@1234')} className="btn-ghost w-full !border-ink !text-ink"><ShieldCheck size={16} /> Super Admin login</button>
          </div>
          <p className="mt-4 text-center text-sm text-slate-500">New business? <Link href="/register" className="font-bold text-brand">Start free trial</Link></p>
        </form>
      </div>
    </main>
  );
}
