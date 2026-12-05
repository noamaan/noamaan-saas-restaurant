import type { DB } from './types';
// SEED ONLY: these rows are inserted into Supabase `plans` and are fully editable
// from Super Admin at runtime. The UI never reads prices from this file directly
// when Supabase is configured — it reads the `plans` table.
export const DEMO_TENANT_ID = '33333333-3333-3333-3333-333333333301';
export const DEMO_OWNER_ID = '11111111-1111-1111-1111-111111111112';
export const seedDB = (): DB => ({
  settings: { platformUpiId: process.env.NEXT_PUBLIC_PLATFORM_UPI_ID || 'rasoicloud@upi', platformName: 'RasoiCloud' },
  plans: [
    { id: '22222222-2222-2222-2222-222222222201', slug: 'stall', name: 'Food Stall', category: 'stall', tagline: 'For street-food stalls & counters', monthly_price: 99, yearly_price: 999, is_active: true, sort_order: 1, features: { 'POS Billing': true, 'GST Invoice': true, 'Digital Menu': true, 'Online Ordering': true, 'QR UPI Payments': true, Tables: false, KOT: false, Inventory: false, 'WhatsApp CRM': false }, limits: { products: 50, orders_per_month: 1000, users: 1, outlets: 1 } },
    { id: '22222222-2222-2222-2222-222222222202', slug: 'cafe', name: 'Cafe', category: 'cafe', tagline: 'For cafes, bakeries & cloud counters', monthly_price: 199, yearly_price: 1599, is_active: true, sort_order: 2, features: { 'POS Billing': true, 'GST Invoice': true, 'Digital Menu': true, 'Online Ordering': true, 'QR UPI Payments': true, Tables: true, KOT: true, Inventory: true, 'WhatsApp CRM': true }, limits: { products: 200, orders_per_month: 5000, users: 3, outlets: 1 } },
    { id: '22222222-2222-2222-2222-222222222203', slug: 'restaurant', name: 'Restaurant', category: 'restaurant', tagline: 'For full-service restaurants', monthly_price: 249, yearly_price: 1999, is_active: true, sort_order: 3, features: { 'POS Billing': true, 'GST Invoice': true, 'Digital Menu': true, 'Online Ordering': true, 'QR UPI Payments': true, Tables: true, KOT: true, Inventory: true, 'WhatsApp CRM': true, 'Multi-outlet': true }, limits: { products: 1000, orders_per_month: 20000, users: 10, outlets: 5 } },
  ],
  users: [
    // NOTE: no Super Admin account here — Super Admin is authenticated server-side
    // (see /admin-login + SUPER_ADMIN_* env vars). Never seed admin credentials in client code.
    { id: DEMO_OWNER_ID, email: 'demo@rasoicloud.in', password: 'Demo@1234', name: 'Aarav Sharma', role: 'tenant', tenantId: DEMO_TENANT_ID, staffRole: 'owner', phone: '9820012345' },
    { id: '11111111-1111-1111-1111-111111111113', email: 'chai@rasoicloud.in', password: 'Chai@1234', name: 'Meera Patel', role: 'tenant', tenantId: '33333333-3333-3333-3333-333333333302', staffRole: 'owner', phone: '9820022345' },
    { id: '11111111-1111-1111-1111-111111111114', email: 'cashier@rasoicloud.in', password: 'Cashier@1234', name: 'Ravi Kumar', role: 'tenant', tenantId: DEMO_TENANT_ID, staffRole: 'cashier', phone: '9820077777' },
    { id: '11111111-1111-1111-1111-111111111115', email: 'kitchen@rasoicloud.in', password: 'Kitchen@1234', name: 'Suresh Yadav', role: 'tenant', tenantId: DEMO_TENANT_ID, staffRole: 'kitchen', phone: '9820088888' },
  ],
  tenants: [
    { id: DEMO_TENANT_ID, owner_id: DEMO_OWNER_ID, name: 'Spice Route Kitchen', slug: 'spice-route-kitchen', category: 'restaurant', city: 'Mumbai', phone: '9820012345', gstin: '27AAKCS1234F1Z5', upi_id: 'spiceroute@okaxis', plan_id: '22222222-2222-2222-2222-222222222203', status: 'active', subscription_start: '2026-11-05', subscription_end: '2027-11-05', same_state_gst: true, fssai_no: '11523998000123', address: '12 Linking Road, Bandra West, Mumbai 400050', discount_limit_pct: 20, sheets_webhook_url: '' },
    { id: '33333333-3333-3333-3333-333333333302', name: 'Chai Point Stall', slug: 'chai-point-stall', category: 'stall', city: 'Pune', phone: '9820022345', gstin: '', upi_id: 'chaipoint@okhdfc', plan_id: '22222222-2222-2222-2222-222222222201', status: 'trial', subscription_start: '2026-12-01', subscription_end: '2026-12-08', same_state_gst: true },
    { id: '33333333-3333-3333-3333-333333333303', name: 'Brew Barn Cafe', slug: 'brew-barn-cafe', category: 'cafe', city: 'Bengaluru', phone: '9820032345', gstin: '29AAKCB5678G1Z2', upi_id: 'brewbarn@okicici', plan_id: '22222222-2222-2222-2222-222222222202', status: 'active', subscription_start: '2026-11-20', subscription_end: '2027-05-20', same_state_gst: true },
  ],
  products: [
    ['Paneer Butter Masala', 'Main Course', 249], ['Dal Tadka', 'Main Course', 179], ['Jeera Rice', 'Rice & Breads', 149],
    ['Butter Naan', 'Rice & Breads', 49], ['Masala Dosa', 'South Indian', 129], ['Idli Sambar (4 pc)', 'South Indian', 99],
    ['Chicken Biryani', 'Biryani', 279], ['Veg Biryani', 'Biryani', 199], ['Cold Coffee', 'Beverages', 149],
    ['Masala Chai', 'Beverages', 40], ['Mango Lassi', 'Beverages', 119], ['Gulab Jamun (2 pc)', 'Desserts', 89],
    ['Hara Bhara Kebab', 'Starters', 189], ['Crispy Corn', 'Starters', 159],
  ].map(([name, category, price], i) => ({ id: '44444444-4444-4444-4444-4444444444' + String(i + 10).padStart(2, '0'), tenant_id: DEMO_TENANT_ID, name: name as string, category: category as string, price: price as number, gst_rate: 5, veg: !String(name).includes('Chicken'), available: true, description: '', hsn: '2103', recipe: (name === 'Chicken Biryani' ? [{ inventory_id: 'i1', name: 'Basmati Rice', qty: 0.15, unit: 'kg' }, { inventory_id: 'i4', name: 'Cooking Oil', qty: 0.02, unit: 'L' }] : name === 'Paneer Butter Masala' ? [{ inventory_id: 'i2', name: 'Paneer', qty: 0.15, unit: 'kg' }, { inventory_id: 'i3', name: 'Tomatoes', qty: 0.1, unit: 'kg' }] : name === 'Butter Naan' ? [{ inventory_id: 'i5', name: 'Atta', qty: 0.08, unit: 'kg' }] : name === 'Jeera Rice' ? [{ inventory_id: 'i1', name: 'Basmati Rice', qty: 0.12, unit: 'kg' }] : []) })),
  orders: [], customers: [
    { id: 'c1', tenant_id: DEMO_TENANT_ID, name: 'Rahul Verma', phone: '9820011111', email: 'rahul@gmail.com', loyalty_points: 340, total_spent: 12450, visits: 18, referral_code: 'SPICE340', referred_by: '', credit_balance: 850, gstin: '' },
    { id: 'c2', tenant_id: DEMO_TENANT_ID, name: 'Priya Nair', phone: '9820022222', email: 'priya@gmail.com', loyalty_points: 120, total_spent: 5200, visits: 7, referral_code: 'SPICE120', referred_by: 'SPICE340', credit_balance: 0, gstin: '' },
    { id: 'c3', tenant_id: DEMO_TENANT_ID, name: 'Amit Shah', phone: '9820033333', email: '', loyalty_points: 45, total_spent: 1890, visits: 3, referral_code: 'SPICE045', referred_by: '', credit_balance: 0, gstin: '' },
  ],
  inventory: [
    { id: 'i1', tenant_id: DEMO_TENANT_ID, name: 'Basmati Rice', unit: 'kg', qty: 42, reorder_level: 15, supplier_name: 'FreshMart Wholesale' },
    { id: 'i2', tenant_id: DEMO_TENANT_ID, name: 'Paneer', unit: 'kg', qty: 3.5, reorder_level: 5, supplier_name: 'Daily Dairy Co' },
    { id: 'i3', tenant_id: DEMO_TENANT_ID, name: 'Tomatoes', unit: 'kg', qty: 8, reorder_level: 10, supplier_name: 'FreshMart Wholesale' },
    { id: 'i4', tenant_id: DEMO_TENANT_ID, name: 'Cooking Oil', unit: 'L', qty: 60, reorder_level: 20, supplier_name: 'FreshMart Wholesale' },
    { id: 'i5', tenant_id: DEMO_TENANT_ID, name: 'Atta', unit: 'kg', qty: 25, reorder_level: 10, supplier_name: 'GrainHub' },
  ],
  suppliers: [
    { id: 's1', tenant_id: DEMO_TENANT_ID, name: 'FreshMart Wholesale', phone: '9820044444', email: 'orders@freshmart.in' },
    { id: 's2', tenant_id: DEMO_TENANT_ID, name: 'Daily Dairy Co', phone: '9820055555', email: '' },
    { id: 's3', tenant_id: DEMO_TENANT_ID, name: 'GrainHub', phone: '9820066666', email: 'sales@grainhub.in' },
  ],
  expenses: [
    { id: 'e1', tenant_id: DEMO_TENANT_ID, title: 'Vegetable purchase', amount: 3400, category: 'Ingredients', created_at: new Date().toISOString() },
    { id: 'e2', tenant_id: DEMO_TENANT_ID, title: 'Electricity bill', amount: 5200, category: 'Utilities', created_at: new Date().toISOString() },
    { id: 'e3', tenant_id: DEMO_TENANT_ID, title: 'Staff wages advance', amount: 15000, category: 'Staff', created_at: new Date().toISOString() },
  ],
  coupons: [
    { id: 'cp1', tenant_id: DEMO_TENANT_ID, code: 'WELCOME10', discount_pct: 10, active: true },
    { id: 'cp2', tenant_id: DEMO_TENANT_ID, code: 'FAMILY20', discount_pct: 20, active: true },
  ],
  payments: [
    { id: 'p1', tenant_id: '33333333-3333-3333-3333-333333333302', tenant_name: 'Chai Point Stall', plan_id: '22222222-2222-2222-2222-222222222201', period: 'yearly', amount: 999, utr: 'UTR20261205A1B2C3', screenshot_url: '', status: 'pending', admin_note: '', created_at: new Date().toISOString() },
  ],
  tables: [1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: 't' + n, tenant_id: DEMO_TENANT_ID, label: 'T' + n, seats: n % 2 ? 4 : 6, status: (n === 3 || n === 5 ? 'occupied' : n === 7 ? 'reserved' : 'free') as 'free' | 'occupied' | 'reserved' })),
  day_closings: [
    { id: 'dc1', tenant_id: DEMO_TENANT_ID, date: new Date(Date.now() - 864e5).toISOString().slice(0, 10), opening_cash: 2000, expected_cash: 5450, actual_cash: 5450, shortage: 0, total_sales: 8450, cash_sales: 3450, upi_sales: 4200, card_sales: 800, credit_sales: 0, expenses: 0, closing_by: 'demo@rasoicloud.in', note: 'Demo closing', created_at: new Date(Date.now() - 864e5).toISOString() },
  ],
  khata: [
    { id: 'k1', tenant_id: DEMO_TENANT_ID, customer_ref: 'c1', customer_name: 'Rahul Verma', phone: '9820011111', type: 'credit', amount: 1350, order_no: 'BILL-DEMO', note: 'Demo khata bill', created_by: 'demo@rasoicloud.in', created_at: new Date(Date.now() - 2 * 864e5).toISOString() },
    { id: 'k2', tenant_id: DEMO_TENANT_ID, customer_ref: 'c1', customer_name: 'Rahul Verma', phone: '9820011111', type: 'payment', amount: 500, order_no: '', note: 'Part payment (UPI)', created_by: 'demo@rasoicloud.in', created_at: new Date(Date.now() - 864e5).toISOString() },
  ],
  activity: [
    { id: 'a1', actor: 'system', action: 'seed', detail: 'Demo workspace initialised', created_at: new Date().toISOString() },
  ],
});
export const sampleMenuFor = (category: string, tenantId: string) => {
  const base: [string, string, number][] = category === 'stall'
    ? [['Vada Pav', 'Snacks', 25], ['Pav Bhaji', 'Snacks', 80], ['Masala Chai', 'Beverages', 20], ['Samosa (2 pc)', 'Snacks', 30], ['Bhel Puri', 'Chaat', 50]]
    : category === 'cafe'
    ? [['Cappuccino', 'Coffee', 149], ['Cold Brew', 'Coffee', 179], ['Butter Croissant', 'Bakery', 99], ['Pesto Sandwich', 'Snacks', 189], ['Blueberry Muffin', 'Bakery', 119]]
    : [['Paneer Butter Masala', 'Main Course', 249], ['Dal Tadka', 'Main Course', 179], ['Butter Naan', 'Rice & Breads', 49], ['Chicken Biryani', 'Biryani', 279], ['Masala Chai', 'Beverages', 40]];
  return base.map(([name, cat, price], i) => ({ id: 'prod-' + tenantId.slice(0, 6) + '-' + i, tenant_id: tenantId, name, category: cat, price, gst_rate: 5, veg: !name.includes('Chicken'), available: true, description: '' }));
};
