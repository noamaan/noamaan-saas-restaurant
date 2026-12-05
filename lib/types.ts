export type Category = 'stall' | 'cafe' | 'restaurant';
export type Role = 'super_admin' | 'tenant';
export type StaffRole = 'owner' | 'manager' | 'cashier' | 'kitchen';
export type TenantStatus = 'trial' | 'active' | 'pending' | 'suspended' | 'expired';
export type OrderType = 'dine_in' | 'takeaway' | 'delivery';
export interface Plan { id: string; slug: string; name: string; category: Category; tagline: string; monthly_price: number; yearly_price: number; features: Record<string, boolean>; limits: Record<string, number>; is_active: boolean; sort_order: number; }
export interface User { id: string; email: string; password: string; name: string; role: Role; tenantId?: string; staffRole?: StaffRole; phone?: string; }
export interface Tenant { id: string; owner_id?: string; name: string; slug: string; category: Category; city: string; phone: string; gstin: string; upi_id: string; plan_id: string; status: TenantStatus; subscription_start?: string; subscription_end?: string; same_state_gst?: boolean; }
export interface Product { id: string; tenant_id: string; name: string; category: string; price: number; gst_rate: number; veg: boolean; available: boolean; description: string; }
export interface OrderItem { name: string; price: number; qty: number; gst_rate: number; }
export interface Order { id: string; client_id: string; tenant_id: string; order_no: string; order_type: OrderType; table_label: string; customer_name: string; customer_phone: string; items: OrderItem[]; subtotal: number; discount: number; discount_pct: number; gst_amount: number; total: number; payment_method: string; status: 'open' | 'paid' | 'cancelled'; kot_status: 'new' | 'preparing' | 'ready' | 'served'; synced: boolean; sync_target: string; created_at: string; }
export interface Customer { id: string; tenant_id: string; name: string; phone: string; email: string; loyalty_points: number; total_spent: number; visits: number; referral_code: string; referred_by: string; }
export interface InventoryItem { id: string; tenant_id: string; name: string; unit: string; qty: number; reorder_level: number; supplier_name: string; }
export interface Supplier { id: string; tenant_id: string; name: string; phone: string; email: string; }
export interface Expense { id: string; tenant_id: string; title: string; amount: number; category: string; created_at: string; }
export interface Coupon { id: string; tenant_id: string; code: string; discount_pct: number; active: boolean; }
export interface PaymentSubmission { id: string; tenant_id: string; tenant_name?: string; plan_id: string; period: 'monthly' | 'yearly'; amount: number; utr: string; screenshot_url: string; status: 'pending' | 'approved' | 'rejected'; admin_note: string; created_at: string; }
export interface DiningTable { id: string; tenant_id: string; label: string; seats: number; status: 'free' | 'occupied' | 'reserved'; }
export interface Activity { id: string; tenant_id?: string; actor: string; action: string; detail: string; created_at: string; }
export interface DB { users: User[]; tenants: Tenant[]; plans: Plan[]; products: Product[]; orders: Order[]; customers: Customer[]; inventory: InventoryItem[]; suppliers: Supplier[]; expenses: Expense[]; coupons: Coupon[]; payments: PaymentSubmission[]; tables: DiningTable[]; activity: Activity[]; settings: { platformUpiId: string; platformName: string; }; }
export interface Session { userId: string; email: string; role: Role; tenantId?: string; name: string; staffRole?: StaffRole; }
