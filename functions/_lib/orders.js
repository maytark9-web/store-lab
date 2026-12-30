// قراءة طلب كامل (الطلب + بنوده) من قاعدة البيانات
export async function readOrder(env, orderId) {
  const order = await env.DB.prepare(
    `SELECT id, customer_name, customer_phone, customer_address, note,
            subtotal_cents, tax_cents, tip_cents, tip_percent,
            total_cents, currency, status, created_at
       FROM orders WHERE id = ?`
  )
    .bind(orderId)
    .first();

  if (!order) return null;

  const { results: items } = await env.DB.prepare(
    `SELECT product_id, product_name, unit_price_cents, quantity, line_total_cents
       FROM order_items WHERE order_id = ? ORDER BY id`
  )
    .bind(orderId)
    .all();

  return { ...order, items: items ?? [] };
}
