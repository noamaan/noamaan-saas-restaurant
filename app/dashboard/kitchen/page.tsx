'use client';
import { deepClone, playBeep } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { hasFeature, Locked } from '@/lib/ui';
export default function Kitchen() {
  const { db, tenant, plan, update } = useStore();
  if (!tenant) return null;
  if (!hasFeature(plan?.features, 'KOT')) return <Locked feature="Kitchen Display (KOT)" />;
  const cols: [string, string][] = [['new', '🆕 New'], ['preparing', '👨‍🍳 Preparing'], ['ready', '✅ Ready'], ['served', '🍽️ Served']];
  const setKot = (id: string, s: any) => update(prev => { const d = deepClone(prev); const o = d.orders.find(x => x.id === id); if (o) { o.kot_status = s; o.synced = false; } return d; }, 'kot_' + s);
  const [soundOn, setSoundOn] = useState(() => { try { return localStorage.getItem('kitchen-sound') !== 'off'; } catch { return true; } });
  const prevNew = useRef<number | null>(null);
  const newCount = db.orders.filter(o => o.tenant_id === tenant.id && o.kot_status === 'new' && o.status !== 'cancelled').length;
  useEffect(() => { try { localStorage.setItem('kitchen-sound', soundOn ? 'on' : 'off'); } catch {} }, [soundOn]);
  useEffect(() => {
    if (prevNew.current !== null && newCount > prevNew.current) {
      if (soundOn) playBeep(3);
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification('🍽️ New KOT received', { body: `${tenant.name}: ${newCount} new ticket(s) in kitchen` }); } catch {}
    }
    prevNew.current = newCount;
  }, [newCount, soundOn, tenant.name]);
  return (
    <div><div className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="text-2xl font-black">Kitchen Display — KOT</h1><p className="text-slate-500">Tap a ticket to move it forward. Made for a tablet near the stove. New online-menu orders appear here automatically (with sound).</p></div>
      <div className="flex gap-2"><button onClick={() => setSoundOn(v => !v)} className={`chip ${soundOn ? 'bg-green-100 text-leaf' : 'bg-cream'}`}>{soundOn ? '🔔 Sound ON' : '🔕 Sound OFF'}</button>
      <button onClick={async () => { try { const r = await Notification.requestPermission(); if (r === 'granted') new Notification('RasoiCloud Kitchen', { body: 'Alerts enabled — you will be notified for new KOTs.' }); } catch {} }} className="chip bg-brand-light text-brand">Enable Notifications</button></div></div>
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
