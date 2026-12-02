'use client';

import { useEffect, useState } from 'react';
import { api, baht, thDate, STATUS_STYLE, type Followup, type Order, type Store } from '@/lib/api';

interface Props {
  store: Store | null;
  onSelect: (s: Store) => void;
  history: Order[];
  pastFollowups: Followup[];
  onNext: () => void;
}

export default function Step1Store({ store, onSelect, history, pastFollowups, onNext }: Props) {
  const [stores, setStores] = useState<Store[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [province, setProvince] = useState('');
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    api.provinces().then(setProvinces).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .stores(q, province)
        .then((s) => {
          setStores(s);
          setError('');
        })
        .catch((e) => setError(e.message));
    }, 200);
    return () => clearTimeout(t);
  }, [q, province]);

  const shown = showAll ? history : history.slice(0, 5);

  return (
    <>
      {error && <div className="error">{error}</div>}
      <div className="grid-2">
        <div className="card">
          <h2>1. เลือกร้านค้า</h2>
          <div className="stack" style={{ marginBottom: 10 }}>
            <input type="search" placeholder="ค้นหาชื่อร้าน / รหัส / อำเภอ" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: '100%' }} />
            <select value={province} onChange={(e) => setProvince(e.target.value)} style={{ width: '100%' }}>
              <option value="">ทุกจังหวัด</option>
              {provinces.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="store-list">
            {stores.map((s) => (
              <button key={s.id} className={`store-item ${store?.id === s.id ? 'selected' : ''}`} onClick={() => onSelect(s)}>
                <div className="name">{s.name}</div>
                <div className="small muted">
                  {s.code} · {s.district}, {s.province}
                </div>
                <div className="small muted">สั่งล่าสุด {thDate(s.last_order_date)}</div>
              </button>
            ))}
            {!stores.length && !error && <div className="empty">ไม่พบร้านค้า</div>}
          </div>
        </div>

        <div>
          {!store ? (
            <div className="card empty">เลือกร้านค้าทางซ้ายเพื่อดูประวัติการซื้อ</div>
          ) : (
            <>
              <div className="card soft">
                <div className="spread">
                  <div>
                    <h1>{store.name}</h1>
                    <div className="muted">
                      {store.code} · {store.store_type} · {store.district}, จ.{store.province}
                    </div>
                    <div className="muted">
                      เจ้าของ: {store.owner} · โทร {store.phone}
                    </div>
                  </div>
                  <button className="btn" onClick={onNext}>
                    ถัดไป: บันทึกออเดอร์ →
                  </button>
                </div>
              </div>

              {pastFollowups.length > 0 && (
                <div className="card yellow">
                  <h3>ผลการเสนอขายครั้งก่อน (ติดตามผล)</h3>
                  <table>
                    <tbody>
                      {pastFollowups.slice(0, 5).map((f) => (
                        <tr key={f.id}>
                          <td className="small">{thDate(f.order_date)}</td>
                          <td>
                            {f.product_name}
                            <br />
                            <span className={STATUS_STYLE[f.status_at_visit]?.className ?? 'badge gray'}>
                              {STATUS_STYLE[f.status_at_visit]?.label ?? f.status_at_visit}
                            </span>
                          </td>
                          <td className="small">
                            <strong>{f.outcome_label}</strong>
                            {f.promotion_name && <div>โปร: {f.promotion_name}</div>}
                            {f.reason_labels.length > 0 && <div className="muted">สาเหตุ: {f.reason_labels.join(', ')}</div>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="card">
                <div className="spread">
                  <h2 style={{ margin: 0 }}>ประวัติการซื้อ</h2>
                  <span className="muted small">ทั้งหมด {history.length} ครั้ง (แสดงล่าสุด)</span>
                </div>
                <div style={{ marginTop: 12 }}>
                  {shown.map((o) => (
                    <div key={o.id} className="history-order">
                      <div className="spread">
                        <strong>{thDate(o.order_date)}</strong>
                        <span className="muted small">ออเดอร์ #{o.id} · {baht(o.total)}</span>
                      </div>
                      <div className="small">
                        {o.items.map((i) => (
                          <span key={i.id} style={{ marginRight: 14 }}>
                            {i.product_name} × {i.qty} {i.unit}
                            {i.promotion_name && <span className="badge purple" style={{ marginLeft: 4 }}>{i.promotion_name}</span>}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!history.length && <div className="empty">ร้านนี้ยังไม่มีประวัติการซื้อ</div>}
                  {history.length > 5 && (
                    <button className="btn secondary small" style={{ marginTop: 10 }} onClick={() => setShowAll(!showAll)}>
                      {showAll ? 'แสดงน้อยลง' : `ดูทั้งหมด ${history.length} ครั้ง`}
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
