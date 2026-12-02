/**
 * Mock API (โหมดเดโม) ทำงานในเบราว์เซอร์ทั้งหมด ใช้ตอน deploy บน Vercel หรือเปิดไฟล์ทดลอง (ไม่ต้องมี NestJS / SQLite)
 * จำลอง endpoint เดียวกับ backend จริง โดยเก็บข้อมูลไว้ในหน่วยความจำ + localStorage
 */
import type {
  AnalysisRow,
  CreateOrderBody,
  Followup,
  Order,
  OrderItem,
  Product,
  ProductStatus,
  Promotion,
  Store,
} from './api';

// ---------- ข้อมูลตัวอย่าง (เหมือน backend/src/db/seed.ts) ----------
const STORES: Omit<Store, 'id'>[] = [
  ['CB001', 'ร้านเจ๊หน่อยโชห่วย', 'คุณหน่อย', '081-234-1101', 'ร้านโชห่วย', 'เมืองชลบุรี (บางแสน)', 'ชลบุรี'],
  ['CB002', 'ศรีราชาการค้า มินิมาร์ท', 'คุณสมชาย', '081-234-1102', 'มินิมาร์ท', 'ศรีราชา', 'ชลบุรี'],
  ['CB003', 'พัทยาเครื่องดื่มค้าส่ง', 'คุณวิชัย', '081-234-1103', 'ร้านค้าส่ง', 'บางละมุง (พัทยา)', 'ชลบุรี'],
  ['CB004', 'ร้านเฮียเส็งพาณิชย์', 'คุณเส็ง', '081-234-1104', 'ร้านโชห่วย', 'พนัสนิคม', 'ชลบุรี'],
  ['RY001', 'ร้านป้าแดง มาบตาพุด', 'คุณแดง', '082-345-2201', 'ร้านโชห่วย', 'เมืองระยอง (มาบตาพุด)', 'ระยอง'],
  ['RY002', 'บ้านฉางพานิช', 'คุณประเสริฐ', '082-345-2202', 'ร้านค้าส่ง', 'บ้านฉาง', 'ระยอง'],
  ['RY003', 'แกลงมินิมาร์ท', 'คุณอรุณี', '082-345-2203', 'มินิมาร์ท', 'แกลง', 'ระยอง'],
  ['CC001', 'โชคดีค้าส่ง แปดริ้ว', 'คุณโชคดี', '083-456-3301', 'ร้านค้าส่ง', 'เมืองฉะเชิงเทรา', 'ฉะเชิงเทรา'],
  ['CC002', 'บางปะกงมินิมาร์ท', 'คุณมาลี', '083-456-3302', 'มินิมาร์ท', 'บางปะกง', 'ฉะเชิงเทรา'],
  ['CT001', 'ร้านเจ๊ศรีจันท์', 'คุณศรี', '084-567-4401', 'ร้านโชห่วย', 'เมืองจันทบุรี', 'จันทบุรี'],
  ['CT002', 'ท่าใหม่การค้า', 'คุณบุญมี', '084-567-4402', 'ร้านค้าส่ง', 'ท่าใหม่', 'จันทบุรี'],
  ['TR001', 'ตราดเจริญพาณิชย์', 'คุณเจริญ', '085-678-5501', 'ร้านโชห่วย', 'เมืองตราด', 'ตราด'],
].map(([code, name, owner, phone, store_type, district, province]) => ({ code, name, owner, phone, store_type, district, province }));

const PRODUCTS: Omit<Product, 'id'>[] = (
  [
    ['KD150-P10', 'กระทิงแดง ขวด 150 มล. (แพ็ค 10 ขวด)', 'กระทิงแดง 150 มล. แพ็ค', 'เครื่องดื่มชูกำลัง', '150 มล. x10', 'แพ็ค', 100],
    ['KD150-C50', 'กระทิงแดง ขวด 150 มล. (ลัง 50 ขวด)', 'กระทิงแดง 150 มล. ลัง', 'เครื่องดื่มชูกำลัง', '150 มล. x50', 'ลัง', 480],
    ['RBX250-T24', 'เรดบูล เอ็กซ์ตร้า กระป๋อง 250 มล. (ถาด 24 กระป๋อง)', 'เรดบูล เอ็กซ์ตร้า', 'เครื่องดื่มชูกำลัง', '250 มล. x24', 'ถาด', 360],
    ['WR325-T24', 'วอริเออร์ กระป๋อง 325 มล. (ถาด 24 กระป๋อง)', 'วอริเออร์', 'เครื่องดื่มชูกำลัง', '325 มล. x24', 'ถาด', 300],
    ['SP250-P6', 'สปอนเซอร์ เกลือแร่ ขวด 250 มล. (แพ็ค 6 ขวด)', 'สปอนเซอร์ 250 มล.', 'เครื่องดื่มเกลือแร่', '250 มล. x6', 'แพ็ค', 66],
    ['SP580-P6', 'สปอนเซอร์ เกลือแร่ ขวด 580 มล. (แพ็ค 6 ขวด)', 'สปอนเซอร์ 580 มล.', 'เครื่องดื่มเกลือแร่', '580 มล. x6', 'แพ็ค', 108],
    ['NM-TY30', 'บะหมี่กึ่งสำเร็จรูป รสต้มยำกุ้ง (ลัง 30 ซอง)', 'บะหมี่ต้มยำ', 'อาหารแห้ง', '55 ก. x30', 'ลัง', 165],
    ['WT600-P12', 'น้ำดื่ม ขวด 600 มล. (แพ็ค 12 ขวด)', 'น้ำดื่ม 600 มล.', 'น้ำดื่ม', '600 มล. x12', 'แพ็ค', 55],
  ] as const
).map(([sku, name, short_name, category, size, unit, price]) => ({ sku, name, short_name, category, size, unit, price }));

const PROMOTIONS: Promotion[] = (
  [
    ['COMEBACK10', 'comeback', 'ส่วนลดกลับมาซื้อ 10%', 'ส่วนลดพิเศษสำหรับสินค้าที่ร้านไม่ได้สั่งมานาน', 10, 1],
    ['COMEBACK5', 'comeback', 'ส่วนลดลูกค้าเก่า 5%', 'ส่วนลดเล็กน้อยเพื่อชวนกลับมาลองสั่งอีกครั้ง', 5, 1],
    ['PACK5', 'pack', 'ซื้อ 5 หน่วยขึ้นไป ลด 8%', 'โปรซื้อเป็นแพ็ค/จำนวนมาก', 8, 5],
    ['PACK10', 'pack', 'ซื้อ 10 หน่วยขึ้นไป ลด 12%', 'โปรซื้อจำนวนมากสำหรับร้านค้าส่ง', 12, 10],
    ['SUBSTITUTE', 'substitute', 'เปลี่ยนเป็นสินค้าทดแทน/ขนาดอื่น ลด 3%', 'แนะนำสินค้าทดแทนหรือขนาดที่เหมาะกับร้าน', 3, 1],
  ] as const
).map(([code, type, name, description, discount_percent, min_qty], i) => ({
  id: i + 1, code, type, name, description, discount_percent, min_qty,
}));

const REASON_LABEL: Record<string, string> = {
  price: 'ราคา', stock_left: 'สต็อกเหลือ', slow_sales: 'ขายได้ช้าลง', needs_changed: 'ความต้องการเปลี่ยนไป',
};
const OUTCOME_LABEL: Record<string, string> = {
  accepted: 'สนใจ — เพิ่มในออเดอร์', not_interested: 'ไม่สนใจ', has_stock: 'มีสต็อกแล้ว',
};

// ---------- วันที่ ----------
const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
const todayStr = () => toDateStr(new Date());
const daysBetween = (a: string, b: string) =>
  Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 86_400_000);

// ---------- "ฐานข้อมูล" ในหน่วยความจำ ----------
interface RawItem { id: number; order_id: number; product_id: number; qty: number; unit_price: number; discount_percent: number; line_total: number; promotion_id: number | null; is_upsell: number }
interface RawOrder { id: number; store_id: number; order_date: string; note: string | null; total: number; created_at: string }
interface RawFollowup { id: number; order_id: number; store_id: number; product_id: number; status_at_visit: ProductStatus; days_since: number | null; reasons: string[]; reason_note: string | null; outcome: Followup['outcome']; promotion_id: number | null; added_product_id: number | null; added_qty: number | null; created_at: string }
interface DB { stores: Store[]; products: Product[]; orders: RawOrder[]; items: RawItem[]; followups: RawFollowup[]; seededOn: string }

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seed(): DB {
  const db: DB = {
    stores: STORES.map((s, i) => ({ ...s, id: i + 1 })),
    products: PRODUCTS.map((p, i) => ({ ...p, id: i + 1 })),
    orders: [], items: [], followups: [], seededOn: todayStr(),
  };
  const today = new Date();
  db.stores.forEach((store, si) => {
    const rand = rng(1000 + si * 97);
    const profiles = db.products
      .map((p) => {
        const buys = p.sku === 'KD150-P10' || rand() < 0.72;
        if (!buys) return null;
        const cycle = [7, 14, 14, 21][Math.floor(rand() * 4)];
        const stopDaysAgo = p.sku !== 'KD150-P10' && rand() < 0.45 ? 25 + Math.floor(rand() * 80) : null;
        return { p, cycle, stopDaysAgo, last: -9999 };
      })
      .filter((x) => x !== null);
    if (profiles.length === db.products.length) profiles.pop();
    let day = -200 - Math.floor(rand() * 5);
    const lastVisit = -(3 + Math.floor(rand() * 8));
    while (day <= lastVisit) {
      const lines: { id: number; qty: number; price: number }[] = [];
      for (const pr of profiles) {
        if (pr.stopDaysAgo !== null && day > -pr.stopDaysAgo) continue;
        if (day - pr.last < pr.cycle) continue;
        const qty = 1 + Math.floor(rand() * (pr.p.unit === 'ลัง' ? 3 : 8));
        lines.push({ id: pr.p.id, qty, price: pr.p.price });
        pr.last = day;
      }
      if (lines.length) {
        const date = toDateStr(addDays(today, day));
        const id = db.orders.length + 1;
        db.orders.push({ id, store_id: store.id, order_date: date, note: null, total: lines.reduce((s, l) => s + l.qty * l.price, 0), created_at: `${date} 10:00:00` });
        for (const l of lines)
          db.items.push({ id: db.items.length + 1, order_id: id, product_id: l.id, qty: l.qty, unit_price: l.price, discount_percent: 0, line_total: l.qty * l.price, promotion_id: null, is_upsell: 0 });
      }
      day += 7 + Math.floor(rand() * 3) - 1;
    }
  });
  return db;
}

const KEY = 'crm-preview-db-v1';
function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch { /* ไม่มี localStorage ก็ใช้ข้อมูลใหม่ */ }
  return seed();
}
// โหลดเมื่อถูกเรียกใช้ครั้งแรก (ฝั่งเบราว์เซอร์)
let _db: DB | null = null;
const getDb = () => (_db ??= load());
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(_db)); } catch { /* ignore */ } };

export function resetMockData() {
  _db = seed();
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

// ---------- endpoint จำลอง ----------
const delay = <T,>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120));
const fail = (msg: string) => new Promise<never>((_, rej) => setTimeout(() => rej(new Error(msg)), 120));

const productById = (id: number) => getDb().products.find((p) => p.id === id);
const promoById = (id: number | null) => PROMOTIONS.find((p) => p.id === id);

function orderWithItems(o: RawOrder): Order {
  const items: OrderItem[] = getDb().items
    .filter((i) => i.order_id === o.id)
    .map((i) => {
      const p = productById(i.product_id)!;
      return { ...i, product_name: p.name, unit: p.unit, promotion_name: promoById(i.promotion_id)?.name ?? null };
    });
  return { ...o, items };
}

function followupView(f: RawFollowup): Followup {
  const s = getDb().stores.find((x) => x.id === f.store_id)!;
  const o = getDb().orders.find((x) => x.id === f.order_id)!;
  const ap = f.added_product_id ? productById(f.added_product_id) : undefined;
  return {
    ...f,
    store_name: s.name, province: s.province, order_date: o.order_date,
    product_name: productById(f.product_id)!.name,
    promotion_name: promoById(f.promotion_id)?.name ?? null,
    added_product_name: ap?.name ?? null, added_unit: ap?.unit ?? null,
    reason_labels: f.reasons.map((r) => REASON_LABEL[r] ?? r),
    outcome_label: OUTCOME_LABEL[f.outcome],
  };
}

function analysis(storeId: number): AnalysisRow[] {
  const today = todayStr();
  const orderDate = new Map(getDb().orders.filter((o) => o.store_id === storeId).map((o) => [o.id, o.order_date]));
  const history = getDb().items.filter((i) => orderDate.has(i.order_id)).map((i) => ({ ...i, date: orderDate.get(i.order_id)! }));
  const rank: Record<ProductStatus, number> = { overdue: 0, long_ago: 1, never: 2, normal: 3 };
  const label: Record<ProductStatus, string> = { normal: 'ซื้อตามรอบปกติ', overdue: 'ไม่ได้ซื้อเกินรอบ', long_ago: 'ไม่ได้ซื้อนาน', never: 'ยังไม่เคยซื้อ (โอกาสขายใหม่)' };
  const suggested: Record<ProductStatus, string | null> = { overdue: 'COMEBACK5', long_ago: 'COMEBACK10', never: 'PACK5', normal: null };
  return getDb().products
    .map((p): AnalysisRow => {
      const rows = history.filter((h) => h.product_id === p.id);
      const dates = [...new Set(rows.map((r) => r.date))].sort();
      const last = dates.at(-1) ?? null;
      const daysSince = last ? daysBetween(last, today) : null;
      const avgCycleDays = dates.length >= 2 ? Math.round(daysBetween(dates[0], dates.at(-1)!) / (dates.length - 1)) : null;
      let status: ProductStatus = 'normal';
      if (!last) status = 'never';
      else if (daysSince! >= 60) status = 'long_ago';
      else if (dates.length === 1 && daysSince! >= 30) status = 'long_ago';
      else if (avgCycleDays !== null && daysSince! >= 14 && daysSince! > avgCycleDays * 1.5) status = 'overdue';
      return {
        productId: p.id, sku: p.sku, productName: p.name, shortName: p.short_name, category: p.category, unit: p.unit, price: p.price,
        lastPurchaseDate: last, daysSince, purchaseCount: dates.length, avgCycleDays,
        avgQty: rows.length ? Math.round((rows.reduce((s, r) => s + r.qty, 0) / rows.length) * 10) / 10 : null,
        status, statusLabel: label[status], suggestedPromotionCode: suggested[status],
      };
    })
    .sort((a, b) => rank[a.status] - rank[b.status] || (b.daysSince ?? 0) - (a.daysSince ?? 0));
}

function createOrder(body: CreateOrderBody) {
  if (!getDb().stores.some((s) => s.id === body.storeId)) return fail('ไม่พบร้านค้า');
  if (!body.items.length) return fail('ออเดอร์ต้องมีสินค้าอย่างน้อย 1 รายการ');
  const orderId = Math.max(0, ...getDb().orders.map((o) => o.id)) + 1;
  const now = new Date();
  const created = `${toDateStr(now)} ${now.toTimeString().slice(0, 8)}`;
  const items: RawItem[] = [];
  for (const it of body.items) {
    const p = productById(it.productId);
    if (!p) return fail('ไม่พบสินค้า');
    const promo = promoById(it.promotionId ?? null);
    if (promo && it.qty < promo.min_qty) return fail(`${promo.name} ต้องสั่งอย่างน้อย ${promo.min_qty} ${p.unit} (${p.name})`);
    const d = promo?.discount_percent ?? 0;
    items.push({
      id: getDb().items.length + items.length + 1, order_id: orderId, product_id: p.id, qty: it.qty, unit_price: p.price,
      discount_percent: d, line_total: Math.round(it.qty * p.price * (1 - d / 100) * 100) / 100,
      promotion_id: promo?.id ?? null, is_upsell: it.isUpsell ? 1 : 0,
    });
  }
  const order: RawOrder = {
    id: orderId, store_id: body.storeId, order_date: todayStr(), note: body.note?.trim() || null,
    total: Math.round(items.reduce((s, i) => s + i.line_total, 0) * 100) / 100, created_at: created,
  };
  getDb().orders.push(order);
  getDb().items.push(...items);
  for (const f of body.followups) {
    const ok = f.outcome === 'accepted';
    getDb().followups.push({
      id: getDb().followups.length + 1, order_id: orderId, store_id: body.storeId, product_id: f.productId,
      status_at_visit: f.statusAtVisit, days_since: f.daysSince, reasons: f.reasons, reason_note: f.reasonNote?.trim() || null,
      outcome: f.outcome, promotion_id: ok ? f.promotionId ?? null : null, added_product_id: ok ? f.addedProductId ?? null : null,
      added_qty: ok ? f.addedQty ?? null : null, created_at: created,
    });
  }
  save();
  const fs = getDb().followups.filter((f) => f.order_id === orderId).map(followupView);
  return delay({ ...orderWithItems(order), followups: fs });
}

export const mockApi = {
  stores: (q = '', province = '') => {
    const list = getDb().stores
      .filter((s) => !province || s.province === province)
      .filter((s) => !q || [s.name, s.code, s.owner, s.district].some((x) => x.includes(q)))
      .map((s) => {
        const os = getDb().orders.filter((o) => o.store_id === s.id);
        return { ...s, order_count: os.length, last_order_date: os.map((o) => o.order_date).sort().at(-1) ?? null };
      })
      .sort((a, b) => a.province.localeCompare(b.province, 'th') || a.code.localeCompare(b.code));
    return delay(list);
  },
  provinces: () => delay([...new Set(getDb().stores.map((s) => s.province))].sort((a, b) => a.localeCompare(b, 'th'))),
  storeOrders: (id: number) =>
    delay(
      getDb().orders
        .filter((o) => o.store_id === id)
        .sort((a, b) => b.order_date.localeCompare(a.order_date) || b.id - a.id)
        .slice(0, 20)
        .map(orderWithItems),
    ),
  analysis: (id: number) => delay(analysis(id)),
  products: () => delay(getDb().products),
  promotions: () => delay(PROMOTIONS),
  followups: (storeId?: number) =>
    delay(
      getDb().followups
        .filter((f) => !storeId || f.store_id === storeId)
        .sort((a, b) => b.id - a.id)
        .map(followupView),
    ),
  createOrder,
};
