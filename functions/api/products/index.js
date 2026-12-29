// GET /api/products — كل المنتجات المفعّلة
import { json } from '../../_lib/http.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    'SELECT id, name, description, price_cents, currency, stock FROM products WHERE active = 1 ORDER BY id'
  ).all();

  return json({ products: results ?? [] });
}
