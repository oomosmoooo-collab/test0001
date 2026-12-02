import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Home from '../frontend/app/page';
import FollowupsPage from '../frontend/app/followups/page';
import Link from './next-link';
import { resetMockData } from '../frontend/lib/mock-db';

function App() {
  const [hash, setHash] = useState(location.hash);
  const [key, setKey] = useState(0);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const page = hash === '#followups' ? 'followups' : 'home';
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-dot" /> CRM กระตุ้นการซื้อซ้ำ
        </Link>
        <nav>
          <Link href="/" style={page === 'home' ? { color: '#fff', fontWeight: 600 } : undefined}>รับออเดอร์ (5 ขั้นตอน)</Link>
          <Link href="/followups" style={page === 'followups' ? { color: '#fff', fontWeight: 600 } : undefined}>ติดตามผลการเสนอขาย</Link>
        </nav>
      </header>
      <div className="preview-bar">
        <span>
          <strong>โหมดทดลอง</strong> · ทำงานในเบราว์เซอร์ทั้งหมด ไม่ต้องติดตั้ง ข้อมูลที่บันทึกจะอยู่ในเบราว์เซอร์นี้เท่านั้น
        </span>
        <button
          className="btn secondary small"
          onClick={() => {
            resetMockData();
            setKey((k) => k + 1);
          }}
        >
          รีเซ็ตข้อมูลตัวอย่าง
        </button>
      </div>
      <main className="container" key={key}>
        {page === 'followups' ? <FollowupsPage /> : <Home />}
      </main>
      <footer className="footer">ข้อมูลทั้งหมดเป็นข้อมูลตัวอย่าง (Mock) สำหรับทดลองใช้งาน · ร้านค้าภาคตะวันออก</footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
