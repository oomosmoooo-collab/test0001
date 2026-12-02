import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../db/database.service.js';
import { todayStr } from '../common/dates.js';

export const REASONS: Record<string, string> = {
  price: 'ราคา',
  stock_left: 'สต็อกเหลือ',
  slow_sales: 'ขายได้ช้าลง',
  needs_changed: 'ความต้องการเปลี่ยนไป',
};

export const OUTCOMES: Record<string, string> = {
  accepted: 'สนใจ — เพิ่มในออเดอร์',
  not_interested: 'ไม่สนใจ',
  has_stock: 'มีสต็อกแล้ว',
};

export interface OrderItemInput {
  productId: number;
  qty: number;
  promotionId?: number | null;
  isUpsell?: boolean;
}

export interface FollowupInput {
  productId: number;
  statusAtVisit: string;
  daysSince?: number | null;
  reasons?: string[];
  reasonNote?: string;
  outcome: 'accepted' | 'not_interested' | 'has_stock';
  promotionId?: number | null;
  addedProductId?: number | null;
  addedQty?: number | null;
}

export interface CreateOrderInput {
  storeId: number;
  note?: string;
  items: OrderItemInput[];
  followups?: FollowupInput[];
}

@Injectable()
export class OrdersService {
  constructor(private readonly database: DatabaseService) {}

  private get db() {
    return this.database.db;
  }

  /** ขั้นตอนที่ 5: ยืนยันออเดอร์ และบันทึกผล (สาเหตุที่ไม่ซื้อ / โปรโมชั่นที่เสนอ) */
  create(input: CreateOrderInput) {
    const storeId = Number(input?.storeId);
    if (!this.db.prepare('SELECT 1 FROM stores WHERE id = ?').get(storeId)) {
      throw new BadRequestException('ไม่พบร้านค้า');
    }
    const items = Array.isArray(input.items) ? input.items : [];
    const followups = Array.isArray(input.followups) ? input.followups : [];
    if (!items.length) throw new BadRequestException('ออเดอร์ต้องมีสินค้าอย่างน้อย 1 รายการ');

    const productStmt = this.db.prepare('SELECT * FROM products WHERE id = ?');
    const promoStmt = this.db.prepare('SELECT * FROM promotions WHERE id = ?');

    const lines = items.map((it) => {
      const product = productStmt.get(Number(it.productId)) as any;
      if (!product) throw new BadRequestException(`ไม่พบสินค้า id ${it.productId}`);
      const qty = Math.floor(Number(it.qty));
      if (!(qty > 0)) throw new BadRequestException(`จำนวนของ ${product.name} ต้องมากกว่า 0`);
      let discount = 0;
      let promotionId: number | null = null;
      if (it.promotionId) {
        const promo = promoStmt.get(Number(it.promotionId)) as any;
        if (!promo) throw new BadRequestException('ไม่พบโปรโมชั่น');
        if (qty < promo.min_qty) {
          throw new BadRequestException(`${promo.name} ต้องสั่งอย่างน้อย ${promo.min_qty} ${product.unit} (${product.name})`);
        }
        discount = promo.discount_percent;
        promotionId = promo.id;
      }
      const lineTotal = Math.round(qty * product.price * (1 - discount / 100) * 100) / 100;
      return { productId: product.id, qty, price: product.price, discount, lineTotal, promotionId, isUpsell: it.isUpsell ? 1 : 0 };
    });

    for (const f of followups) {
      if (!productStmt.get(Number(f.productId))) throw new BadRequestException('ไม่พบสินค้าในผลการเสนอขาย');
      if (!OUTCOMES[f.outcome]) throw new BadRequestException('ผลการเสนอขายไม่ถูกต้อง');
      for (const r of f.reasons ?? []) if (!REASONS[r]) throw new BadRequestException(`สาเหตุไม่ถูกต้อง: ${r}`);
    }

    const total = Math.round(lines.reduce((s, l) => s + l.lineTotal, 0) * 100) / 100;

    const orderId = this.db.transaction(() => {
      const id = Number(
        this.db
          .prepare('INSERT INTO orders (store_id, order_date, note, total) VALUES (?,?,?,?)')
          .run(storeId, todayStr(), input.note?.trim() || null, total).lastInsertRowid,
      );
      const insItem = this.db.prepare(
        `INSERT INTO order_items (order_id, product_id, qty, unit_price, discount_percent, line_total, promotion_id, is_upsell)
         VALUES (?,?,?,?,?,?,?,?)`,
      );
      for (const l of lines) insItem.run(id, l.productId, l.qty, l.price, l.discount, l.lineTotal, l.promotionId, l.isUpsell);

      const insF = this.db.prepare(
        `INSERT INTO followups (order_id, store_id, product_id, status_at_visit, days_since, reasons, reason_note,
           outcome, promotion_id, added_product_id, added_qty)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      );
      for (const f of followups) {
        insF.run(
          id,
          storeId,
          Number(f.productId),
          String(f.statusAtVisit ?? ''),
          f.daysSince ?? null,
          JSON.stringify(f.reasons ?? []),
          f.reasonNote?.trim() || null,
          f.outcome,
          f.outcome === 'accepted' && f.promotionId ? Number(f.promotionId) : null,
          f.outcome === 'accepted' && f.addedProductId ? Number(f.addedProductId) : null,
          f.outcome === 'accepted' && f.addedQty ? Number(f.addedQty) : null,
        );
      }
      return id;
    })();

    return this.get(orderId);
  }

  get(id: number) {
    const order = this.db
      .prepare('SELECT o.*, s.name AS store_name, s.province FROM orders o JOIN stores s ON s.id = o.store_id WHERE o.id = ?')
      .get(id);
    if (!order) throw new NotFoundException('ไม่พบออเดอร์');
    const items = this.db
      .prepare(
        `SELECT oi.*, p.name AS product_name, p.unit, pr.name AS promotion_name
         FROM order_items oi JOIN products p ON p.id = oi.product_id
         LEFT JOIN promotions pr ON pr.id = oi.promotion_id WHERE oi.order_id = ? ORDER BY oi.id`,
      )
      .all(id);
    const followups = this.followups({ orderId: id });
    return { ...order, items, followups };
  }

  /** รายการผลการเสนอขาย สำหรับติดตามผลในการขายครั้งถัดไป */
  followups(filter: { storeId?: number; orderId?: number }) {
    const where: string[] = [];
    const params: Record<string, number> = {};
    if (filter.storeId) {
      where.push('f.store_id = @storeId');
      params.storeId = filter.storeId;
    }
    if (filter.orderId) {
      where.push('f.order_id = @orderId');
      params.orderId = filter.orderId;
    }
    const rows = this.db
      .prepare(
        `SELECT f.*, s.name AS store_name, s.province, o.order_date, p.name AS product_name,
                pr.name AS promotion_name, ap.name AS added_product_name, ap.unit AS added_unit
         FROM followups f
         JOIN stores s ON s.id = f.store_id
         JOIN orders o ON o.id = f.order_id
         JOIN products p ON p.id = f.product_id
         LEFT JOIN promotions pr ON pr.id = f.promotion_id
         LEFT JOIN products ap ON ap.id = f.added_product_id
         ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
         ORDER BY f.created_at DESC, f.id DESC LIMIT 200`,
      )
      .all(params) as any[];
    return rows.map((r) => {
      const reasons: string[] = JSON.parse(r.reasons || '[]');
      return {
        ...r,
        reasons,
        reason_labels: reasons.map((x) => REASONS[x] ?? x),
        outcome_label: OUTCOMES[r.outcome] ?? r.outcome,
      };
    });
  }
}
