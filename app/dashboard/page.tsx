'use client';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { inr, fmtDate } from '@/lib/utils';
import { Receipt, ShoppingBag, Users, Boxes, ArrowRight, AlertTriangle } from 'lucide-react';
export default function Overview() {
  const { db, tenant, plan, pendingSync, syncPendingOrders } = useStore();
  if (!tenant) return null;
  const my = db.orders.filter(o => o.tenant_id === tenant.id && o.status !== 'cancelled');
  const today = my.filter(o => o.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10));
  const sales = today.reduce((a, o) => a + o.total, 0);
  const low = db.inventory.filter(i => i.tenant_id === tenant.id && i.qty <= i.reorder_level);
  const openKot = my.filter(o => o.kot_status === 'new' || o.kot_status === 'preparing');
  const cards = [[Receipt, "Today's Sales", inr(sales), today.length + ' bills'], [ShoppingBag, 'Total Orders', my.length, openKot.length + ' in kitchen'], [Users, 'Customers', db.customers.filter(c => c.tenant_id === tenant.id).length, 'CRM database'], [Boxes, 'Low Stock Alerts', low.length, low.length ? low.map(i => i.name).join(', ') : 'All stocked']];
  return (
    <div>
      <h1 className="text-2xl font-black md:text-3xl">Namaste, {tenant.name} 👋</h1>
      <p className="text-slate-500">{plan?.name} plan · {tenant.status} · valid till {fmtDate(tenant.subscription_end)} · <Link className="font-bold text-brand" href={`/menu/${tenant.slug}`} target="_blank">View public menu ↗</Link></p>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(([Icon, t, v, s]: any) => (
        <div key={t} className="card"><Icon className="text-brand" size={22} /><div className="mt-2 text-2xl font-black">{v}</div><div className="text-sm font-bold">{t}</div><div className="truncate text-xs text-slate-400">{s}</div></div>))}
      </div>
      {pendingSync > 0 && <div className="card mt-4 flex flex-wrap items-center gap-3 border-amber-200 bg-amber-50"><AlertTriangle className="text-amber-600" /><span className="text-sm font-bold">{pendingSync} offline bill(s) waiting to sync — they are saved safely on this device.</span><button onClick={() => syncPendingOrders()} className="btn-primary !py-1.5 text-xs">Sync now</button></div>}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="card"><h3 className="font-black">Quick actions</h3><div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/dashboard/pos" className="btn-primary">🧾 New Bill</Link><Link href="/dashboard/kitchen" className="btn-ghost">👨‍🍳 Kitchen ({openKot.length})</Link>
          <Link href="/dashboard/products" className="btn-ghost">🍛 Edit Menu</Link><Link href="/dashboard/billing" className="btn-ghost">💳 Subscription</Link></div>
          <p className="mt-3 text-xs text-slate-400">Install this app: browser menu → “Install app” (Android/desktop) or Share → Add to Home Screen (iPhone).</p></div>
        <div className="card"><h3 className="font-black">Recent bills</h3>{my.slice(-5).reverse().map(o => <div key={o.id} className="flex justify-between border-b py-2 text-sm last:border-0"><span>{o.order_no} · {o.order_type} {o.table_label}</span><b>{inr(o.total)}</b></div>)}{!my.length && <p className="py-4 text-sm text-slate-400">No bills yet — tap “New Bill” to start billing.</p>}</div>
      </div>
    </div>
  );
}
