'use client';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { DB, Session, Tenant, Order, Plan, PaymentSubmission } from './types';
import { seedDB, sampleMenuFor } from './seed';
import { uid, slugify, hashPassword, verifyPassword, deepClone, playBeep } from './utils';
import { fetchPlans, fetchPlatformUpi, fetchOrders, subscribeOrders, syncOrder, syncTenant, syncPayment, upsertPlanToSupabase, deletePlanFromSupabase, supabaseSignUp, supabaseSignIn, supabaseConfigured } from './supabase';

const DB_KEY = 'rasoicloud-db-v3';
const SES_KEY = 'rasoicloud-session-v3';
interface Ctx {
  db: DB; ready: boolean; session: Session | null; tenant?: Tenant; plan?: Plan;
  login: (email: string, password: string) => Promise<string | null>;
  register: (d: { name: string; email: string; password: string; business: string; category: 'stall' | 'cafe' | 'restaurant'; city: string; phone: string; gstin: string; upiId: string; planId: string }) => Promise<string | null>;
  logout: () => void; update: (fn: (db: DB) => DB, activity?: string) => void;
  syncPendingOrders: () => Promise<number>; pendingSync: number; lastSyncMsg: string;
  lastNewOrder: Order | null; clearNewOrder: () => void;
  applyLocalPasswordReset: (email: string, newPassword: string) => Promise<boolean>;
  syncFromServer: () => Promise<number>;
  approvePayment: (p: PaymentSubmission) => void; rejectPayment: (p: PaymentSubmission, note: string) => void;
  savePlan: (p: Plan) => void; deletePlan: (id: string) => void;
}
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => { const c = useContext(StoreCtx); if (!c) throw new Error('store missing'); return c; };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(() => seedDB());
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [lastSyncMsg, setLastSyncMsg] = useState('');
  const [lastNewOrder, setLastNewOrder] = useState<Order | null>(null);
  const knownOrderIds = useRef<Set<string> | null>(null);
  const dbRef = useRef(db); dbRef.current = db;

  useEffect(() => {
    try { const raw = localStorage.getItem(DB_KEY); if (raw) { const parsed = JSON.parse(raw); if (parsed && parsed.plans) { const base = seedDB(); const merged: DB = { ...base, ...parsed }; (Object.keys(base) as (keyof DB)[]).forEach(k => { if (!Array.isArray((merged as any)[k]) && Array.isArray((base as any)[k])) (merged as any)[k] = (base as any)[k]; }); setDb(merged); } } } catch {}
    try { const s = localStorage.getItem(SES_KEY); if (s) setSession(JSON.parse(s)); } catch {}
    setReady(true);
    // Live plans/settings from Supabase (dynamic pricing — no redeploy needed)
    (async () => {
      const plans = await fetchPlans();
      if (plans && plans.length) setDb(prev => ({ ...prev, plans }));
      const upi = await fetchPlatformUpi();
      if (upi) setDb(prev => ({ ...prev, settings: { ...prev.settings, platformUpiId: upi } }));
    })();
  }, []);

  useEffect(() => { if (ready) { try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch {} } }, [db, ready]);
  useEffect(() => { if (session) localStorage.setItem(SES_KEY, JSON.stringify(session)); else localStorage.removeItem(SES_KEY); }, [session]);

  const tenant = session?.tenantId ? db.tenants.find(t => t.id === session.tenantId) : undefined;
  const plan = tenant ? db.plans.find(p => p.id === tenant.plan_id) : undefined;
  const pendingSync = useMemo(() => db.orders.filter(o => !o.synced).length, [db.orders]);

  const log = (d: DB, actor: string, action: string, detail = '', tenant_id?: string) => { d.activity = [{ id: uid(), actor, action, detail, tenant_id: tenant_id || session?.tenantId, created_at: new Date().toISOString() }, ...(d.activity || [])].slice(0, 300); };

  const update = (fn: (db: DB) => DB, activity?: string) => setDb(prev => { const next = fn(deepClone(prev)); if (activity) log(next, session?.email || 'system', activity); return next; });

  async function syncPendingOrders(): Promise<number> {
    const pending = dbRef.current.orders.filter(o => !o.synced);
    if (!pending.length) return 0;
    let ok = 0;
    for (const o of pending) {
      let done = false;
      if (supabaseConfigured() && typeof navigator !== 'undefined' && navigator.onLine) done = await syncOrder(o);
      if (!done && !supabaseConfigured()) done = true; // local-first demo server confirmation
      if (done) { ok++; setDb(prev => ({ ...prev, orders: prev.orders.map(x => x.client_id === o.client_id ? { ...x, synced: true, sync_target: supabaseConfigured() ? 'supabase' : 'local' } : x) })); }
    }
    if (ok) setLastSyncMsg(`Synced ${ok} order(s) at ${new Date().toLocaleTimeString('en-IN')}`);
    return ok;
  }
  useEffect(() => {
    const onOnline = () => { syncPendingOrders(); };
    window.addEventListener('online', onOnline);
    const t = setInterval(() => { if (navigator.onLine && dbRef.current.orders.some(o => !o.synced)) syncPendingOrders(); }, 15000);
    return () => { window.removeEventListener('online', onOnline); clearInterval(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase 3: pull orders from Supabase (other devices / online menu) + realtime
  const mergeRemoteOrders = (remote: Order[]) => {
    if (!remote.length) return 0;
    let added = 0; let firstNew: Order | null = null;
    setDb(prev => {
      const byClient = new Map(prev.orders.map(o => [o.client_id, o]));
      const nextOrders = [...prev.orders]; let changed = false;
      remote.forEach(ro => {
        const ex = byClient.get(ro.client_id);
        if (!ex) { nextOrders.push(ro); byClient.set(ro.client_id, ro); changed = true; added++; if (!firstNew) firstNew = ro; }
        else if (ex.synced && (ex.kot_status !== ro.kot_status || ex.status !== ro.status || ex.total !== ro.total)) { const idx = nextOrders.findIndex(x => x.client_id === ro.client_id); if (idx >= 0) nextOrders[idx] = { ...ex, kot_status: ro.kot_status, status: ro.status, total: ro.total, void_reason: ro.void_reason, voided_by: ro.voided_by, voided_at: ro.voided_at }; changed = true; }
      });
      return changed ? { ...prev, orders: nextOrders } : prev;
    });
    if (added && knownOrderIds.current) { playBeep(2); if (firstNew) setLastNewOrder(firstNew); setLastSyncMsg(`New order ${(firstNew as Order | null)?.order_no || ''} received from another device / online menu`); }
    return added;
  };
  const syncFromServer = async (): Promise<number> => {
    const tid = session?.tenantId || dbRef.current.tenants[0]?.id; if (!tid) return 0;
    const remote = await fetchOrders(tid); if (!remote) return 0;
    if (!knownOrderIds.current) knownOrderIds.current = new Set(dbRef.current.orders.map(o => o.client_id));
    const n = mergeRemoteOrders(remote);
    remote.forEach(o => knownOrderIds.current?.add(o.client_id));
    return n;
  };
  useEffect(() => {
    if (!session?.tenantId || !supabaseConfigured()) return;
    if (!knownOrderIds.current) knownOrderIds.current = new Set(dbRef.current.orders.map(o => o.client_id));
    let alive = true;
    syncFromServer();
    const unsub = subscribeOrders(session.tenantId, (ro) => { const isNew = !knownOrderIds.current?.has(ro.client_id); mergeRemoteOrders([ro]); if (isNew) knownOrderIds.current?.add(ro.client_id); });
    const t = setInterval(() => { if (alive && navigator.onLine) syncFromServer(); }, 15000);
    const onFocus = () => { if (navigator.onLine) syncFromServer(); };
    window.addEventListener('focus', onFocus);
    return () => { alive = false; clearInterval(t); window.removeEventListener('focus', onFocus); unsub?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.tenantId]);

  const applyLocalPasswordReset = async (email: string, newPassword: string): Promise<boolean> => {
    const e = email.trim().toLowerCase(); const hashed = await hashPassword(newPassword); let ok = false;
    setDb(prev => { const next = deepClone(prev); next.users.forEach(u => { if (u.email.toLowerCase() === e) { u.password = hashed; ok = true; } }); return next; });
    return ok;
  };
  const clearNewOrder = () => setLastNewOrder(null);

  const login = async (email: string, password: string): Promise<string | null> => {
    const e = email.trim().toLowerCase();
    // Super Admin is NEVER authenticated here — it is server-verified at /admin-login.
    const user = dbRef.current.users.find(u => u.email.toLowerCase() === e && u.role === 'tenant');
    if (user && (await verifyPassword(user.password, password))) {
      setSession({ userId: user.id, email: user.email, role: 'tenant', tenantId: user.tenantId, name: user.name, staffRole: user.staffRole || 'owner' });
      supabaseSignIn(e, password); // best-effort: establishes Supabase JWT for RLS when account exists there
      return null;
    }
    // Supabase Auth fallback (real registered users) — tenant role only, never super_admin
    if (await supabaseSignIn(e, password)) {
      setSession({ userId: 'sb-' + e, email: e, role: 'tenant', staffRole: 'owner', name: e.split('@')[0] });
      return null;
    }
    return 'Invalid email or password. Try the demo quick-login below.';
  };

  const register: Ctx['register'] = async (d) => {
    if (dbRef.current.users.some(u => u.email.toLowerCase() === d.email.trim().toLowerCase())) return 'An account with this email already exists. Please login.';
    const tenantId = uid();
    const slug = slugify(d.business) + '-' + tenantId.slice(0, 4);
    const end = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    const t: Tenant = { id: tenantId, name: d.business, slug, category: d.category, city: d.city, phone: d.phone, gstin: d.gstin, upi_id: d.upiId, plan_id: d.planId, status: 'trial', subscription_start: new Date().toISOString().slice(0, 10), subscription_end: end, same_state_gst: true };
    const user = { id: uid(), email: d.email.trim().toLowerCase(), password: await hashPassword(d.password), name: d.name, role: 'tenant' as const, tenantId, staffRole: 'owner' as const, phone: d.phone };
    setDb(prev => { const next = deepClone(prev); next.tenants.push(t); next.users.push(user); next.products.push(...sampleMenuFor(d.category, tenantId)); next.tables.push({ id: uid(), tenant_id: tenantId, label: 'T1', seats: 4, status: 'free' }); log(next, user.email, 'register', `${t.name} (${t.category}) started 7-day trial`); return next; });
    setSession({ userId: user.id, email: user.email, role: 'tenant', tenantId, name: user.name, staffRole: 'owner' });
    const sbId = await supabaseSignUp(user.email, d.password);
    await syncTenant({ ...t, owner_id: sbId || undefined });
    return null;
  };

  const logout = () => setSession(null);

  const approvePayment = (p: PaymentSubmission) => {
    const periodDays = p.period === 'yearly' ? 365 : 30;
    setDb(prev => { const next = deepClone(prev); const pay = next.payments.find(x => x.id === p.id); if (pay) { pay.status = 'approved'; pay.admin_note = 'Verified & approved'; } const t = next.tenants.find(x => x.id === p.tenant_id); if (t) { t.plan_id = p.plan_id; t.status = 'active'; t.subscription_start = new Date().toISOString().slice(0, 10); t.subscription_end = new Date(Date.now() + periodDays * 864e5).toISOString().slice(0, 10); } log(next, session?.email || 'super_admin', 'payment_approved', `UTR ${p.utr} • ${p.amount} • ${p.period}`); return next; });
    const t = dbRef.current.tenants.find(x => x.id === p.tenant_id); if (t) syncTenant({ ...t, plan_id: p.plan_id, status: 'active', subscription_end: new Date(Date.now() + periodDays * 864e5).toISOString().slice(0, 10) });
    syncPayment({ ...p, status: 'approved' });
  };
  const rejectPayment = (p: PaymentSubmission, note: string) => {
    setDb(prev => { const next = deepClone(prev); const pay = next.payments.find(x => x.id === p.id); if (pay) { pay.status = 'rejected'; pay.admin_note = note || 'Could not verify payment'; } log(next, session?.email || 'super_admin', 'payment_rejected', `UTR ${p.utr} — ${note}`); return next; });
    syncPayment({ ...p, status: 'rejected', admin_note: note });
  };
  const savePlan = (pl: Plan) => { setDb(prev => { const plans = prev.plans.some(x => x.id === pl.id) ? prev.plans.map(x => x.id === pl.id ? pl : x) : [...prev.plans, pl]; return { ...prev, plans }; }); upsertPlanToSupabase(pl); };
  const deletePlan = (id: string) => { setDb(prev => ({ ...prev, plans: prev.plans.filter(x => x.id !== id) })); deletePlanFromSupabase(id); };

  return <StoreCtx.Provider value={{ db, ready, session, tenant, plan, login, register, logout, update, syncPendingOrders, pendingSync, lastSyncMsg, lastNewOrder, clearNewOrder, applyLocalPasswordReset, syncFromServer, approvePayment, rejectPayment, savePlan, deletePlan }}>{children}</StoreCtx.Provider>;
}
