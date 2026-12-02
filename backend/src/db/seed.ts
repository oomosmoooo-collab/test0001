import type Database from 'better-sqlite3';
import { addDays, toDateStr } from '../common/dates.js';

/**
 * ข้อมูลตัวอย่าง (Mock) ทั้งหมดเป็นข้อมูลสมมติ
 * ร้านค้า ชื่อเจ้าของ เบอร์โทร และราคา ไม่ใช่ข้อมูลจริง
 */

const STORES = [
  ['CB001', 'ร้านเจ๊หน่อยโชห่วย', 'คุณหน่อย', '081-234-1101', 'ร้านโชห่วย', 'เมืองชลบุรี (บางแสน)', 'ชลบุรี'],
  ['CB002', 'ศรีราชาการค้า มินิมาร์ท', 'คุณสมชาย', '081-234-1102', 'มินิมาร์ท', 'ศรีราชา', 'ชลบุรี'],
  ['CB003', 'พัทยาเครื่องดื่มค้าส่ง', 'คุณวิชัย', '081-234-1103', 'ร้านค้าส่ง', 'บางละมุง (พัทยา)', 'ชลบุรี'],
  ['CB004', 'ร้านเฮียเส็งพาณิชย์', 'คุณเส็ง', '081-234-1104', 'ร้านโชห่วย', 'พนัสนิคม', 'ชลบุรี'],
  ['RY001', 'ร้านป้าแดง มาบตาพุด', 'คุณแดง', '082-345-2201', 'ร้านโชห่วย', 'เมืองระยอง (มาบตาพุด)', 'ระยอง'],
  ['RY002', 'บ้านฉางพานิช', 'คุณประเสริฐ', '082-345-2202', 'ร้านค้าส่ง', 'บ้านฉาง', 'ระยอง'],
  ['RY003', 'แกลงมินิมาร์ท', 'คุณอรุณี', '082-345-2203', 'มินิมาร์ท', 'แกลง', 'ระยอง'],
  ['CC001', 'โชคดีค้าส่ง แปดริ้ว', 'คุณโชคดี', '083-456-3301', 'ร้านค้าส่ง', 'เมืองฉะเชิงเทรา', 'ฉะเชิงเทรา'],
  ['CC002', 'บางปะกงมินิมาร์ท', 'คุณมาลี', '083-456-3302', 'มินิมาร์ท', 'บางปะกง', 'ฉะเชิงเทรา'],
  ['CT001', 'ร้านเจ๊ศรีจันท์', 'คุณศรี', '084-567-4401', 'ร้านโชห่วย', 'เมืองจันทบุรี', 'จันทบุรี'],
  ['CT002', 'ท่าใหม่การค้า', 'คุณบุญมี', '084-567-4402', 'ร้านค้าส่ง', 'ท่าใหม่', 'จันทบุรี'],
  ['TR001', 'ตราดเจริญพาณิชย์', 'คุณเจริญ', '085-678-5501', 'ร้านโชห่วย', 'เมืองตราด', 'ตราด'],
] as const;

// sku, name, short_name, category, size, unit, price (ราคาส่งสมมติ ต่อหน่วยขาย)
const PRODUCTS = [
  ['KD150-P10', 'กระทิงแดง ขวด 150 มล. (แพ็ค 10 ขวด)', 'กระทิงแดง 150 มล. แพ็ค', 'เครื่องดื่มชูกำลัง', '150 มล. x10', 'แพ็ค', 100],
  ['KD150-C50', 'กระทิงแดง ขวด 150 มล. (ลัง 50 ขวด)', 'กระทิงแดง 150 มล. ลัง', 'เครื่องดื่มชูกำลัง', '150 มล. x50', 'ลัง', 480],
  ['RBX250-T24', 'เรดบูล เอ็กซ์ตร้า กระป๋อง 250 มล. (ถาด 24 กระป๋อง)', 'เรดบูล เอ็กซ์ตร้า', 'เครื่องดื่มชูกำลัง', '250 มล. x24', 'ถาด', 360],
  ['WR325-T24', 'วอริเออร์ กระป๋อง 325 มล. (ถาด 24 กระป๋อง)', 'วอริเออร์', 'เครื่องดื่มชูกำลัง', '325 มล. x24', 'ถาด', 300],
  ['SP250-P6', 'สปอนเซอร์ เกลือแร่ ขวด 250 มล. (แพ็ค 6 ขวด)', 'สปอนเซอร์ 250 มล.', 'เครื่องดื่มเกลือแร่', '250 มล. x6', 'แพ็ค', 66],
  ['SP580-P6', 'สปอนเซอร์ เกลือแร่ ขวด 580 มล. (แพ็ค 6 ขวด)', 'สปอนเซอร์ 580 มล.', 'เครื่องดื่มเกลือแร่', '580 มล. x6', 'แพ็ค', 108],
  ['NM-TY30', 'บะหมี่กึ่งสำเร็จรูป รสต้มยำกุ้ง (ลัง 30 ซอง)', 'บะหมี่ต้มยำ', 'อาหารแห้ง', '55 ก. x30', 'ลัง', 165],
  ['WT600-P12', 'น้ำดื่ม ขวด 600 มล. (แพ็ค 12 ขวด)', 'น้ำดื่ม 600 มล.', 'น้ำดื่ม', '600 มล. x12', 'แพ็ค', 55],
] as const;

const PROMOTIONS = [
  ['COMEBACK10', 'comeback', 'ส่วนลดกลับมาซื้อ 10%', 'ส่วนลดพิเศษสำหรับสินค้าที่ร้านไม่ได้สั่งมานาน', 10, 1],
  ['COMEBACK5', 'comeback', 'ส่วนลดลูกค้าเก่า 5%', 'ส่วนลดเล็กน้อยเพื่อชวนกลับมาลองสั่งอีกครั้ง', 5, 1],
  ['PACK5', 'pack', 'ซื้อ 5 หน่วยขึ้นไป ลด 8%', 'โปรซื้อเป็นแพ็ค/จำนวนมาก', 8, 5],
  ['PACK10', 'pack', 'ซื้อ 10 หน่วยขึ้นไป ลด 12%', 'โปรซื้อจำนวนมากสำหรับร้านค้าส่ง', 12, 10],
  ['SUBSTITUTE', 'substitute', 'เปลี่ยนเป็นสินค้าทดแทน/ขนาดอื่น ลด 3%', 'แนะนำสินค้าทดแทนหรือขนาดที่เหมาะกับร้าน', 3, 1],
] as const;

/** ตัวสุ่มแบบกำหนด seed ได้ เพื่อให้ข้อมูลตัวอย่างออกมาเหมือนเดิมทุกครั้ง */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedDatabase(db: Database.Database) {
  const insStore = db.prepare(
    'INSERT INTO stores (code,name,owner,phone,store_type,district,province) VALUES (?,?,?,?,?,?,?)',
  );
  const insProduct = db.prepare(
    'INSERT INTO products (sku,name,short_name,category,size,unit,price) VALUES (?,?,?,?,?,?,?)',
  );
  const insPromo = db.prepare(
    'INSERT INTO promotions (code,type,name,description,discount_percent,min_qty) VALUES (?,?,?,?,?,?)',
  );
  const insOrder = db.prepare('INSERT INTO orders (store_id,order_date,note,total,created_at) VALUES (?,?,?,?,?)');
  const insItem = db.prepare(
    'INSERT INTO order_items (order_id,product_id,qty,unit_price,discount_percent,line_total) VALUES (?,?,?,?,0,?)',
  );

  db.transaction(() => {
    const storeIds = STORES.map((s) => Number(insStore.run(...s).lastInsertRowid));
    const products = PRODUCTS.map((p) => ({
      id: Number(insProduct.run(...p).lastInsertRowid),
      unit: p[5],
      price: p[6] as number,
      sku: p[0],
    }));
    PROMOTIONS.forEach((p) => insPromo.run(...p));

    const today = new Date();
    storeIds.forEach((storeId, si) => {
      const rand = rng(1000 + si * 97);

      // กำหนดพฤติกรรมการซื้อของแต่ละร้าน: สินค้าไหนเคยซื้อ ซื้อทุกกี่วัน และหยุดซื้อไปเมื่อไร
      const profiles = products
        .map((p, pi) => {
          const buys = p.sku === 'KD150-P10' || rand() < 0.72;
          if (!buys) return null;
          const cycle = [7, 14, 14, 21][Math.floor(rand() * 4)];
          // ~40% ของสินค้าหยุดซื้อไปแล้ว (เพื่อให้มีรายการ "ไม่ได้ซื้อเกินรอบ / ไม่ได้ซื้อนาน")
          const stopDaysAgo = p.sku !== 'KD150-P10' && rand() < 0.45 ? 25 + Math.floor(rand() * 80) : null;
          return { p, pi, cycle, stopDaysAgo, last: -9999 };
        })
        .filter((x) => x !== null);
      // ให้ทุกร้านมีสินค้าที่ "ยังไม่เคยซื้อ" อย่างน้อย 1 ตัว
      if (profiles.length === products.length) profiles.pop();

      // ร้านมีรอบเยี่ยม/สั่งของประมาณทุก 7 วัน ย้อนหลัง ~200 วัน
      let day = -200 - Math.floor(rand() * 5);
      const lastVisit = -(3 + Math.floor(rand() * 8));
      while (day <= lastVisit) {
        const lines: { id: number; qty: number; price: number }[] = [];
        for (const pr of profiles) {
          if (pr.stopDaysAgo !== null && day > -pr.stopDaysAgo) continue;
          if (day - pr.last < pr.cycle) continue;
          const maxQty = pr.p.unit === 'ลัง' ? 3 : 8;
          const qty = 1 + Math.floor(rand() * maxQty);
          lines.push({ id: pr.p.id, qty, price: pr.p.price });
          pr.last = day;
        }
        if (lines.length) {
          const date = toDateStr(addDays(today, day));
          const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
          const orderId = Number(insOrder.run(storeId, date, null, total, `${date} 10:00:00`).lastInsertRowid);
          for (const l of lines) insItem.run(orderId, l.id, l.qty, l.price, l.qty * l.price);
        }
        day += 7 + Math.floor(rand() * 3) - 1;
      }
    });
  })();
}
