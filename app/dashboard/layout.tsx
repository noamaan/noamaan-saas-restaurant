'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useStore } from '@/lib/store';
import { inr, fmtDate } from '@/lib/utils';
import { hasFeature } from '@/lib/ui';
import { ChefHat, LayoutDashboard, Receipt, ClipboardList, MonitorSmartphone, Armchair, UtensilsCrossed, Boxes, Users, BarChart3, CreditCard, Settings, LogOut, Lock, ShieldAlert, UserCog, CalendarCheck2, X } from 'lucide-react';
import type { StaffRole } from '@/lib/types';
const NAV = [
  ['Overview', '/dashboard', LayoutDashboard, null],
  ['POS Billing', '/dashboard/pos', Receipt, 'POS Billing'],
  ['Orders & KOT', '/dashboard/orders', ClipboardList, 'POS Billing'],
  ['Kitchen Display', '/dashboard/kitchen', MonitorSmartphone, 'KOT'],
  ['Tables', '/dashboard/tables', Armchair, 'Tables'],
  ['Menu / Products', '/dashboard/products', UtensilsCrossed, 'POS Billing'],
  ['Inventory', '/dashboard/inventory', Boxes, 'Inventory'],
  ['Customers & CRM', '/dashboard/customers', Users, 'WhatsApp CRM'],
  ['Reports', '/dashboard/reports', BarChart3, 'POS Billing'],
  ['Day Closing', '/dashboard/day-close', CalendarCheck2, 'POS Billing'],
  ['Subscription', '/dashboard/billing', CreditCard, null],
  ['Staff & Roles', '/dashboard/staff', UserCog, '__staff__'],
  ['Settings', '/dashboard/settings', Settings, null],
] as const;
const ROLE_ACCESS: Record<string, StaffRole[]> = {
  '/dashboard': ['owner', 'manager', 'cashier', 'kitchen'],
  '/dashboard/pos': ['owner', 'manager', 'cashier'],
  '/dashboard/orders': ['owner', 'manager', 'cashier', 'kitchen'],
  '/dashboard/kitchen': ['owner', 'manager', 'kitchen'],
  '/dashboard/tables': ['owner', 'manager', 'cashier'],
  '/dashboard/products': ['owner', 'manager', 'cashier'],
  '/dashboard/inventory': ['owner', 'manager'],
  '/dashboard/customers': ['owner', 'manager', 'cashier'],
  '/dashboard/reports': ['owner', 'manager'],
  '/dashboard/day-close': ['owner', 'manager', 'cashier'],
  '/dashboard/billing': ['owner', 'manager'],
  '/dashboard/staff': ['owner', 'manager'],
  '/dashboard/settings': ['owner', 'manager'],
};
const ROLE_HOME: Record<string, string> = { kitchen: '/dashboard/kitchen', cashier: '/dashboard/pos' };
export default function DashLayout({ children }: { children: React.ReactNode }) {
  const { ready, session, tenant, plan, logout, pendingSync, lastNewOrder, clearNewOrder } = useStore();
  const router = useRouter(); const path = usePathname();
  useEffect(() => { if (ready && !session) router.replace('/login'); }, [ready, session, router]);
  const staffRole = (session?.staffRole || 'owner') as StaffRole;
  const canAccess = (href: string) => !ROLE_ACCESS[href] || ROLE_ACCESS[href].includes(staffRole);
  const restricted = Object.keys(ROLE_ACCESS).find(h => h !== '/dashboard' && (path === h || path.startsWith(h + '/')));
  if (!ready || !session) return <p className="grid min-h-screen place-items-center font-bold">Loading RasoiCloud…</p>;
  if (!tenant) return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-2xl font-black">No business linked to this account</h1><p className="text-slate-500">Please register a business to continue.</p><Link href="/register" className="btn-primary mt-4">Create business</Link></div></main>;
  return (
    <div className="min-h-screen lg:flex">
      <aside className="no-print sticky top-0 z-30 hidden h-screen w-64 shrink-0 flex-col bg-ink p-4 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2 font-black text-lg"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand"><ChefHat size={20} /></span>RasoiCloud</Link>
        <div className="mt-5 rounded-2xl bg-white/10 p-3">
          <b className="block truncate">{tenant.name}</b>
          <span className="text-xs capitalize text-white/60">{tenant.category} · {tenant.city}</span>
          <div className="mt-2 flex items-center justify-between text-xs"><span className="chip bg-brand text-white">{staffRole === 'owner' ? (plan?.name || 'No plan') : staffRole}</span><span className={tenant.status === 'active' ? 'text-green-300' : 'text-amber-300'}>{tenant.status}</span></div>
          <p className="mt-1 text-[11px] text-white/50">Valid till {fmtDate(tenant.subscription_end)}</p>
        </div>
        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
          {NAV.filter(([, href]: any) => canAccess(href)).map(([label, href, Icon, feat]: any) => { const locked = !hasFeature(plan?.features, feat === '__staff__' ? 'POS Billing' : feat); const active = path === href; return (
            <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${active ? 'bg-brand text-white' : 'text-white/70 hover:bg-white/10'}`}>
              <Icon size={18} />{label}{locked && <Lock size={13} className="ml-auto" />}{href === '/dashboard/pos' && pendingSync > 0 && <span className="ml-auto rounded-full bg-amber-400 px-2 text-[11px] font-black text-ink">{pendingSync} unsynced</span>}
            </Link>); })}
        </nav>
        <button onClick={() => { logout(); router.push('/login'); }} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/60 hover:bg-white/10"><LogOut size={16} /> Logout ({session.email})</button>
      </aside>
      <div className="min-w-0 flex-1 pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-2 border-b bg-white/90 px-4 py-2.5 backdrop-blur lg:hidden" style={{ paddingTop: 'calc(10px + env(safe-area-inset-top))' }}>
          <span className="flex min-w-0 items-center gap-2 font-black"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand text-white"><ChefHat size={16} /></span><span className="truncate">{tenant.name}</span></span>
          <span className="flex shrink-0 items-center gap-1.5">
            <span className="chip bg-brand-light text-brand">{plan?.name} · {tenant.status}</span>
            <button aria-label="Settings" onClick={() => router.push('/dashboard/settings')} className="grid h-10 w-10 place-items-center rounded-full bg-cream text-slate-600"><Settings size={18} /></button>
            <button aria-label="Logout" onClick={() => { logout(); router.push('/login'); }} className="grid h-10 w-10 place-items-center rounded-full bg-cream text-red-500"><LogOut size={18} /></button>
          </span>
        </header>
        {lastNewOrder && <div className="no-print sticky top-[52px] z-30 flex items-center justify-between gap-2 bg-brand px-4 py-2.5 text-sm font-bold text-white lg:top-0"><span>🔔 New order {lastNewOrder.order_no} ({lastNewOrder.order_type.replace('_', ' ')}) — {inr(lastNewOrder.total)} from {lastNewOrder.customer_name || 'customer'}</span><span className="flex gap-2"><Link href="/dashboard/kitchen" onClick={clearNewOrder} className="rounded-full bg-white px-3 py-1 text-xs font-black text-brand">Open Kitchen</Link><button aria-label="Dismiss" onClick={clearNewOrder}><X size={16} /></button></span></div>}
        {tenant.status === 'suspended' && <div className="no-print flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-bold text-white"><ShieldAlert size={16} /> Account suspended — please contact support / pay your subscription.</div>}
        {tenant.subscription_end && new Date(tenant.subscription_end) < new Date(Date.now() + 7 * 864e5) && tenant.status !== 'suspended' && <div className="no-print bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800">Subscription ends {fmtDate(tenant.subscription_end)} — <Link href="/dashboard/billing" className="underline">renew now</Link></div>}
        <main className={path.startsWith('/dashboard/pos') ? 'mx-auto w-full max-w-[1600px] px-2.5 py-3 sm:px-3' : 'mx-auto max-w-7xl p-3 sm:p-4 md:p-5'}>
          {restricted && !canAccess(restricted) ? (
            <div className="card mx-auto max-w-lg text-center shadow-soft"><Lock className="mx-auto text-brand" size={36} /><h2 className="mt-3 text-xl font-black">Not available for your role</h2><p className="mt-1 text-sm text-slate-500">Your staff role ({staffRole}) cannot access this section. Ask the owner/manager if you need it.</p><Link href={ROLE_HOME[staffRole] || '/dashboard'} className="btn-primary mt-4">Go to my home screen</Link></div>
          ) : children}
        </main>
      </div>
      <nav className="no-print fixed bottom-0 left-0 right-0 z-40 border-t bg-white/95 backdrop-blur lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex justify-around">
          {([['POS', '/dashboard/pos', Receipt], ['Orders', '/dashboard/orders', ClipboardList], ['Home', '/dashboard', LayoutDashboard], ['Menu', '/dashboard/products', UtensilsCrossed], ['More', '/dashboard/settings', Settings]] as any[]).filter(([, h]: any) => canAccess(h)).map(([l, h, Icon]: any) => (
            <Link key={h} href={h} className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${path === h ? 'text-brand' : 'text-slate-500'}`}>
              {path === h && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" />}
              <Icon size={22} />{l}
              {h === '/dashboard/pos' && pendingSync > 0 && <span className="absolute right-[18%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-amber-400 px-0.5 text-[9px] font-black text-ink">{pendingSync}</span>}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
