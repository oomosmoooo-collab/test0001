'use client';

import { useEffect, useState } from 'react';
import { api, STATUS_STYLE, thDate, type Followup, type Store } from '@/lib/api';

export default function FollowupsPage() {
  const [rows, setRows] = useState<Followup[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.stores().then(setStores).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    api
      .followups(storeId ? Number(storeId) : undefined)
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [storeId]);

  const n = (o: Followup['outcome']) => rows.filter((r) => r.outcome === o).length;
  const reasonCount: Record<string, number> = {};
  rows.forEach((r) => r.reason_labels.forEach((l) => (reasonCount[l] = (reasonCount[l] ?? 0) + 1)));

  return (
    <>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <div className="spread">
          <div>
            <h2 style={{ margin: 0 }}>ติดตามผลการเสนอขาย</h2>
            <div className="muted small">สาเหตุที่ลูกค้าไม่ได้ซื้อ และโปรโมชั่นที่เสนอ — ใช้วางแผนการขายครั้งถัดไป</div>
          </div>
          <select value={storeId} onChange={(e) => setStoreId(e.target.value)}>
            <option value="">ทุกร้านค้า</option>
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.province})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="small muted">เสนอขายทั้งหมด</div>
          <div className="v">{rows.length}</div>
        </div>
        <div className="stat">
          <div className="small muted">ลูกค้าสนใจ (ขายเพิ่มได้)</div>
          <div className="v" style={{ color: 'var(--green)' }}>{n('accepted')}</div>
        </div>
        <div className="stat">
          <div className="small muted">ไม่สนใจ</div>
          <div className="v" style={{ color: 'var(--red)' }}>{n('not_interested')}</div>
        </div>
        <div className="stat">
          <div className="small muted">มีสต็อกแล้ว</div>
          <div className="v" style={{ color: 'var(--muted)' }}>{n('has_stock')}</div>
        </div>
        <div className="stat">
          <div className="small muted">สาเหตุที่พบบ่อย</div>
          <div className="small">
            {Object.entries(reasonCount)
              .sort((a, b) => b[1] - a[1])
              .map(([k, v]) => `${k} (${v})`)
              .join(', ') || '–'}
          </div>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>วันที่</th>
              <th>ร้านค้า</th>
              <th>สินค้า</th>
              <th>สถานะตอนเสนอ</th>
              <th>สาเหตุที่ไม่ได้ซื้อ</th>
              <th>ผล</th>
              <th>โปรโมชั่น / สินค้าที่เพิ่ม</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const st = STATUS_STYLE[r.status_at_visit];
              return (
                <tr key={r.id}>
                  <td className="small">
                    {thDate(r.order_date)}
                    <div className="muted">ออเดอร์ #{r.order_id}</div>
                  </td>
                  <td>
                    {r.store_name}
                    <div className="small muted">{r.province}</div>
                  </td>
                  <td>{r.product_name}</td>
                  <td>
                    <span className={st?.className ?? 'badge gray'}>{st?.label ?? r.status_at_visit}</span>
                    {r.days_since !== null && <div className="small muted">{r.days_since} วัน</div>}
                  </td>
                  <td className="small">
                    {r.reason_labels.join(', ') || '–'}
                    {r.reason_note && <div className="muted">{r.reason_note}</div>}
                  </td>
                  <td>
                    <span className={r.outcome === 'accepted' ? 'badge green' : r.outcome === 'has_stock' ? 'badge gray' : 'badge red'}>
                      {r.outcome_label}
                    </span>
                  </td>
                  <td className="small">
                    {r.outcome === 'accepted' ? (
                      <>
                        {r.promotion_name ?? 'ไม่ใช้โปรโมชั่น'}
                        {r.added_product_name && (
                          <div className="muted">
                            {r.added_product_name} × {r.added_qty} {r.added_unit}
                          </div>
                        )}
                      </>
                    ) : (
                      '–'
                    )}
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={7} className="empty">
                  ยังไม่มีผลการเสนอขาย — ลองรับออเดอร์และเสนอสินค้าในหน้า &quot;รับออเดอร์&quot;
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
