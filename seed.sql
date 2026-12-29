-- ============================================================
-- أربع منتجات تجريبية. آمن يتنفذ أكتر من مرة: مش بيكرر نفس المنتج.
-- عدّل الأسماء والأسعار من هنا، أو ضيف منتجات من لوحة Cloudflare.
-- ============================================================

INSERT INTO products (name, description, price_cents, currency, stock)
SELECT 'منتج تجريبي ١', 'ده منتج تجريبي عشان تجرب بيه المتجر. غيّر الاسم والوصف والسعر.', 15000, 'EGP', 10
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'منتج تجريبي ١');

INSERT INTO products (name, description, price_cents, currency, stock)
SELECT 'منتج تجريبي ٢', 'منتج تاني للتجربة. السعر بالقروش في قاعدة البيانات: 25000 = 250 جنيه.', 25000, 'EGP', 5
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'منتج تجريبي ٢');

INSERT INTO products (name, description, price_cents, currency, stock)
SELECT 'منتج تجريبي ٣', 'منتج تالت للتجربة. جرّب تغيّر المخزون وشوف الكلام بيتغير في الصفحة.', 7500, 'EGP', 20
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'منتج تجريبي ٣');

INSERT INTO products (name, description, price_cents, currency, stock)
SELECT 'منتج تجريبي ٤', 'منتج رابع للتجربة. ده آخر واحد في القايمة.', 32000, 'EGP', 3
WHERE NOT EXISTS (SELECT 1 FROM products WHERE name = 'منتج تجريبي ٤');
