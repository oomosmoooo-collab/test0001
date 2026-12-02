import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../db/database.service.js';
import { daysBetween, todayStr } from '../common/dates.js';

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

const STATUS_LABEL: Record<ProductStatus, string> = {
  normal: 'ซื้อตามรอบปกติ',
  overdue: 'ไม่ได้ซื้อเกินรอบ',
  long_ago: 'ไม่ได้ซื้อนาน',
  never: 'ยังไม่เคยซื้อ (โอกาสขายใหม่)',
};

/** เกณฑ์การแจ้งเตือน (ปรับได้ตามธุรกิจ) */
const LONG_AGO_DAYS = 60; // ไม่ได้ซื้อตั้งแต่ 60 วันขึ้นไป = ไม่ได้ซื้อนาน
const SINGLE_PURCHASE_DAYS = 30; // เคยซื้อครั้งเดียวและผ่านไป 30 วันแล้ว = ไม่ได้ซื้อนาน
const OVERDUE_FACTOR = 1.5; // เลยรอบการซื้อปกติเกิน 1.5 เท่า = ไม่ได้ซื้อเกินรอบ
const MIN_OVERDUE_DAYS = 14;

@Injectable()
export class StoresService {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  list(q?: string, province?: string) {
    const where: string[] = [];
    const params: Record<string, string> = {};
    if (q) {
      where.push('(s.name LIKE @q OR s.code LIKE @q OR s.owner LIKE @q OR s.district LIKE @q)');
      params.q = `%${q}%`;
    }
    if (province) {
      where.push('s.province = @province');
      params.province = province;
    }
    return this.db
      .prepare(
        `SELECT s.*, MAX(o.order_date) AS last_order_date, COUNT(o.id) AS order_count
         FROM stores s LEFT JOIN orders o ON o.store_id = s.id
         ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         GROUP BY s.id ORDER BY s.province, s.code`,
      )
      .all(params);
  }

  provinces() {
    return (this.db.prepare('SELECT DISTINCT province FROM stores ORDER BY province').all() as { province: string }[]).map(
      (r) => r.province,
    );
  }

  get(id: number) {
    const store = this.db.prepare('SELECT * FROM stores WHERE id = ?').get(id);
    if (!store) throw new NotFoundException('ไม่พบร้านค้า');
    return store;
  }

  /** ขั้นตอนที่ 1: ประวัติการซื้อ */
  orders(id: number, limit = 20) {
    this.get(id);
    const orders = this.db
      .prepare('SELECT * FROM orders WHERE store_id = ? ORDER BY order_date DESC, id DESC LIMIT ?')
      .all(id, limit) as { id: number }[];
    const items = this.db.prepare(
      `SELECT oi.*, p.name AS product_name, p.short_name, p.unit, pr.name AS promotion_name
       FROM order_items oi JOIN products p ON p.id = oi.product_id
       LEFT JOIN promotions pr ON pr.id = oi.promotion_id
       WHERE oi.order_id = ? ORDER BY oi.id`,
    );
    return orders.map((o) => ({ ...o, items: items.all(o.id) }));
  }

  /** ขั้นตอนที่ 3: วิเคราะห์ประวัติ และแจ้งสินค้าที่ไม่ได้ซื้อ */
  analysis(id: number): AnalysisRow[] {
    this.get(id);
    const today = todayStr();
    const products = this.db.prepare('SELECT * FROM products ORDER BY id').all() as any[];
    const history = this.db
      .prepare(
        `SELECT oi.product_id, o.order_date, oi.qty FROM order_items oi
         JOIN orders o ON o.id = oi.order_id WHERE o.store_id = ? ORDER BY o.order_date`,
      )
      .all(id) as { product_id: number; order_date: string; qty: number }[];

    const order: Record<ProductStatus, number> = { overdue: 0, long_ago: 1, never: 2, normal: 3 };

    return products
      .map((p): AnalysisRow => {
        const rows = history.filter((h) => h.product_id === p.id);
        const dates = [...new Set(rows.map((r) => r.order_date))].sort();
        const last = dates.at(-1) ?? null;
        const daysSince = last ? daysBetween(last, today) : null;
        let avgCycleDays: number | null = null;
        if (dates.length >= 2) {
          avgCycleDays = Math.round(daysBetween(dates[0], dates.at(-1)!) / (dates.length - 1));
        }

        let status: ProductStatus = 'normal';
        if (!last) status = 'never';
        else if (daysSince! >= LONG_AGO_DAYS) status = 'long_ago';
        else if (dates.length === 1 && daysSince! >= SINGLE_PURCHASE_DAYS) status = 'long_ago';
        else if (
          avgCycleDays !== null &&
          daysSince! >= MIN_OVERDUE_DAYS &&
          daysSince! > avgCycleDays * OVERDUE_FACTOR
        )
          status = 'overdue';

        const suggested: Record<ProductStatus, string | null> = {
          overdue: 'COMEBACK5',
          long_ago: 'COMEBACK10',
          never: 'PACK5',
          normal: null,
        };

        return {
          productId: p.id,
          sku: p.sku,
          productName: p.name,
          shortName: p.short_name,
          category: p.category,
          unit: p.unit,
          price: p.price,
          lastPurchaseDate: last,
          daysSince,
          purchaseCount: dates.length,
          avgCycleDays,
          avgQty: rows.length ? Math.round((rows.reduce((s, r) => s + r.qty, 0) / rows.length) * 10) / 10 : null,
          status,
          statusLabel: STATUS_LABEL[status],
          suggestedPromotionCode: suggested[status],
        };
      })
      .sort((a, b) => order[a.status] - order[b.status] || (b.daysSince ?? 0) - (a.daysSince ?? 0));
  }
}
