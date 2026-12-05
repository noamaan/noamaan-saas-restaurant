export type Category = 'stall' | 'cafe' | 'restaurant';
export type Role = 'super_admin' | 'tenant';
export type StaffRole = 'owner' | 'manager' | 'cashier' | 'kitchen';
export type TenantStatus = 'trial' | 'active' | 'pending' | 'suspended' | 'expired';
export type OrderType = 'dine_in' | 'takeaway' | 'delivery';
export interface Plan { id: string; slug: string; name: string; category: Category; tagline: string; monthly_price: number; yearly_price: number; features: Record<string, boolean>; limits: Record<string, number>; is_active: boolean; sort_order: number; }
export interface User { id: string; email: string; password: string; name: string; role: Role; tenantId?: string; staffRole?: StaffRole; phone?: string; }
export interface Tenant { id: string; owner_id?: string; name: string; slug: string; category: Category; city: string; phone: string; gstin: string; upi_id: string; plan_id: string; status: TenantStatus; subscription_start?: string; subscription_end?: string; same_state_gst?: boolean; fssai_no?: string; address?: string; logo_url?: string; discount_limit_pct?: number; sheets_webhook_url?: string; }
export interface RecipeLine { inventory_id: string; name: string; qty: number; unit?: string; }
export interface Product { id: string; tenant_id: string; name: string; category: string; price: number; gst_rate: number; veg: boolean; available: boolean; description: string; hsn?: string; recipe?: RecipeLine[]; }
export interface OrderItem { name: string; price: number; qty: number; gst_rate: number; product_id?: string; }
export interface Order { id: string; client_id: string; tenant_id: string; order_no: string; order_type: OrderType; table_label: string; customer_name: string; customer_phone: string; items: OrderItem[]; subtotal: number; discount: number; discount_pct: number; gst_amount: number; total: number; payment_method: string; status: 'open' | 'paid' | 'cancelled'; kot_status: 'new' | 'preparing' | 'ready' | 'served'; created_by?: string; void_reason?: string; voided_by?: string; voided_at?: string; synced: boolean; sync_target: string; created_at: string; }
export interface Customer { id: string; tenant_id: string; name: string; phone: string; email: string; loyalty_points: number; total_spent: number; visits: number; referral_code: string; referred_by: string; credit_balance?: number; gstin?: string; }
export interface InventoryItem { id: string; tenant_id: string; name: string; unit: string; qty: number; reorder_level: number; supplier_name: string; }
export interface Supplier { id: string; tenant_id: string; name: string; phone: string; email: string; }
export interface Expense { id: string; tenant_id: string; title: string; amount: number; category: string; created_at: string; }
export interface Coupon { id: string; tenant_id: string; code: string; discount_pct: number; active: boolean; }
export interface PaymentSubmission { id: string; tenant_id: string; tenant_name?: string; plan_id: string; period: 'monthly' | 'yearly'; amount: number; utr: string; screenshot_url: string; status: 'pending' | 'approved' | 'rejected'; admin_note: string; created_at: string; }
export interface DiningTable { id: string; tenant_id: string; label: string; seats: number; status: 'free' | 'occupied' | 'reserved'; }
export interface Activity { id: string; tenant_id?: string; actor: string; action: string; detail: string; created_at: string; }
export interface DayClosing { id: string; tenant_id: string; date: string; opening_cash: number; expected_cash: number; actual_cash: number; shortage: number; total_sales: number; cash_sales: number; upi_sales: number; card_sales: number; credit_sales: number; expenses: number; closing_by: string; note: string; created_at: string; }
export interface KhataTxn { id: string; tenant_id: string; customer_ref: string; customer_name: string; phone: string; type: 'credit' | 'payment'; amount: number; order_no: string; note: string; created_by: string; created_at: string; }
export interface DB { day_closings: DayClosing[]; khata: KhataTxn[]; users: User[]; tenants: Tenant[]; plans: Plan[]; products: Product[]; orders: Order[]; customers: Customer[]; inventory: InventoryItem[]; suppliers: Supplier[]; expenses: Expense[]; coupons: Coupon[]; payments: PaymentSubmission[]; tables: DiningTable[]; activity: Activity[]; settings: { platformUpiId: string; platformName: string; }; }
export interface Session { userId: string; email: string; role: Role; tenantId?: string; name: string; staffRole?: StaffRole; }
