'use client';

import { baht, PROMO_TYPE_LABEL, REASONS, STATUS_STYLE, type AnalysisRow, type Product, type Promotion } from '@/lib/api';
import type { OfferState } from './types';

interface Props {
  rows: AnalysisRow[];
  products: Product[];
  promotions: Promotion[];
  offers: Record<number, OfferState>;
  updateOffer: (productId: number, patch: Partial<OfferState>) => void;
  onBack: () => void;
  onNext: () => void;
}

export default function Step4Offer({ rows, products, promotions, offers, updateOffer, onBack, onNext }: Props) {
  const selected = rows.filter((r) => offers[r.productId]?.selected);
  const pending = selected.filter((r) => !offers[r.productId].outcome).length;
  const invalid = selected.some((r) => {
    const o = offers[r.productId];
    if (o.outcome !== 'accepted') return false;
    const promo = promotions.find((p) => p.id === o.promotionId);
    return !(o.qty > 0) || (promo && o.qty < promo.min_qty);
  });

  return (
    <div className="card">
      <h2>4. เสนอสินค้าเพิ่มเติมให้ลูกค้า?</h2>
      <p className="muted small" style={{ marginTop: -6 }}>
        <strong>ใช่</strong> (ลูกค้าสนใจ) → เพิ่มสินค้าในออเดอร์พร้อมโปรโมชั่น · <strong>ไม่ใช่</strong> (ไม่สนใจ / มีสต็อกแล้ว) → ข้ามไปขั้นตอนที่ 5
      </p>

      {!selected.length && (
        <div className="empty">
          ไม่มีสินค้าที่เลือกไว้เพื่อเสนอขาย — กด &quot;ถัดไป&quot; เพื่อยืนยันออเดอร์ได้เลย
        </div>
      )}

      {selected.map((r) => {
        const o = offers[r.productId];
        const promo = promotions.find((p) => p.id === o.promotionId) ?? null;
        const isSub = promo?.type === 'substitute';
        const target = products.find((p) => p.id === (isSub ? o.offerProductId : r.productId))!;
        const discount = promo?.discount_percent ?? 0;
        const lineTotal = target ? o.qty * target.price * (1 - discount / 100) : 0;
        const st = STATUS_STYLE[r.status];
        const tooFew = promo && o.qty < promo.min_qty;
        const substitutes = products
          .filter((p) => p.id !== r.productId)
          .sort((a, b) => Number(b.category === r.category) - Number(a.category === r.category));

        return (
          <div key={r.productId} className={`offer ${o.outcome === 'accepted' ? 'yes' : o.outcome ? 'no' : ''}`}>
            <div className="spread">
              <div>
                <strong>{r.productName}</strong> <span className={st.className}>{st.label}</span>
                <div className="small muted">
                  {r.daysSince !== null ? `ไม่ได้ซื้อมา ${r.daysSince} วัน` : 'ยังไม่เคยซื้อ'}
                  {o.reasons.length > 0 && ' · สาเหตุ: ' + o.reasons.map((k) => REASONS.find((x) => x.key === k)?.label ?? k).join(', ')}
                </div>
              </div>
              <div className="row">
                <button
                  className={`btn choice ${o.outcome === 'accepted' ? 'on-yes' : ''}`}
                  onClick={() => updateOffer(r.productId, { outcome: 'accepted' })}
                >
                  ✓ ใช่ ลูกค้าสนใจ
                </button>
                <button
                  className={`btn choice ${o.outcome === 'not_interested' ? 'on-no' : ''}`}
                  onClick={() => updateOffer(r.productId, { outcome: 'not_interested' })}
                >
                  ไม่สนใจ
                </button>
                <button
                  className={`btn choice ${o.outcome === 'has_stock' ? 'on-no' : ''}`}
                  onClick={() => updateOffer(r.productId, { outcome: 'has_stock' })}
                >
                  มีสต็อกแล้ว
                </button>
              </div>
            </div>

            {o.outcome === 'accepted' && (
              <div className="row" style={{ marginTop: 12, alignItems: 'flex-end' }}>
                <label className="small">
                  โปรโมชั่นที่เสนอ
                  <br />
                  <select
                    value={o.promotionId ?? ''}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : null;
                      const p = promotions.find((x) => x.id === id);
                      updateOffer(r.productId, {
                        promotionId: id,
                        qty: p ? Math.max(o.qty, p.min_qty) : o.qty,
                        offerProductId: p?.type === 'substitute' ? substitutes[0]?.id ?? r.productId : r.productId,
                      });
                    }}
                  >
                    <option value="">ไม่ใช้โปรโมชั่น</option>
                    {(['comeback', 'pack', 'substitute'] as const).map((t) => (
                      <optgroup key={t} label={PROMO_TYPE_LABEL[t]}>
                        {promotions
                          .filter((p) => p.type === t)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                              {p.code === r.suggestedPromotionCode ? ' (แนะนำ)' : ''}
                            </option>
                          ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                {isSub && (
                  <label className="small">
                    สินค้าทดแทน / ขนาดอื่น
                    <br />
                    <select
                      value={o.offerProductId ?? ''}
                      onChange={(e) => updateOffer(r.productId, { offerProductId: Number(e.target.value) })}
                    >
                      {substitutes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="small">
                  จำนวน ({target?.unit})
                  <br />
                  <input
                    type="number"
                    min={1}
                    value={o.qty || ''}
                    onChange={(e) => updateOffer(r.productId, { qty: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                  />
                </label>
                <div className="small" style={{ paddingBottom: 8 }}>
                  {target && (
                    <>
                      {o.qty} × {baht(target.price)}
                      {discount ? ` − ${discount}%` : ''} = <strong>{baht(lineTotal)}</strong>
                    </>
                  )}
                </div>
                {promo && <div className="small muted" style={{ width: '100%' }}>{promo.description}</div>}
                {tooFew && (
                  <div className="small" style={{ color: 'var(--red)', width: '100%' }}>
                    โปรนี้ต้องสั่งอย่างน้อย {promo!.min_qty} {target?.unit}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      <div className="card purple" style={{ marginTop: 16, marginBottom: 0 }}>
        <h3>📣 ตัวอย่างโปรโมชั่นที่เสนอได้</h3>
        <ul className="small" style={{ margin: 0, paddingLeft: 20 }}>
          <li>ส่วนลดพิเศษสำหรับการกลับมาซื้อ</li>
          <li>โปรซื้อเป็นแพ็ค/จำนวนมาก</li>
          <li>แนะนำสินค้าทดแทนหรือขนาดที่เหมาะสม</li>
        </ul>
      </div>

      <div className="actions">
        <button className="btn secondary" onClick={onBack}>
          ← กลับ
        </button>
        <button className="btn" onClick={onNext} disabled={pending > 0 || invalid}>
          {pending > 0 ? `ยังไม่ได้ตอบ ${pending} รายการ` : 'ถัดไป: ยืนยันออเดอร์ →'}
        </button>
      </div>
    </div>
  );
}
