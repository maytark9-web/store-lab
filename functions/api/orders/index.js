// POST /api/orders — يستقبل السلة ويحفظ الطلب في قاعدة البيانات
// الأسعار بتتحسب من الداتابيز، مش من اللي جاي من المتصفح.
import { json, bad } from '../../_lib/http.js';
import { readOrder } from '../../_lib/orders.js';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return bad('صيغة الطلب غير صحيحة');
  }

  const customer = body?.customer ?? {};
  const name = String(customer.name ?? '').trim().slice(0, 120);
  const phone = String(customer.phone ?? '').trim().slice(0, 40);
  const address = String(customer.address ?? '').trim().slice(0, 500);
  const note = String(customer.note ?? '').trim().slice(0, 500);

  if (name.length < 2) return bad('اكتب الاسم');
  if (phone.replace(/\D/g, '').length < 6) return bad('اكتب رقم تليفون صحيح');
  if (address.length < 5) return bad('اكتب العنوان');

  const rawItems = Array.isArray(body?.items) ? body.items : [];
  const wanted = new Map();
  for (const item of rawItems) {
    const id = Number(item?.product_id);
    const qty = Math.trunc(Number(item?.quantity));
    if (!Number.isInteger(id) || id < 1 || !Number.isFinite(qty) || qty < 1) {
      return bad('في عنصر في السلة غير صحيح');
    }
    wanted.set(id, Math.min(99, (wanted.get(id) ?? 0) + qty));
  }
  if (wanted.size === 0) return bad('السلة فاضية');
  if (wanted.size > 30) return bad('عدد المنتجات في الطلب كبير');

  const ids = [...wanted.keys()];
  const placeholders = ids.map(() => '?').join(',');
  const { results: products } = await env.DB.prepare(
    `SELECT id, name, price_cents, currency, stock FROM products
      WHERE active = 1 AND id IN (${placeholders})`
  )
    .bind(...ids)
    .all();

  if (!products || products.length !== ids.length) {
    return bad('في منتج في السلة مش موجود أو مش متاح');
  }

  const currency = products[0].currency;
  if (products.some((p) => p.currency !== currency)) {
    return bad('المنتجات في السلة بعملات مختلفة');
  }
  for (const product of products) {
    if (product.stock < wanted.get(product.id)) {
      return bad('الكمية المطلوبة من "' + product.name + '" مش متاحة');
    }
  }

  const orderId = crypto.randomUUID();
  const totalCents = products.reduce(
    (sum, p) => sum + p.price_cents * wanted.get(p.id),
    0
  );

  const statements = [
    env.DB.prepare(
      `INSERT INTO orders (id, customer_name, customer_phone, customer_address, note, total_cents, currency, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'new')`
    ).bind(orderId, name, phone, address, note || null, totalCents, currency)
  ];

  for (const product of products) {
    const qty = wanted.get(product.id);
    statements.push(
      env.DB.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity, line_total_cents)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).bind(orderId, product.id, product.name, product.price_cents, qty, product.price_cents * qty)
    );
    statements.push(
      env.DB.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?').bind(
        qty,
        product.id,
        qty
      )
    );
  }

  await env.DB.batch(statements);

  const order = await readOrder(env, orderId);
  return json({ order }, 201);
}
