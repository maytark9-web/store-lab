// GET /api/products/:id — منتج واحد
import { json, bad } from '../../_lib/http.js';

export async function onRequestGet({ env, params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return bad('معرّف المنتج غير صحيح');

  const product = await env.DB.prepare(
    'SELECT id, name, description, price_cents, currency, stock FROM products WHERE id = ? AND active = 1'
  )
    .bind(id)
    .first();

  if (!product) return json({ error: 'المنتج غير موجود' }, 404);
  return json({ product });
}
