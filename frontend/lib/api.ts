import { mockApi } from './mock-db';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';
/** 'mock' = โหมดเดโม ข้อมูลอยู่ในเบราว์เซอร์ ไม่ต้องมี backend (ค่าเริ่มต้นเมื่อ deploy บน Vercel) */
export const API_MODE: 'api' | 'mock' = process.env.NEXT_PUBLIC_API_MODE === 'mock' ? 'mock' : 'api';

export interface Store {
  id: number;
  code: string;
  name: string;
  owner: string;
  phone: string;
  store_type: string;
  district: string;
  province: string;
  last_order_date?: string | null;
  order_count?: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  short_name: string;
  category: string;
  size: string;
  unit: string;
  price: number;
}

export type PromotionType = 'comeback' | 'pack' | 'substitute';

export interface Promotion {
  id: number;
  code: string;
  type: PromotionType;
  name: string;
  description: string;
  discount_percent: number;
  min_qty: number;
}

export interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  unit: string;
  qty: number;
  unit_price: number;
  discount_percent: number;
  line_total: number;
  promotion_name: string | null;
  is_upsell: number;
}

export interface Order {
  id: number;
  store_id: number;
  order_date: string;
  note: string | null;
  total: number;
  items: OrderItem[];
}

export type ProductStatus = 'normal' | 'overdue' | 'long_ago' | 'never';

export interface AnalysisRow {
  productId: number;
  sku: string;
  productName: string;
  shortName: string;
  category: string;
  unit: string;
  price: number;
  lastPurchaseDate: string | null;
  daysSince: number | null;
  purchaseCount: number;
  avgCycleDays: number | null;
  avgQty: number | null;
  status: ProductStatus;
  statusLabel: string;
  suggestedPromotionCode: string | null;
}

export type Outcome = 'accepted' | 'not_interested' | 'has_stock';

export interface Followup {
  id: number;
  order_id: number;
  order_date: string;
  store_id: number;
  store_name: string;
  province: string;
  product_id: number;
  product_name: string;
  status_at_visit: ProductStatus;
  days_since: number | null;
  reasons: string[];
  reason_labels: string[];
  reason_note: string | null;
  outcome: Outcome;
  outcome_label: string;
  promotion_name: string | null;
  added_product_name: string | null;
  added_qty: number | null;
  added_unit: string | null;
  created_at: string;
}

export interface CreateOrderBody {
  storeId: number;
  note?: string;
  items: { productId: number; qty: number; promotionId?: number | null; isUpsell?: boolean }[];
  followups: {
    productId: number;
    statusAtVisit: ProductStatus;
    daysSince: number | null;
    reasons: string[];
    reasonNote?: string;
    outcome: Outcome;
    promotionId?: number | null;
    addedProductId?: number | null;
    addedQty?: number | null;
  }[];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      cache: 'no-store',
    });
  } catch {
    throw new Error(`เชื่อมต่อ API ไม่ได้ (${API_URL}) — เปิด backend แล้วหรือยัง?`);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message;
    throw new Error(msg || `เกิดข้อผิดพลาด (${res.status})`);
  }
  return data as T;
}

const httpApi = {
  stores: (q = '', province = '') =>
    request<Store[]>(`/stores?${new URLSearchParams({ ...(q && { q }), ...(province && { province }) })}`),
  provinces: () => request<string[]>('/stores/provinces'),
  storeOrders: (id: number) => request<Order[]>(`/stores/${id}/orders`),
  analysis: (id: number) => request<AnalysisRow[]>(`/stores/${id}/analysis`),
  products: () => request<Product[]>('/products'),
  promotions: () => request<Promotion[]>('/promotions'),
  followups: (storeId?: number) => request<Followup[]>(`/followups${storeId ? `?storeId=${storeId}` : ''}`),
  createOrder: (body: CreateOrderBody) =>
    request<Order & { followups: Followup[] }>('/orders', { method: 'POST', body: JSON.stringify(body) }),
};

export const api: typeof httpApi = API_MODE === 'mock' ? mockApi : httpApi;

export const REASONS: { key: string; label: string }[] = [
  { key: 'price', label: 'ราคา' },
  { key: 'stock_left', label: 'สต็อกเหลือ' },
  { key: 'slow_sales', label: 'ขายได้ช้าลง' },
  { key: 'needs_changed', label: 'ความต้องการเปลี่ยนไป' },
];

export const STATUS_STYLE: Record<ProductStatus, { label: string; className: string }> = {
  overdue: { label: 'ไม่ได้ซื้อเกินรอบ', className: 'badge red' },
  long_ago: { label: 'ไม่ได้ซื้อนาน', className: 'badge orange' },
  never: { label: 'โอกาสขายใหม่', className: 'badge blue' },
  normal: { label: 'ซื้อตามรอบ', className: 'badge green' },
};

export const PROMO_TYPE_LABEL: Record<PromotionType, string> = {
  comeback: 'ส่วนลดกลับมาซื้อ',
  pack: 'โปรซื้อเป็นแพ็ค/จำนวนมาก',
  substitute: 'สินค้าทดแทน/ขนาดอื่น',
};

export function thDate(d: string | null | undefined): string {
  if (!d) return '–';
  return new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function baht(n: number): string {
  return n.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ฿';
}
