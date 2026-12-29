/* ============================================================
   أدوات مشتركة بين كل الصفحات: السلة، الفلوس، نداء الـ API.
   السلة محفوظة في المتصفح (localStorage) تحت الاسم store-lab-cart.
   ============================================================ */

const CART_KEY = 'store-lab-cart';

function money(cents, currency) {
  const value = (Number(cents) || 0) / 100;
  return value.toFixed(2) + ' ' + (currency || 'EGP');
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((i) => i && Number(i.product_id) > 0 && Number(i.quantity) > 0)
      .map((i) => ({ product_id: Number(i.product_id), quantity: Math.min(99, Math.trunc(Number(i.quantity))) }));
  } catch (e) {
    return [];
  }
}

function setCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  paintCartCount();
}

function addToCart(productId, quantity) {
  const qty = Math.max(1, Math.min(99, Math.trunc(Number(quantity) || 1)));
  const items = getCart();
  const found = items.find((i) => i.product_id === Number(productId));
  if (found) found.quantity = Math.min(99, found.quantity + qty);
  else items.push({ product_id: Number(productId), quantity: qty });
  setCart(items);
}

function setQuantity(productId, quantity) {
  const q = Math.max(0, Math.min(99, Math.trunc(Number(quantity) || 0)));
  const items = getCart().filter((i) => i.product_id !== Number(productId));
  if (q > 0) items.push({ product_id: Number(productId), quantity: q });
  setCart(items);
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  paintCartCount();
}

function cartCount() {
  return getCart().reduce((sum, i) => sum + i.quantity, 0);
}

function paintCartCount() {
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    const n = cartCount();
    el.textContent = n > 0 ? String(n) : '';
  });
}

async function api(path, options) {
  const opts = Object.assign({ headers: { 'content-type': 'application/json' } }, options || {});
  const res = await fetch(path, opts);
  let data = {};
  try { data = await res.json(); } catch (e) { data = {}; }
  if (!res.ok) throw new Error(data.error || 'حصل خطأ، جرّب تاني');
  return data;
}

// التاريخ جاي من الداتابيز UTC بصيغة "YYYY-MM-DD HH:MM:SS".
// بنحوّله لوقت المتصفح بتاع الزائر.
function formatDate(sqlUtc) {
  if (!sqlUtc) return '';
  const iso = String(sqlUtc).replace(' ', 'T') + 'Z';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return String(sqlUtc);
  return date.toLocaleString('ar-EG', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function showError(box, message) {
  box.innerHTML = '';
  const p = document.createElement('p');
  p.className = 'error';
  p.textContent = message;
  box.append(p);
}
