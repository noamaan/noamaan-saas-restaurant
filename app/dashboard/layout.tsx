'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { inr, fmtDate } from '@/lib/utils';
import { hasFeature } from '@/lib/ui';
import { ChefHat, LayoutDashboard, Receipt, ClipboardList, MonitorSmartphone, Armchair, UtensilsCrossed, Boxes, Users, BarChart3, CreditCard, Settings, LogOut, Lock, ShieldAlert } from 'lucide-react';
const NAV = [
  ['Overview', '/dashboard', LayoutDashboard, null],
  ['POS Billing', '/dashboard/pos', Receipt, 'POS Billing'],
  ['Orders & KOT', '/dashboard/orders', ClipboardList, 'POS Billing'],
  ['Kitchen Display', '/dashboard/kitchen', MonitorSmartphone, 'KOT'],
  ['Tables', '/dashboard/tables', Armchair, 'Tables'],
  ['Menu / Products', '/dashboard/products', UtensilsCrossed, 'POS Billing'],
  ['Inventory', '/dashboard/inventory', Boxes, 'Inventory'],
  ['Customers & CRM', '/dashboard/customers', Users, 'WhatsApp CRM'],
  ['Reports', '/dashboard/reports', 'POS Billing'],
  ['Subscription', '/dashboard/billing', CreditCard, null],
  ['Settings', '/dashboard/settings', Settings, null],
] as const;
export default function DashLayout({ children }: { children: React.ReactNode }) {
  const { ready, session, tenant, plan, logout, pendingSync } = useStore();
  const router = useRouter(); const path = usePathname();
  useEffect(() => { if (ready && !session) router.replace('/login'); if (ready && session?.role === 'super_admin') router.replace('/super-admin'); }, [ready, session, router]);
  if (!ready || !session) return <p className="grid min-h-screen place-items-center font-bold">Loading RasoiCloud…</p>;
  if (!tenant) return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-black">No business linked to this account</h1><p className="text-slate-500">Please register a business to continue.</p><Link href="/register" className="btn-primary mt-4">Create business</Link></div></main>;
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print sticky top-0 z-30 hidden h-screen w-64 shrink-0 flex-col bg-ink p-4 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2 font-black text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand"><ChefHat size={20} /></span>RasoiCloud</Link>
        <div className="mt-5 rounded-2xl bg-white/10 p-3">
          <b className="block truncate">{tenant.name}</b>
          <span className="text-xs capitalize text-white/60">{tenant.category} · {tenant.city}</span>
          <div className="mt-2 flex items-center justify-between text-xs"><span className="chip bg-brand text-white">{plan?.name || 'No plan'}</span><span className={tenant.status === 'active' ? 'text-green-300' : 'text-amber-300'}>{tenant.status}</span></div>
          <p className="mt-1 text-[11px] text-white/50">Valid till {fmtDate(tenant.subscription_end)}</p>
        </div>
        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
          {NAV.map(([label, href, Icon, feat]: any) => { const locked = !hasFeature(plan?.features, feat); const active = path === href; return (
            <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${active ? 'bg-brand text-white' : 'text-white/70 hover:bg-white/10'}`}>
              <Icon size={18} />{label}{locked && <Lock size={13} className="ml-auto" />}{href === '/dashboard/pos' && pendingSync > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 text-[11px] font-black text-ink">{pendingSync} unsynced</span>}
            </Link>); })}
        </nav>
        <button onClick={() => { logout(); router.push('/login'); }} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/60 hover:bg-white/10"><LogOut size={16} /> Logout ({session.email})</button>
      </aside>
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <span className="flex items-center gap-2 font-black"><span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white"><ChefHat size={16} /></span>{tenant.name}</span>
          <span className="chip bg-brand-light text-brand">{plan?.name} · {tenant.status}</span>
        </header>
        {tenant.status === 'suspended' && <div className="no-print flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-bold text-white"><ShieldAlert size={16} /> Account suspended — please contact support / pay your subscription.</div>}
        {tenant.subscription_end && new Date(tenant.subscription_end) < new Date(Date.now() + 7 * 864e5) && tenant.status !== 'suspended' && <div className="no-print bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800">Subscription ends {fmtDate(tenant.subscription_end)} — <Link href="/dashboard/billing" className="underline">renew now</Link></div>}
        <main className="mx-auto max-w-7xl p-4 md:p-6">{children}</main>
      </div>
      <nav className="no-print fixed bottom-0 left-0 right-0 z-40 flex justify-around border-t bg-white/95 py-2 backdrop-blur lg:hidden">
        {[['POS', '/dashboard/pos', Receipt], ['Orders', '/dashboard/orders', ClipboardList], ['Home', '/dashboard', LayoutDashboard], ['Menu', '/dashboard/products', UtensilsCrossed], ['More', '/dashboard/settings', Settings]].map(([l, h, Icon]: any) => (
          <Link key={h} href={h} className={`flex flex-col items-center gap-0.5 text-[11px] font-bold ${path === h ? 'text-brand' : 'text-slate-500'}`}><Icon size={21} />{l}</Link>
        ))}
      </nav>
    </div>
  );
}
