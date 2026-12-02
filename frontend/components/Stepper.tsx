'use client';

const STEPS = [
  { n: 1, title: 'เลือกร้านค้า', sub: 'ดึงประวัติการซื้อ' },
  { n: 2, title: 'บันทึกออเดอร์', sub: 'สินค้าที่สั่งรอบนี้' },
  { n: 3, title: 'วิเคราะห์ประวัติ', sub: 'แจ้งสินค้าที่ไม่ได้ซื้อ' },
  { n: 4, title: 'เสนอสินค้าเพิ่ม?', sub: 'ใช่ / ไม่ใช่', decision: true },
  { n: 5, title: 'ยืนยันและบันทึกผล', sub: 'สาเหตุ / โปรที่เสนอ' },
];

export default function Stepper({ step, maxStep, onGo }: { step: number; maxStep: number; onGo: (n: number) => void }) {
  return (
    <div className="stepper">
      {STEPS.map((s) => {
        const done = s.n < step || (s.n <= maxStep && s.n !== step);
        const cls = ['step', s.n === step ? 'active' : '', done ? 'done' : '', s.decision ? 'decision' : '']
          .filter(Boolean)
          .join(' ');
        return (
          <button key={s.n} className={cls} onClick={() => done && onGo(s.n)} type="button">
            <span className="num">{s.n}</span>
            <span>
              <strong>{s.title}</strong>
              <br />
              <span className="small muted">{s.sub}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
