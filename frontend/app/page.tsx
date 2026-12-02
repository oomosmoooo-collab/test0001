'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  api,
  baht,
  type AnalysisRow,
  type CreateOrderBody,
  type Followup,
  type Order,
  type Product,
  type Promotion,
  type Store,
} from '@/lib/api';
import Stepper from '@/components/Stepper';
import Step1Store from '@/components/Step1Store';
import Step2Order from '@/components/Step2Order';
import Step3Analysis from '@/components/Step3Analysis';
import Step4Offer from '@/components/Step4Offer';
import Step5Confirm, { type FinalLine } from '@/components/Step5Confirm';
import type { Cart, OfferState } from '@/components/types';

type Saved = Order & { followups: Followup[] };

export default function Home() {
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [error, setError] = useState('');

  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  const [store, setStore] = useState<Store | null>(null);
  const [history, setHistory] = useState<Order[]>([]);
  const [pastFollowups, setPastFollowups] = useState<Followup[]>([]);
  const [cart, setCart] = useState<Cart>({});
  const [analysis, setAnalysis] = useState<AnalysisRow[]>([]);
  const [offers, setOffers] = useState<Record<number, OfferState>>({});
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);

  useEffect(() => {
    Promise.all([api.products(), api.promotions()])
      .then(([p, pr]) => {
        setProducts(p);
        setPromotions(pr);
      })
      .catch((e) => setError(e.message));
  }, []);

  const go = (n: number) => {
    setError('');
    setStep(n);
    setMaxStep((m) => Math.max(m, n));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectStore = async (s: Store) => {
    setStore(s);
    setCart({});
    setOffers({});
    setAnalysis([]);
    setNote('');
    setMaxStep(1);
    try {
      const [h, f] = await Promise.all([api.storeOrders(s.id), api.followups(s.id)]);
      setHistory(h);
      setPastFollowups(f);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /** ขั้นตอนที่ 3: ดึงผลวิเคราะห์ และตั้งค่าเริ่มต้นการเสนอขายให้สินค้าที่ถูกแจ้งเตือน */
  const runAnalysis = async () => {
    if (!store) return;
    try {
      const rows = await api.analysis(store.id);
      setAnalysis(rows);
      setOffers((prev) => {
        const next: Record<number, OfferState> = {};
        for (const r of rows) {
          if (r.status === 'normal' || cart[r.productId]) continue;
          const promo = promotions.find((p) => p.code === r.suggestedPromotionCode) ?? null;
          next[r.productId] = prev[r.productId] ?? {
            selected: true,
            reasons: [],
            reasonNote: '',
            outcome: null,
            promotionId: promo?.id ?? null,
            offerProductId: r.productId,
            qty: Math.max(promo?.min_qty ?? 1, Math.round(r.avgQty ?? 1)),
          };
        }
        return next;
      });
      go(3);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const updateOffer = (productId: number, patch: Partial<OfferState>) =>
    setOffers((o) => ({ ...o, [productId]: { ...o[productId], ...patch } }));

  /** รวมออเดอร์: สินค้าที่สั่งในขั้นตอนที่ 2 + สินค้าที่ลูกค้าตอบ "ใช่" ในขั้นตอนที่ 4 */
  const finalLines: FinalLine[] = useMemo(() => {
    const lines: FinalLine[] = Object.entries(cart).map(([id, qty]) => ({
      productId: Number(id),
      qty,
      promotionId: null,
      isUpsell: false,
    }));
    for (const [pid, o] of Object.entries(offers)) {
      if (o.selected && o.outcome === 'accepted' && o.qty > 0) {
        lines.push({ productId: o.offerProductId ?? Number(pid), qty: o.qty, promotionId: o.promotionId, isUpsell: true });
      }
    }
    return lines;
  }, [cart, offers]);

  const confirm = async () => {
    if (!store) return;
    setSaving(true);
    setError('');
    const body: CreateOrderBody = {
      storeId: store.id,
      note,
      items: finalLines,
      followups: analysis
        .filter((r) => offers[r.productId]?.selected && offers[r.productId].outcome)
        .map((r) => {
          const o = offers[r.productId];
          const accepted = o.outcome === 'accepted';
          return {
            productId: r.productId,
            statusAtVisit: r.status,
            daysSince: r.daysSince,
            reasons: o.reasons,
            reasonNote: o.reasonNote,
            outcome: o.outcome!,
            promotionId: accepted ? o.promotionId : null,
            addedProductId: accepted ? (o.offerProductId ?? r.productId) : null,
            addedQty: accepted ? o.qty : null,
          };
        }),
    };
    try {
      setSaved(await api.createOrder(body));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    setSaved(null);
    setStore(null);
    setHistory([]);
    setPastFollowups([]);
    setCart({});
    setOffers({});
    setAnalysis([]);
    setNote('');
    setStep(1);
    setMaxStep(1);
  };

  if (saved) {
    const upsell = saved.items.filter((i) => i.is_upsell);
    return (
      <div className="card">
        <div className="success">
          <h2 style={{ color: 'inherit' }}>✓ บันทึกออเดอร์ #{saved.id} เรียบร้อย</h2>
          ร้าน {store?.name} · {saved.items.length} รายการ · ยอดสุทธิ <strong>{baht(saved.total)}</strong>
          {upsell.length > 0 && <> · ขายเพิ่มได้ {upsell.length} รายการ</>}
          <br />
          บันทึกผลการเสนอขาย {saved.followups.length} รายการ สำหรับติดตามผลในการขายครั้งถัดไป
        </div>
        <div className="actions">
          <Link href="/followups" className="btn secondary">
            ดูผลการเสนอขายทั้งหมด
          </Link>
          <button className="btn" onClick={restart}>
            รับออเดอร์ร้านถัดไป →
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Stepper step={step} maxStep={maxStep} onGo={(n) => (n === 3 ? runAnalysis() : go(n))} />
      {error && <div className="error">{error}</div>}

      {step === 1 && (
        <Step1Store
          store={store}
          onSelect={selectStore}
          history={history}
          pastFollowups={pastFollowups}
          onNext={() => store && go(2)}
        />
      )}
      {step === 2 && store && (
        <Step2Order
          products={products}
          cart={cart}
          setCart={setCart}
          lastOrder={history[0] ?? null}
          onBack={() => go(1)}
          onNext={runAnalysis}
        />
      )}
      {step === 3 && store && (
        <Step3Analysis
          rows={analysis}
          cart={cart}
          offers={offers}
          updateOffer={updateOffer}
          onBack={() => go(2)}
          onNext={() => go(4)}
        />
      )}
      {step === 4 && store && (
        <Step4Offer
          rows={analysis}
          products={products}
          promotions={promotions}
          offers={offers}
          updateOffer={updateOffer}
          onBack={() => go(3)}
          onNext={() => go(5)}
        />
      )}
      {step === 5 && store && (
        <Step5Confirm
          store={store}
          lines={finalLines}
          rows={analysis}
          offers={offers}
          products={products}
          promotions={promotions}
          note={note}
          setNote={setNote}
          saving={saving}
          onBack={() => go(4)}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
