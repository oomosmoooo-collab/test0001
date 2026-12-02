'use client';

import { baht, REASONS, STATUS_STYLE, type AnalysisRow, type Product, type Promotion, type Store } from '@/lib/api';
import type { OfferState } from './types';

export interface FinalLine {
  productId: number;
  qty: number;
  promotionId: number | null;
  isUpsell: boolean;
}

interface Props {
  store: Store;
  lines: FinalLine[];
  rows: AnalysisRow[];
  offers: Record<number, OfferState>;
  products: Product[];
  promotions: Promotion[];
  note: string;
  setNote: (n: string) => void;
  saving: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export default function Step5Confirm(props: Props) {
  const { store, lines, rows, offers, products, promotions, note, setNote, saving, onBack, onConfirm } = props;
  const pById = (id: number | null) => products.find((p) => p.id === id);
  const promoById = (id: number | null) => promotions.find((p) => p.id === id);

  const priced = lines.map((l) => {
    const p = pById(l.productId)!;
    const promo = promoById(l.promotionId);
    const d = promo?.discount_percent ?? 0;
    return { ...l, p, promo, d, gross: l.qty * p.price, total: l.qty * p.price * (1 - d / 100) };
  });
  const gross = priced.reduce((s, l) => s + l.gross, 0);
  const total = priced.reduce((s, l) => s + l.total, 0);
  const selected = rows.filter((r) => offers[r.productId]?.selected && offers[r.productId].outcome);

  return (
    <div className="card">
      <h2>5. ยืนยันออเดอร์และบันทึกผล</h2>
      <div className="muted" style={{ marginBottom: 12 }}>
        ร้าน: <strong style={{ color: 'var(--text)' }}>{store.name}</strong> ({store.district}, จ.{store.province})
      </div>

      <h3>รายการสินค้าในออเดอร์</h3>
      <table>
        <thead>
          <tr>
            <th>สินค้า</th>
            <th className="num">จำนวน</th>
            <th className="num">ราคา/หน่วย</th>
            <th>โปรโมชั่น</th>
            <th className="num">ยอดรวม</th>
          </tr>
        </thead>
        <tbody>
          {priced.map((l, i) => (
            <tr key={i}>
              <td>
                {l.p.name} {l.isUpsell && <span className="badge green">เสนอเพิ่ม</span>}
              </td>
              <td className="num">
                {l.qty} {l.p.unit}
              </td>
              <td className="num">{baht(l.p.price)}</td>
              <td>{l.promo ? <span className="badge purple">{l.promo.name}</span> : <span className="muted">–</span>}</td>
              <td className="num">
                {l.d > 0 && <div className="small muted" style={{ textDecoration: 'line-through' }}>{baht(l.gross)}</div>}
                {baht(l.total)}
              </td>
            </tr>
          ))}
          {!priced.length && (
            <tr>
              <td colSpan={5} className="empty">
                ยังไม่มีสินค้าในออเดอร์ — กลับไปขั้นตอนที่ 2 เพื่อเพิ่มสินค้า
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          {gross !== total && (
            <tr>
              <td colSpan={4} className="num muted">ส่วนลดโปรโมชั่น</td>
              <td className="num" style={{ color: 'var(--red)' }}>−{baht(gross - total)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={4} className="num">ยอดสุทธิ</td>
            <td className="num">{baht(total)}</td>
          </tr>
        </tfoot>
      </table>

      <h3 style={{ marginTop: 20 }}>ผลการเสนอขาย (บันทึกเพื่อติดตามครั้งถัดไป)</h3>
      {selected.length ? (
        <table>
          <thead>
            <tr>
              <th>สินค้า</th>
              <th>สถานะ</th>
              <th>สาเหตุที่ไม่ได้ซื้อ</th>
              <th>ผล</th>
              <th>โปรโมชั่นที่เสนอ</th>
            </tr>
          </thead>
          <tbody>
            {selected.map((r) => {
              const o = offers[r.productId];
              const st = STATUS_STYLE[r.status];
              const promo = promoById(o.promotionId);
              return (
                <tr key={r.productId}>
                  <td>{r.productName}</td>
                  <td>
                    <span className={st.className}>{st.label}</span>
                  </td>
                  <td className="small">
                    {o.reasons.map((k) => REASONS.find((x) => x.key === k)?.label).join(', ') || '–'}
                    {o.reasonNote && <div className="muted">{o.reasonNote}</div>}
                  </td>
                  <td>
                    {o.outcome === 'accepted' ? (
                      <span className="badge green">สนใจ เพิ่มในออเดอร์</span>
                    ) : o.outcome === 'has_stock' ? (
                      <span className="badge gray">มีสต็อกแล้ว</span>
                    ) : (
                      <span className="badge red">ไม่สนใจ</span>
                    )}
                  </td>
                  <td className="small">
                    {o.outcome === 'accepted' ? (
                      <>
                        {promo?.name ?? 'ไม่ใช้โปรโมชั่น'}
                        {promo?.type === 'substitute' && <div className="muted">→ {pById(o.offerProductId)?.name}</div>}
                      </>
                    ) : (
                      '–'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <div className="muted small">ไม่มีการเสนอขายเพิ่มในรอบนี้</div>
      )}

      <label style={{ display: 'block', marginTop: 16 }}>
        หมายเหตุออเดอร์
        <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ส่งของวันพฤหัส, ลูกค้าขอใบกำกับภาษี" />
      </label>

      <div className="actions">
        <button className="btn secondary" onClick={onBack} disabled={saving}>
          ← กลับ
        </button>
        <button className="btn green" onClick={onConfirm} disabled={saving || !priced.length}>
          {saving ? 'กำลังบันทึก…' : '✓ ยืนยันออเดอร์และบันทึกผล'}
        </button>
      </div>
    </div>
  );
}
