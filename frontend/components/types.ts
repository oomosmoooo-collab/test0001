import type { Outcome } from '@/lib/api';

/** รายการสินค้าในออเดอร์รอบนี้ (ขั้นตอนที่ 2) */
export type Cart = Record<number, number>; // productId -> qty

/** ข้อมูลการสอบถาม/เสนอขายต่อสินค้า (ขั้นตอนที่ 3-4) */
export interface OfferState {
  selected: boolean; // เลือกไว้เพื่อสอบถาม/เสนอขาย
  reasons: string[];
  reasonNote: string;
  outcome: Outcome | null; // null = ยังไม่ได้ตัดสินใจ
  promotionId: number | null;
  offerProductId: number | null; // สินค้าที่เพิ่มจริง (ใช้เมื่อเป็นสินค้าทดแทน/ขนาดอื่น)
  qty: number;
}
