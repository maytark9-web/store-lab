// ============================================================
// الإعدادات المالية وبيانات المتجر. دي الحاجة الوحيدة اللي
// السيرفر والصفحات بيقروا منها، عشان الأرقام متختلفش.
// ============================================================

// ضريبة القيمة المضافة. قيمة مؤقتة للمختبر — غيّرها للي بيتطبق عليك.
export const TAX_RATE = 0.14;

export const STORE = {
  name: 'مختبر المتجر',
  address: 'القاهرة — عنوان تجريبي',
  footer: 'شكرًا لزيارتك. الاستبدال خلال ١٤ يوم بالفاتورة.'
};

export const TIP_OPTIONS = [0, 10, 15, 20];

export function computeTotals(lines, tipPercent) {
  const subtotal = lines.reduce((sum, line) => sum + line.line_total_cents, 0);
  const percent = TIP_OPTIONS.includes(Number(tipPercent)) ? Number(tipPercent) : 0;
  const tax = Math.round(subtotal * TAX_RATE);
  const tip = Math.round((subtotal * percent) / 100);
  return {
    subtotal_cents: subtotal,
    tax_cents: tax,
    tip_cents: tip,
    tip_percent: percent,
    total_cents: subtotal + tax + tip
  };
}
