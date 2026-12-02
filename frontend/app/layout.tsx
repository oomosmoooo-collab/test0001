import type { Metadata } from 'next';
import Link from 'next/link';
import DemoBanner from '@/components/DemoBanner';
import './globals.css';

export const metadata: Metadata = {
  title: 'CRM กระตุ้นการซื้อซ้ำ',
  description: 'ระบบ CRM กระตุ้นการซื้อซ้ำ สำหรับร้านค้าเครื่องดื่มชูกำลัง ภาคตะวันออก',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-dot" /> CRM กระตุ้นการซื้อซ้ำ
          </Link>
          <nav>
            <Link href="/">รับออเดอร์ (5 ขั้นตอน)</Link>
            <Link href="/followups">ติดตามผลการเสนอขาย</Link>
          </nav>
        </header>
        <DemoBanner />
        <main className="container">{children}</main>
        <footer className="footer">ข้อมูลทั้งหมดเป็นข้อมูลตัวอย่าง (Mock) สำหรับทดลองใช้งาน</footer>
      </body>
    </html>
  );
}
