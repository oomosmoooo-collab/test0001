'use client';

import { baht, type Order, type Product } from '@/lib/api';
import type { Cart } from './types';

interface Props {
  products: Product[];
  cart: Cart;
  setCart: (c: Cart) => void;
  lastOrder: Order | null;
  onBack: () => void;
  onNext: () => void;
}

export default function Step2Order({ products, cart, setCart, lastOrder, onBack, onNext }: Props) {
  const setQty = (id: number, qty: number) => {
    const next = { ...cart };
    if (qty > 0) next[id] = qty;
    else delete next[id];
    setCart(next);
  };

  const repeatLast = () => {
    if (!lastOrder) return;
    const next: Cart = {};
    for (const i of lastOrder.items) next[i.product_id] = (next[i.product_id] ?? 0) + i.qty;
    setCart(next);
  };

  const total = products.reduce((s, p) => s + (cart[p.id] ?? 0) * p.price, 0);
  const count = Object.keys(cart).length;

  return (
    <div className="card">
      <div className="spread" style={{ marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>2. บันทึกออเดอร์รอบนี้</h2>
          <div className="muted small">กรอกจำนวนสินค้าที่ลูกค้าต้องการในรอบนี้</div>
        </div>
        <div className="row">
          {lastOrder && (
            <button className="btn secondary small" onClick={repeatLast}>
              ↺ สั่งเหมือนครั้งล่าสุด
            </button>
          )}
          <button className="btn secondary small" onClick={() => setCart({})}>
            ล้าง
          </button>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>สินค้า</th>
            <th>หมวด</th>
            <th className="num">ราคา/หน่วย</th>
            <th className="num">จำนวน</th>
            <th className="num">รวม</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const qty = cart[p.id] ?? 0;
            return (
              <tr key={p.id} className={qty ? '' : 'muted-row'}>
                <td>
                  {p.name}
                  <div className="small muted">{p.sku}</div>
                </td>
                <td className="small">{p.category}</td>
                <td className="num">{baht(p.price)} / {p.unit}</td>
                <td className="num">
                  <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                    <button className="btn secondary small" onClick={() => setQty(p.id, qty - 1)} disabled={!qty}>
                      −
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={qty || ''}
                      placeholder="0"
                      onChange={(e) => setQty(p.id, Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    />
                    <button className="btn secondary small" onClick={() => setQty(p.id, qty + 1)}>
                      +
                    </button>
                  </div>
                </td>
                <td className="num">{qty ? baht(qty * p.price) : '–'}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4} className="num">
              รวม {count} รายการ
            </td>
            <td className="num">{baht(total)}</td>
          </tr>
        </tfoot>
      </table>
      <div className="actions">
        <button className="btn secondary" onClick={onBack}>
          ← กลับ
        </button>
        <button className="btn" onClick={onNext}>
          ถัดไป: วิเคราะห์ประวัติ →
        </button>
      </div>
    </div>
  );
}
