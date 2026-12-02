'use client';

import { API_MODE } from '@/lib/api';
import { resetMockData } from '@/lib/mock-db';

/** แถบแจ้งโหมดเดโม แสดงเฉพาะตอนใช้ข้อมูลจำลองในเบราว์เซอร์ */
export default function DemoBanner() {
  if (API_MODE !== 'mock') return null;
  return (
    <div className="preview-bar">
      <span>
        <strong>โหมดเดโม</strong> · ทำงานในเบราว์เซอร์ทั้งหมด ข้อมูลที่บันทึกจะอยู่ในเบราว์เซอร์นี้เท่านั้น
      </span>
      <button
        className="btn secondary small"
        onClick={() => {
          resetMockData();
          location.reload();
        }}
      >
        รีเซ็ตข้อมูลตัวอย่าง
      </button>
    </div>
  );
}
