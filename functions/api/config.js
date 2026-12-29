// GET /api/config — نسبة الضريبة وبيانات المتجر، عشان الصفحات تحسب زي السيرفر بالظبط
import { json } from '../_lib/http.js';
import { TAX_RATE, STORE, TIP_OPTIONS } from '../_lib/pricing.js';

export async function onRequestGet() {
  return json({ tax_rate: TAX_RATE, store: STORE, tip_options: TIP_OPTIONS });
}
