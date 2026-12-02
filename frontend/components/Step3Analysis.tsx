'use client';

import { useState } from 'react';
import { REASONS, STATUS_STYLE, thDate, type AnalysisRow } from '@/lib/api';
import type { Cart, OfferState } from './types';

interface Props {
  rows: AnalysisRow[];
  cart: Cart;
  offers: Record<number, OfferState>;
  updateOffer: (productId: number, patch: Partial<OfferState>) => void;
  onBack: () => void;
  onNext: () => void;
}

export default function Step3Analysis({ rows, cart, offers, updateOffer, onBack, onNext }: Props) {
  const [showNormal, setShowNormal] = useState(false);
  const flagged = rows.filter((r) => r.status !== 'normal');
  const visible = showNormal ? rows : flagged;
  const count = (s: AnalysisRow['status']) => rows.filter((r) => r.status === s).length;
  const selectedCount = Object.values(offers).filter((o) => o.selected).length;

  const toggleReason = (productId: number, key: string) => {
    const cur = offers[productId]?.reasons ?? [];
    updateOffer(productId, { reasons: cur.includes(key) ? cur.filter((r) => r !== key) : [...cur, key] });
  };

  return (
    <div className="card">
      <h2>3. วิเคราะห์ประวัติและแจ้งสินค้าที่ไม่ได้ซื้อ</h2>

      <div className="stats">
        <div className="stat">
          <div className="small muted">ไม่ได้ซื้อเกินรอบ</div>
          <div className="v" style={{ color: 'var(--red)' }}>{count('overdue')}</div>
        </div>
        <div className="stat">
          <div className="small muted">ไม่ได้ซื้อนาน (60 วัน+)</div>
          <div className="v" style={{ color: 'var(--orange)' }}>{count('long_ago')}</div>
        </div>
        <div className="stat">
          <div className="small muted">ยังไม่เคยซื้อ (โอกาสขายใหม่)</div>
          <div className="v" style={{ color: 'var(--blue)' }}>{count('never')}</div>
        </div>
        <div className="stat">
          <div className="small muted">ซื้อตามรอบปกติ</div>
          <div className="v" style={{ color: 'var(--green)' }}>{count('normal')}</div>
        </div>
      </div>

      <div className="spread" style={{ marginBottom: 8 }}>
        <span className="small muted">
          ติ๊ก &quot;สอบถาม/เสนอ&quot; สินค้าที่จะคุยกับลูกค้า แล้วเลือกสาเหตุที่ลูกค้าไม่ได้ซื้อ
        </span>
        <label className="small row" style={{ gap: 6 }}>
          <input type="checkbox" checked={showNormal} onChange={(e) => setShowNormal(e.target.checked)} />
          แสดงสินค้าที่ซื้อตามรอบด้วย
        </label>
      </div>

      <table>
        <thead>
          <tr>
            <th style={{ width: 40 }}>เสนอ</th>
            <th>สินค้า</th>
            <th>ซื้อครั้งล่าสุด</th>
            <th className="num">ห่างจากล่าสุด</th>
            <th>สถานะ</th>
            <th>สาเหตุที่ไม่ได้ซื้อ (สอบถามลูกค้า)</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((r) => {
            const inCart = !!cart[r.productId];
            const offer = offers[r.productId];
            const st = STATUS_STYLE[r.status];
            const canOffer = r.status !== 'normal' && !inCart;
            return (
              <tr key={r.productId} className={canOffer ? '' : 'muted-row'}>
                <td>
                  {canOffer && (
                    <input
                      type="checkbox"
                      checked={!!offer?.selected}
                      onChange={(e) => updateOffer(r.productId, { selected: e.target.checked })}
                      aria-label="สอบถาม/เสนอขาย"
                    />
                  )}
                </td>
                <td>
                  <strong>{r.productName}</strong>
                  <div className="small muted">
                    {r.purchaseCount ? `ซื้อแล้ว ${r.purchaseCount} ครั้ง` : 'ไม่เคยซื้อ'}
                    {r.avgCycleDays ? ` · รอบปกติทุก ~${r.avgCycleDays} วัน` : ''}
                    {r.avgQty ? ` · เฉลี่ย ${r.avgQty} ${r.unit}/ครั้ง` : ''}
                  </div>
                  {inCart && <span className="badge green">อยู่ในออเดอร์รอบนี้แล้ว</span>}
                </td>
                <td>{thDate(r.lastPurchaseDate)}</td>
                <td className="num">
                  {r.daysSince !== null ? <span className={st.className}>{r.daysSince} วัน</span> : <span className="badge blue">ยังไม่เคยซื้อ</span>}
                </td>
                <td>
                  <span className={st.className}>{st.label}</span>
                </td>
                <td>
                  {canOffer && offer?.selected ? (
                    <>
                      <div className="checks">
                        {REASONS.map((x) => (
                          <label key={x.key}>
                            <input
                              type="checkbox"
                              checked={offer.reasons.includes(x.key)}
                              onChange={() => toggleReason(r.productId, x.key)}
                            />
                            {x.label}
                          </label>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                        value={offer.reasonNote}
                        onChange={(e) => updateOffer(r.productId, { reasonNote: e.target.value })}
                        style={{ width: '100%', marginTop: 6 }}
                      />
                    </>
                  ) : (
                    <span className="small muted">–</span>
                  )}
                </td>
              </tr>
            );
          })}
          {!visible.length && (
            <tr>
              <td colSpan={6} className="empty">
                ร้านนี้ซื้อสินค้าครบตามรอบทุกตัว 🎉
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="actions">
        <button className="btn secondary" onClick={onBack}>
          ← กลับ
        </button>
        <button className="btn" onClick={onNext}>
          ถัดไป: เสนอสินค้าเพิ่ม ({selectedCount} รายการ) →
        </button>
      </div>
    </div>
  );
}
