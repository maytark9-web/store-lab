-- ============================================================
-- جداول المتجر. آمن يتنفذ أكتر من مرة (IF NOT EXISTS).
-- ============================================================

CREATE TABLE IF NOT EXISTS products (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  description   TEXT    NOT NULL DEFAULT '',
  price_cents   INTEGER NOT NULL,              -- السعر بالقروش: 15000 = 150.00 جنيه
  currency      TEXT    NOT NULL DEFAULT 'EGP',
  stock         INTEGER NOT NULL DEFAULT 0,
  active        INTEGER NOT NULL DEFAULT 1,    -- 0 = مش ظاهر في المتجر
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id               TEXT PRIMARY KEY,           -- UUID
  customer_name    TEXT NOT NULL,
  customer_phone   TEXT NOT NULL,
  customer_address TEXT NOT NULL,
  note             TEXT,
  subtotal_cents   INTEGER,                   -- مجموع البنود قبل الضريبة والإكرامية
  tax_cents        INTEGER,                   -- الضريبة
  tip_cents        INTEGER,                   -- الإكرامية
  tip_percent      INTEGER NOT NULL DEFAULT 0,-- النسبة اللي اتاختارت وقت الطلب
  total_cents      INTEGER NOT NULL,
  currency         TEXT NOT NULL DEFAULT 'EGP',
  status           TEXT NOT NULL DEFAULT 'new',-- new / confirmed / shipped / done / cancelled
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id         TEXT    NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER NOT NULL REFERENCES products(id),
  product_name     TEXT    NOT NULL,           -- اسم المنتج وقت الطلب
  unit_price_cents INTEGER NOT NULL,           -- السعر وقت الطلب
  quantity         INTEGER NOT NULL,
  line_total_cents INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
