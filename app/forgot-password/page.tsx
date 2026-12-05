'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChefHat, MailCheck } from 'lucide-react';
import { sendPasswordReset } from '@/lib/supabase';
export default function ForgotPassword() {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false); const [err, setErr] = useState('');
  const go = async (e: any) => {
    e.preventDefault(); setBusy(true); setErr('');
    const ok = await sendPasswordReset(email);
    setBusy(false);
    if (ok) setDone(true); else setErr('Could not send the reset email right now. Please check the email address or contact support on WhatsApp.');
  };
  return (
    <main className="grid min-h-screen place-items-center bg-cream p-5">
      <form onSubmit={go} className="card w-full max-w-md shadow-soft">
        <Link href="/" className="flex items-center gap-2 font-black"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white"><ChefHat size={20} /></span>RasoiCloud</Link>
        <h1 className="mt-4 text-2xl font-black">Forgot password?</h1>
        <p className="text-sm text-slate-500">Enter your login email. We will send a secure link to set a new password.</p>
        {done ? (
          <div className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-800"><MailCheck className="mb-1" /> Reset link sent to <b>{email}</b>. Open it on this device and choose a new password. Check spam if you do not see it within 2 minutes.</div>
        ) : (<>
          <label className="mt-5 block text-sm font-bold">Email<input className="input mt-1" type="email" required autoComplete="email" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} /></label>
          {err && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-600">{err}</p>}
          <button disabled={busy} className="btn-primary mt-4 w-full">{busy ? 'Sending…' : 'Send reset link'}</button>
        </>)}
        <p className="mt-4 text-center text-sm text-slate-500"><Link href="/login" className="font-bold text-brand">Back to login</Link></p>
      </form>
    </main>
  );
}
