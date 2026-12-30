// ترقية قاعدة البيانات من غير ما تمسح حاجة: يبص على الأعمدة اللي موجودة
// ويضيف الناقص بس. آمن يتنفذ كل مرة.
import { execFileSync } from 'node:child_process';

const DB = process.env.STORE_DB || 'store-lab';

const COLUMNS = [
  ['subtotal_cents', 'INTEGER'],
  ['tax_cents', 'INTEGER'],
  ['tip_cents', 'INTEGER'],
  ['tip_percent', 'INTEGER NOT NULL DEFAULT 0']
];

function run(args) {
  return execFileSync('npx', ['wrangler', 'd1', 'execute', DB, '--remote', '--json', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

const info = JSON.parse(run(['--command', 'PRAGMA table_info(orders)']));
const rows = info[0]?.results ?? info.results ?? [];
const existing = new Set(rows.map((row) => row.name));

for (const [name, type] of COLUMNS) {
  if (existing.has(name)) continue;
  console.log('adding column orders.' + name);
  run(['--command', `ALTER TABLE orders ADD COLUMN ${name} ${type}`]);
}

// الطلبات القديمة: المجموع الكلي هو اللي اتدفع، فالباقي بيتحسب منه
run(['--command', `UPDATE orders SET subtotal_cents = total_cents WHERE subtotal_cents IS NULL`]);
run(['--command', `UPDATE orders SET tax_cents = 0 WHERE tax_cents IS NULL`]);
run(['--command', `UPDATE orders SET tip_cents = 0 WHERE tip_cents IS NULL`]);

console.log('migrations done');
