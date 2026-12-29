// GET /api/orders/:id — تقرأ الطلب بعد ما اتحفظ (نفس اللي صفحة التأكيد بتستخدمه)
import { json, bad } from '../../_lib/http.js';
import { readOrder } from '../../_lib/orders.js';

export async function onRequestGet({ env, params }) {
  const id = String(params.id ?? '').trim();
  if (!id) return bad('رقم الطلب ناقص');

  const order = await readOrder(env, id);
  if (!order) return json({ error: 'الطلب غير موجود' }, 404);

  return json({ order });
}
