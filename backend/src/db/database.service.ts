import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { seedDatabase } from './seed.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  owner TEXT NOT NULL,
  phone TEXT NOT NULL,
  store_type TEXT NOT NULL,
  district TEXT NOT NULL,
  province TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  category TEXT NOT NULL,
  size TEXT NOT NULL,
  unit TEXT NOT NULL,
  price REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS promotions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('comeback','pack','substitute')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  discount_percent REAL NOT NULL DEFAULT 0,
  min_qty INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id INTEGER NOT NULL REFERENCES stores(id),
  order_date TEXT NOT NULL,
  note TEXT,
  total REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id),
  qty INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  discount_percent REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL,
  promotion_id INTEGER REFERENCES promotions(id),
  is_upsell INTEGER NOT NULL DEFAULT 0
);

-- ผลการเสนอขาย (ขั้นตอนที่ 3-5): สาเหตุที่ไม่ซื้อ และโปรโมชั่นที่เสนอ
CREATE TABLE IF NOT EXISTS followups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  store_id INTEGER NOT NULL REFERENCES stores(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  status_at_visit TEXT NOT NULL,
  days_since INTEGER,
  reasons TEXT NOT NULL DEFAULT '[]',
  reason_note TEXT,
  outcome TEXT NOT NULL CHECK (outcome IN ('accepted','not_interested','has_stock')),
  promotion_id INTEGER REFERENCES promotions(id),
  added_product_id INTEGER REFERENCES products(id),
  added_qty INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id, order_date);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_followups_store ON followups(store_id);
`;

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger('Database');
  readonly db: Database.Database;

  constructor() {
    const file = resolve(process.env.DB_FILE ?? 'data/crm.db');
    mkdirSync(dirname(file), { recursive: true });
    this.db = new Database(file);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.db.exec(SCHEMA);

    const { n } = this.db.prepare('SELECT COUNT(*) AS n FROM stores').get() as { n: number };
    if (n === 0) {
      seedDatabase(this.db);
      this.logger.log('สร้างข้อมูลตัวอย่าง (ร้านค้าภาคตะวันออก) เรียบร้อย');
    }
    this.logger.log(`ใช้ฐานข้อมูล SQLite: ${file}`);
  }

  onModuleDestroy() {
    this.db.close();
  }
}
