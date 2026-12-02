import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  env: {
    // บน Vercel ไม่มี NestJS/SQLite ให้ใช้โหมดเดโม (ข้อมูลอยู่ในเบราว์เซอร์) เป็นค่าเริ่มต้น
    // ถ้ามี backend จริงแล้ว ตั้ง NEXT_PUBLIC_API_MODE=api และ NEXT_PUBLIC_API_URL=<ที่อยู่ API>
    NEXT_PUBLIC_API_MODE: process.env.NEXT_PUBLIC_API_MODE ?? (process.env.VERCEL ? 'mock' : 'api'),
  },
};

export default nextConfig;
