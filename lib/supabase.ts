import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DayClosing, KhataTxn, Order, PaymentSubmission, Plan, Tenant } from './types';
import { isUuid } from './utils';
let client: SupabaseClient | null = null;
export const supabaseConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured()) return null;
  if (!client) client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return client;
}
export async function fetchPlans(): Promise<Plan[] | null> {
  const sb = getSupabase(); if (!sb) return null;
  try { const { data, error } = await sb.from('plans').select('*').eq('is_active', true).order('sort_order'); if (error || !data) return null; return data as Plan[]; } catch { return null; }
}
export async function fetchPlatformUpi(): Promise<string | null> {
  const sb = getSupabase(); if (!sb) return null;
  try { const { data } = await sb.from('platform_settings').select('value').eq('key', 'platform_upi_id').maybeSingle(); return data?.value || null; } catch { return null; }
}
export async function upsertPlanToSupabase(p: Plan): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.from('plans').upsert({ id: p.id, slug: p.slug, name: p.name, category: p.category, tagline: p.tagline, monthly_price: p.monthly_price, yearly_price: p.yearly_price, features: p.features, limits: p.limits, is_active: p.is_active, sort_order: p.sort_order }); return !error; } catch { return false; }
}
export async function deletePlanFromSupabase(id: string): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.from('plans').delete().eq('id', id); return !error; } catch { return false; }
}
export async function syncOrder(o: Order): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try {
    const { error } = await sb.from('orders').upsert({ tenant_id: o.tenant_id, client_id: o.client_id, order_no: o.order_no, order_type: o.order_type, table_label: o.table_label, customer_name: o.customer_name, customer_phone: o.customer_phone, items: o.items, subtotal: o.subtotal, discount: o.discount, discount_pct: o.discount_pct || 0, gst_amount: o.gst_amount, total: o.total, payment_method: o.payment_method, status: o.status, kot_status: o.kot_status, created_by: o.created_by || '', void_reason: o.void_reason || '', voided_by: o.voided_by || '', voided_at: o.voided_at || null, created_at: o.created_at }, { onConflict: 'tenant_id,client_id' });
    return !error;
  } catch { return false; }
}
export async function syncTenant(t: Tenant): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.from('tenants').upsert({ id: t.id, name: t.name, slug: t.slug, category: t.category, city: t.city, phone: t.phone, gstin: t.gstin, upi_id: t.upi_id, plan_id: t.plan_id || null, status: t.status, subscription_start: t.subscription_start || null, subscription_end: t.subscription_end || null, fssai_no: t.fssai_no || '', address: t.address || '', logo_url: t.logo_url && t.logo_url.startsWith('http') ? t.logo_url : '', discount_limit_pct: t.discount_limit_pct ?? 20, sheets_webhook_url: t.sheets_webhook_url || '' }); return !error; } catch { return false; }
}
export async function syncPayment(p: PaymentSubmission): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.from('payment_submissions').upsert({ tenant_id: p.tenant_id, plan_id: p.plan_id || null, period: p.period, amount: p.amount, utr: p.utr, screenshot_url: p.screenshot_url && p.screenshot_url.startsWith('http') ? p.screenshot_url : '', status: p.status, admin_note: p.admin_note }); return !error; } catch { return false; }
}
export async function supabaseSignUp(email: string, password: string) {
  const sb = getSupabase(); if (!sb) return null;
  try { const { data, error } = await sb.auth.signUp({ email, password }); if (error) return null; return data.user?.id || null; } catch { return null; }
}
export async function supabaseSignIn(email: string, password: string): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.auth.signInWithPassword({ email, password }); return !error; } catch { return false; }
}

// ---- Phase 3: multi-device sync, day closing, khata, password reset ----
export function mapRemoteOrder(r: any): Order {
  return { id: r.id, client_id: r.client_id, tenant_id: r.tenant_id, order_no: r.order_no || '', order_type: r.order_type || 'takeaway', table_label: r.table_label || '', customer_name: r.customer_name || '', customer_phone: r.customer_phone || '', items: Array.isArray(r.items) ? r.items : [], subtotal: Number(r.subtotal || 0), discount: Number(r.discount || 0), discount_pct: Number(r.discount_pct || 0), gst_amount: Number(r.gst_amount || 0), total: Number(r.total || 0), payment_method: r.payment_method || 'cash', status: r.status || 'paid', kot_status: r.kot_status || 'new', created_by: r.created_by || '', void_reason: r.void_reason || '', voided_by: r.voided_by || '', voided_at: r.voided_at || '', synced: true, sync_target: 'supabase', created_at: r.created_at };
}
export async function fetchOrders(tenantId: string): Promise<Order[] | null> {
  const sb = getSupabase(); if (!sb || !isUuid(tenantId)) return null;
  try { const { data, error } = await sb.from('orders').select('*').eq('tenant_id', tenantId).order('created_at', { ascending: false }).limit(300); if (error || !data) return null; return data.map(mapRemoteOrder); } catch { return null; }
}
export function subscribeOrders(tenantId: string, onRow: (o: Order) => void): (() => void) | null {
  const sb = getSupabase(); if (!sb || !isUuid(tenantId)) return null;
  try {
    const ch = sb.channel('orders-' + tenantId).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `tenant_id=eq.${tenantId}` }, (payload: any) => { if (payload.new && payload.new.client_id) onRow(mapRemoteOrder(payload.new)); }).subscribe();
    return () => { try { sb.removeChannel(ch); } catch {} };
  } catch { return null; }
}
export async function syncDayClosing(c: DayClosing): Promise<boolean> {
  const sb = getSupabase(); if (!sb || !isUuid(c.tenant_id)) return false;
  try { const { error } = await sb.from('day_closings').insert({ tenant_id: c.tenant_id, date: c.date, opening_cash: c.opening_cash, expected_cash: c.expected_cash, actual_cash: c.actual_cash, shortage: c.shortage, total_sales: c.total_sales, cash_sales: c.cash_sales, upi_sales: c.upi_sales, card_sales: c.card_sales, credit_sales: c.credit_sales, expenses: c.expenses, closing_by: c.closing_by, note: c.note }); return !error; } catch { return false; }
}
export async function syncKhata(t: KhataTxn): Promise<boolean> {
  const sb = getSupabase(); if (!sb || !isUuid(t.tenant_id)) return false;
  try { const { error } = await sb.from('khata_transactions').insert({ tenant_id: t.tenant_id, customer_ref: t.customer_ref, customer_name: t.customer_name, phone: t.phone, type: t.type, amount: t.amount, order_no: t.order_no, note: t.note, created_by: t.created_by }); return !error; } catch { return false; }
}
export async function sendPasswordReset(email: string): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rasoicloud-mvp.vercel.app'; const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: origin + '/reset-password' }); return !error; } catch { return false; }
}
export async function updateSupabasePassword(newPassword: string): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.auth.updateUser({ password: newPassword }); return !error; } catch { return false; }
}
export async function getSupabaseUserEmail(): Promise<string | null> {
  const sb = getSupabase(); if (!sb) return null;
  try { const { data } = await sb.auth.getUser(); return data.user?.email || null; } catch { return null; }
}
