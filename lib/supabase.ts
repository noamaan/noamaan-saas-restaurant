import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Order, PaymentSubmission, Plan, Tenant } from './types';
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
    const { error } = await sb.from('orders').upsert({ tenant_id: o.tenant_id, client_id: o.client_id, order_no: o.order_no, order_type: o.order_type, table_label: o.table_label, customer_name: o.customer_name, customer_phone: o.customer_phone, items: o.items, subtotal: o.subtotal, discount: o.discount, gst_amount: o.gst_amount, total: o.total, payment_method: o.payment_method, status: o.status, kot_status: o.kot_status, created_at: o.created_at }, { onConflict: 'tenant_id,client_id' });
    return !error;
  } catch { return false; }
}
export async function syncTenant(t: Tenant): Promise<boolean> {
  const sb = getSupabase(); if (!sb) return false;
  try { const { error } = await sb.from('tenants').upsert({ id: t.id, name: t.name, slug: t.slug, category: t.category, city: t.city, phone: t.phone, gstin: t.gstin, upi_id: t.upi_id, plan_id: t.plan_id || null, status: t.status, subscription_start: t.subscription_start || null, subscription_end: t.subscription_end || null }); return !error; } catch { return false; }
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
