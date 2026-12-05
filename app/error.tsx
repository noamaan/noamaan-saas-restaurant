'use client';
import Link from 'next/link';
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div className="card max-w-sm shadow-soft">
        <div className="text-4xl">🍽️</div>
        <h1 className="mt-2 text-xl font-black">Something went wrong</h1>
        <p className="mt-1 text-sm text-slate-500">Don&apos;t worry — your bills are saved on this device. Tap retry below.</p>
        <div className="mt-4 flex justify-center gap-2">
          <button onClick={() => reset()} className="btn-primary">Retry</button>
          <Link href="/" className="btn-ghost">Go Home</Link>
        </div>
      </div>
    </main>
  );
}
