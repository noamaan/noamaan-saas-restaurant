import Link from 'next/link';
import { Lock } from 'lucide-react';
export const hasFeature = (features: Record<string, boolean> | undefined, key: string | null) => !key || !features || features[key] !== false;
export function Locked({ feature }: { feature: string }) {
  return <div className="card mx-auto max-w-lg text-center shadow-soft"><Lock className="mx-auto text-brand" size={36} /><h2 className="mt-3 text-xl font-black">{feature} is not in your plan</h2><p className="mt-1 text-sm text-slate-500">Upgrade your subscription to unlock this module instantly.</p><Link href="/dashboard/billing" className="btn-primary mt-4">View Plans & Pay via UPI</Link></div>;
}
