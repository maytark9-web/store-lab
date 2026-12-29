# مختبر المتجر (store-lab)

ده مش متجر جاهز. ده أرض تجارب: صفحات بسيطة + API صغير + قاعدة بيانات حقيقية، عشان تبني عليها براحتك وتغيّر فيها من غير ما تبدأ من الصفر.

- الموقع: https://store-lab.pages.dev
- الكود: https://github.com/maytark9-web/store-lab

## الشكل

```
public/                 الصفحات (HTML/CSS/JS عادي، مفيش frameworks)
  index.html            الرئيسية: قايمة المنتجات
  product.html          صفحة منتج (?id=1)
  cart.html             السلة
  checkout.html         بيانات التوصيل + إرسال الطلب
  order.html            تأكيد الطلب (?id=...)
  styles.css            كل الألوان والمقاسات في أول الملف
  app.js                السلة (localStorage) + دوال مشتركة

functions/api/          الـ API (Cloudflare Pages Functions)
  products/index.js     GET /api/products
  products/[id].js      GET /api/products/:id
  orders/index.js       POST /api/orders  ← هنا بيتحفظ الطلب
  orders/[id].js        GET /api/orders/:id

schema.sql              جداول قاعدة البيانات
seed.sql                المنتجات التجريبية
wrangler.toml           إعداد Cloudflare (المشروع + قاعدة البيانات)
deploy.sh               نشر كامل بأمر واحد
```

## قاعدة البيانات: D1 (SQLite)

جداول: `products`، `orders`، `order_items`.

- **السعر بالقروش** في `price_cents`: 15000 = 150.00 جنيه. عشان مفيش كسور غلط.
- `stock` بيقل لوحده لما طلب يتسجل.
- الأسعار بتتحسب في السيرفر من الداتابيز، مش من المتصفح، فمحدش يقدر يغيّر السعر من عنده.
- الطلب وبنوده بيتحفظوا مع بعض في عملية واحدة.

## فين تضيف منتج

أسرع طريقة، من التيرمنال:

```bash
npx wrangler d1 execute store-lab --remote --command \
  "INSERT INTO products (name, description, price_cents, currency, stock) VALUES ('اسم المنتج', 'وصف قصير', 9900, 'EGP', 10)"
```

أو ضيف سطر في `seed.sql` وشغّل `npm run db:seed` (بيتجاهل اللي موجود).

عايز تخفي منتج بدل ما تمسحه؟ `active = 0`.

## فين بتوصل الطلبات

في جدول `orders` (والبنود في `order_items`). تشوفهم بأمر واحد:

```bash
npm run db:orders
```

أو من لوحة Cloudflare: Workers & Pages → D1 → store-lab → Console، واكتب:

```sql
SELECT * FROM orders ORDER BY created_at DESC LIMIT 20;
```

الحالة (`status`) بتبدأ `new`. تقدر تغيّرها لـ `confirmed` أو `shipped` أو `done` أو `cancelled`.

## النشر

```bash
npm install          # أول مرة بس
npm run deploy       # أو ./deploy.sh
```

`deploy.sh` بيعمل: قاعدة البيانات لو مش موجودة → يطبّق `schema.sql` → يزرع `seed.sql` → ينشر على Pages. آمن تشغّله كل مرة.

محتاج `CLOUDFLARE_API_TOKEN` في البيئة (توكن عنده صلاحية Pages + D1).

## تجربة محلية

```bash
npm run dev          # wrangler pages dev
```

بيشتغل على `http://localhost:8788` بقاعدة بيانات محلية منفصلة. أول مرة:

```bash
npx wrangler d1 execute store-lab --local --file=./schema.sql
npx wrangler d1 execute store-lab --local --file=./seed.sql
```

## غيّر إيه الأول

1. **الاسم**: `public/index.html` (كلمة "مختبر المتجر") وفي كل الصفحات في الهيدر.
2. **الألوان**: أول الملف `public/styles.css`، متغيرات `--accent` و `--bg` و `--surface`.
3. **المنتجات**: من قاعدة البيانات مش من الكود.
4. **العملة**: `EGP` في `seed.sql` والجداول، و `money()` في `public/app.js` بتستخدم العملة اللي جاية من الداتابيز.
5. **حقول الطلب**: الاسم/التليفون/العنوان في `checkout.html`، والسيرفر بيتحقق منهم في `functions/api/orders/index.js`.

## ناقص عن قصد (ده مختبر مش متجر شغّال)

- مفيش دفع. الطلب بيتسجل وخلاص.
- مفيش لوحة تحكم. الطلبات بتتقرأ من الداتابيز.
- مفيش حسابات مستخدمين ولا شحن.
- صفحة الطلب بتتفتح برقم الطلب (UUID طويل وصعب التخمين) — كفاية للتجربة، مش للحقيقة.
