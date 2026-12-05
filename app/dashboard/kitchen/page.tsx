'use client';
import { deepClone } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { hasFeature, Locked } from '@/lib/ui';
export default function Kitchen() {
  const { db, tenant, plan, update } = useStore();
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'KOT')) return <Locked feature="Kitchen Display (KOT)" />;
  const cols: [string, string][] = [['new', '🆕 New'], ['preparing', '👨‍🍳 Preparing'], ['ready', '✅ Ready'], ['served', '🍽️ Served']];
  const setKot = (id: string, s: any) => update(prev => { const d = deepClone(prev); const o = d.orders.find(x => x.id === id); if (o) o.kot_status = s; return d; }, 'kot_' + s);
  return (
    <div><h1 className="text-2xl font-black">Kitchen Display — KOT</h1><p className="text-slate-500">Tap a ticket to move it forward. Made for a tablet near the stove.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{cols.map(([s, label]) => (
        <div key={s}><h3 className="mb-2 font-black">{label}</h3><div className="space-y-2">
          {db.orders.filter(o => o.tenant_id === tenant.id && o.kot_status === s && o.status !== 'cancelled').slice().reverse().map(o => (
            <div key={o.id} className="card !p-4"><div className="flex justify-between"><b>{o.order_no}</b><span className="chip bg-brand-light text-brand capitalize">{o.order_type.replace('_', ' ')} {o.table_label}</span></div>
              <ul className="mt-2 text-sm font-semibold">{o.items.map((i, k) => <li key={k}>{i.qty} × {i.name}</li>)}</ul>
              <p className="mt-1 text-[11px] text-slate-400">{new Date(o.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · {o.customer_name || 'Walk-in'}</p>
              {s !== 'served' && <button onClick={() => setKot(o.id, s === 'new' ? 'preparing' : s === 'preparing' ? 'ready' : 'served')} className="btn-primary mt-3 w-full !py-2 text-xs">{s === 'new' ? 'Start Preparing →' : s === 'preparing' ? 'Mark Ready ✓' : 'Mark Served 🍽️'}</button>}
            </div>))}
          {db.orders.filter(o => o.tenant_id === tenant.id && o.kot_status === s).length === 0 && <p className="rounded-2xl border border-dashed p-4 text-center text-xs text-slate-400">No tickets</p>}
        </div></div>))}
      </div>
    </div>
  );
}
