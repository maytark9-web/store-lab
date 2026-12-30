/* ============================================================
   طابعة الفاتورة — HTML/CSS/JS عادي.
   كل الأرقام بتيجي من الطلب المحفوظ في قاعدة البيانات؛ الصفحة
   مابتغيّرش أي مجموع. الإكرامية بتتعرض زي ما اتحفظت بس.
   ============================================================ */

(function () {
  'use strict';

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FEED_MS = 2300;
  const TEAR_AT = 74;          // بكام بكسل السحب يقطع الورق
  const GIVE = 22;             // قد إيه الورق بيدي قبل ما يتقطع
  const LABELS = {
    ready: 'جاهز',
    printing: 'بيطبع',
    printed: 'اسحب لتقطع',
    torn: 'شكرًا لزيارتك',
    print: 'اطبع الفاتورة',
    printingBtn: 'بيطبع…',
    tear: 'اقطع الورقة',
    again: 'فاتورة جديدة',
    tipNone: 'بدون'
  };

  const el = {
    scene: document.getElementById('scene'),
    printer: document.getElementById('printer'),
    display: document.getElementById('display-total'),
    status: document.getElementById('status-text'),
    tips: document.getElementById('tips'),
    action: document.getElementById('action'),
    paper: document.getElementById('paper'),
    stub: document.getElementById('stub'),
    hint: document.getElementById('hint'),
    error: document.getElementById('error')
  };

  let order = null;
  let store = { name: 'مختبر المتجر', address: '', footer: '' };
  let taxRate = 0.14;
  let tipOptions = [0, 10, 15, 20];
  let state = 'ready';
  let feedFrame = null;
  let jitterFrame = null;
  let drag = null;

  const money = (cents) => ((Number(cents) || 0) / 100).toFixed(2);
  const cairoDate = (sqlUtc) => {
    if (!sqlUtc) return '';
    const date = new Date(String(sqlUtc).replace(' ', 'T') + 'Z');
    if (isNaN(date.getTime())) return String(sqlUtc);
    return date.toLocaleString('ar-EG', {
      timeZone: 'Africa/Cairo',
      year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  function shortNumber(id) {
    return String(id || '').replace(/-/g, '').slice(0, 6).toUpperCase();
  }

  // باركود من رقم الطلب نفسه: كل طلب بيطلعله شكل مختلف، ونفس الطلب دايمًا نفس الشكل
  function barcodeBars(id) {
    const text = String(id || '');
    let seed = 2166136261;
    for (let i = 0; i < text.length; i++) {
      seed ^= text.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    const bars = [];
    let value = seed || 1;
    for (let i = 0; i < 48; i++) {
      value = (Math.imul(value, 1103515245) + 12345) >>> 0;
      const wide = value % 5 === 0;
      bars.push(wide ? 2.6 : 1.2);
      bars.push(value % 3 === 0 ? 2.4 : 1.1);
    }
    return bars;
  }

  function barcodeSVG(id) {
    const bars = barcodeBars(id);
    const totalWidth = bars.reduce((sum, w) => sum + w, 0);
    let x = 0;
    let rects = '';
    bars.forEach((width, index) => {
      if (index % 2 === 0) {
        rects += '<rect x="' + x.toFixed(2) + '" y="0" width="' + width.toFixed(2) + '" height="30" />';
      }
      x += width;
    });
    return (
      '<svg class="paper-barcode" viewBox="0 0 ' + totalWidth.toFixed(2) + ' 30" preserveAspectRatio="none" aria-hidden="true">' +
      '<g fill="#23262c">' + rects + '</g></svg>'
    );
  }

  function line(label, cents, options) {
    const opts = options || {};
    const row = document.createElement('div');
    row.className = 'paper-line' + (opts.strong ? ' paper-total' : '');
    row.dataset.block = '';
    const name = document.createElement('span');
    name.textContent = label;
    const amount = document.createElement('bdi');
    amount.textContent = money(cents);
    row.append(name, amount);
    return row;
  }

  function buildPaper(data) {
    const paper = el.paper;
    paper.innerHTML = '';

    const inner = document.createElement('div');
    inner.className = 'paper-inner';

    const title = document.createElement('h2');
    title.className = 'paper-title';
    title.dataset.block = '';
    title.textContent = store.name;

    const address = document.createElement('p');
    address.className = 'paper-sub';
    address.dataset.block = '';
    address.textContent = store.address;

    const meta = document.createElement('p');
    meta.className = 'paper-meta';
    meta.dataset.block = '';
    meta.textContent = 'طلب #' + shortNumber(data.id) + ' · ' + (data.customer_name || 'عميل');

    const date = document.createElement('p');
    date.className = 'paper-meta';
    date.dataset.block = '';
    date.textContent = cairoDate(data.created_at);

    const rule1 = document.createElement('hr');
    rule1.className = 'paper-rule';
    rule1.dataset.block = '';
    rule1.dataset.rule = '';

    inner.append(title, address, meta, date, rule1);

    for (const item of data.items || []) {
      const row = document.createElement('div');
      row.className = 'paper-line';
      row.dataset.block = '';
      const name = document.createElement('span');
      name.textContent = item.quantity + ' × ' + item.product_name;
      const amount = document.createElement('bdi');
      amount.textContent = money(item.line_total_cents);
      row.append(name, amount);
      inner.append(row);
    }

    const rule2 = document.createElement('hr');
    rule2.className = 'paper-rule';
    rule2.dataset.block = '';
    rule2.dataset.rule = '';
    inner.append(rule2);

    const subtotal = data.subtotal_cents ?? data.total_cents;
    const tax = data.tax_cents ?? 0;
    const tip = data.tip_cents ?? 0;
    inner.append(line('المجموع الفرعي', subtotal));
    inner.append(line('ضريبة (' + Math.round(taxRate * 100) + '%)', tax));
    if (tip > 0) {
      inner.append(line('إكرامية (' + (data.tip_percent || 0) + '%)', tip));
    }
    inner.append(line('الإجمالي', data.total_cents, { strong: true }));

    const barcode = document.createElement('div');
    barcode.dataset.block = '';
    barcode.innerHTML = barcodeSVG(data.id);

    const number = document.createElement('p');
    number.className = 'paper-number';
    number.dataset.block = '';
    number.textContent = shortNumber(data.id);

    const foot = document.createElement('p');
    foot.className = 'paper-foot';
    foot.dataset.block = '';
    foot.textContent = store.footer;

    const teethBottom = document.createElement('span');
    teethBottom.className = 'paper-teeth paper-teeth--bottom';
    teethBottom.setAttribute('aria-hidden', 'true');

    const teethTop = document.createElement('span');
    teethTop.className = 'paper-teeth paper-teeth--top';
    teethTop.setAttribute('aria-hidden', 'true');

    inner.append(barcode, number, foot);
    paper.append(inner, teethBottom, teethTop);

    teethBottom.style.clipPath = teethPolygon(14);
    teethTop.style.clipPath = teethPolygon(14);
  }

  function teethPolygon(teeth) {
    const step = 100 / teeth;
    const points = ['0% 100%'];
    for (let i = 0; i < teeth; i++) {
      points.push((step * i + step / 2).toFixed(2) + '% 0%');
      points.push((step * (i + 1)).toFixed(2) + '% 100%');
    }
    return 'polygon(' + points.join(', ') + ')';
  }

  function buildTips(data) {
    el.tips.innerHTML = '';
    const chosen = Number(data.tip_percent || 0);
    for (const percent of tipOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tip-btn';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(percent === chosen));
      btn.disabled = true;
      btn.textContent = percent === 0 ? LABELS.tipNone : percent + '%';
      el.tips.append(btn);
    }
  }

  function setState(next) {
    state = next;
    el.printer.classList.toggle('is-printing', next === 'printing');
    el.status.textContent = LABELS[next] || '';
    el.action.textContent =
      next === 'ready' ? LABELS.print :
      next === 'printing' ? LABELS.printingBtn :
      next === 'printed' ? LABELS.tear : LABELS.again;
    el.action.disabled = next === 'printing';
  }

  function startJitter() {
    if (REDUCED) return;
    const tick = () => {
      el.printer.style.transform =
        'translate(' + ((Math.random() - 0.5) * 0.7).toFixed(2) + 'px,' +
        ((Math.random() - 0.5) * 0.7).toFixed(2) + 'px)';
      jitterFrame = requestAnimationFrame(tick);
    };
    jitterFrame = requestAnimationFrame(tick);
  }

  function stopJitter() {
    if (jitterFrame) cancelAnimationFrame(jitterFrame);
    jitterFrame = null;
    el.printer.style.transform = '';
  }

  function countUp(total, duration) {
    if (REDUCED) {
      el.display.textContent = money(total);
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      el.display.textContent = money(Math.round(total * t));
      if (t < 1 && state === 'printing') requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function print() {
    if (state !== 'ready') return;
    setState('printing');

    const paper = el.paper;
    paper.hidden = false;
    paper.classList.remove('is-shown-all');
    paper.querySelectorAll('[data-block]').forEach((node) => node.classList.remove('is-shown'));

    if (REDUCED) {
      paper.style.height = 'auto';
      paper.classList.add('is-shown-all');
      el.display.textContent = money(order.total_cents);
      setState('printed');
      return;
    }

    paper.style.height = 'auto';
    const fullHeight = paper.scrollHeight;
    const blocks = [...paper.querySelectorAll('[data-block]')];
    const steps = [];
    let cursor = 0;
    for (const block of blocks) {
      cursor += block.hasAttribute('data-rule') ? 240 : 72;
      steps.push({
        at: cursor,
        height: block.offsetTop + block.offsetHeight,
        block
      });
    }
    const scale = FEED_MS / Math.max(cursor, 1);
    paper.style.height = '0px';

    startJitter();
    countUp(order.total_cents, FEED_MS);

    const start = performance.now();
    const run = (now) => {
      const elapsed = now - start;
      let changed = false;
      for (const step of steps) {
        if (step.at * scale <= elapsed && !step.block.classList.contains('is-shown')) {
          step.block.classList.add('is-shown');
          paper.style.transition = 'height ' + Math.max(90, 72 * scale) + 'ms linear';
          paper.style.height = Math.min(step.height, fullHeight) + 'px';
          changed = true;
        }
      }
      if (elapsed < FEED_MS + 60) {
        feedFrame = requestAnimationFrame(run);
        return;
      }
      paper.style.transition = 'height 120ms ease-out';
      paper.style.height = fullHeight + 'px';
      paper.classList.add('is-shown-all');
      stopJitter();
      el.display.textContent = money(order.total_cents);
      setTimeout(() => setState('printed'), 140);
    };
    feedFrame = requestAnimationFrame(run);
  }

  /* ---------- السحب والقطع ---------- */
  function onPaperDown(event) {
    if (state !== 'printed' && state !== 'torn') return;
    el.paper.setPointerCapture(event.pointerId);
    drag = {
      startX: event.clientX,
      startY: event.clientY,
      baseLeft: 0,
      baseTop: 0,
      torn: state === 'torn'
    };
    if (state === 'torn') {
      const rect = el.paper.getBoundingClientRect();
      drag.baseLeft = rect.left;
      drag.baseTop = rect.top;
      drag.offsetX = 0;
      drag.offsetY = 0;
    }
    el.paper.classList.add('is-dragging');
  }

  function onPaperMove(event) {
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.torn) {
      const give = Math.min(Math.max(dy * 0.3, 0), GIVE);
      const lean = Math.max(-4, Math.min(4, dx * 0.06));
      el.paper.style.transform = 'translateY(' + give.toFixed(1) + 'px) rotate(' + lean.toFixed(2) + 'deg)';
      if (dy > TEAR_AT) tear(event.clientX, event.clientY);
      return;
    }

    drag.offsetX = dx;
    drag.offsetY = dy;
    const tilt = Math.max(-12, Math.min(12, dx * 0.07));
    el.paper.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + tilt.toFixed(2) + 'deg)';
  }

  function onPaperUp() {
    if (!drag) return;
    el.paper.classList.remove('is-dragging');
    if (!drag.torn) {
      el.paper.style.transition = 'transform 220ms cubic-bezier(.2,.8,.3,1)';
      el.paper.style.transform = 'translateY(0) rotate(0deg)';
      setTimeout(() => { el.paper.style.transition = ''; }, 240);
    } else {
      const tilt = Math.max(-9, Math.min(9, drag.offsetX * 0.05)) - 3;
      el.paper.style.transition = 'transform 180ms ease-out';
      el.paper.style.transform =
        'translate(' + (drag.offsetX + 6) + 'px,' + (drag.offsetY + 10) + 'px) rotate(' + tilt.toFixed(2) + 'deg)';
      setTimeout(() => { el.paper.style.transition = ''; }, 200);
    }
    drag = null;
  }

  function tear(clientX, clientY) {
    if (state === 'torn') return;
    const rect = el.paper.getBoundingClientRect();
    const paper = el.paper;

    el.stub.hidden = false;
    paper.classList.add('is-torn');
    paper.style.width = rect.width + 'px';
    paper.style.height = rect.height + 'px';
    paper.style.left = rect.left + 'px';
    paper.style.top = rect.top + 'px';
    paper.style.transform = 'none';
    paper.style.transition = 'none';

    if (navigator.vibrate) {
      try { navigator.vibrate(14); } catch (e) { /* مش كل المتصفحات بتسمح */ }
    }

    // نكمل نفس السحبة من غير ما نبدأ من الصفر، عشان الورقة ما تنطش
    drag = Number.isFinite(clientX)
      ? { startX: clientX, startY: clientY, baseLeft: rect.left, baseTop: rect.top, offsetX: 0, offsetY: 0, torn: true }
      : null;

    setState('torn');
  }

  function reset() {
    if (feedFrame) cancelAnimationFrame(feedFrame);
    stopJitter();
    const paper = el.paper;
    paper.classList.remove('is-torn', 'is-shown-all', 'is-dragging');
    paper.querySelectorAll('[data-block]').forEach((node) => node.classList.remove('is-shown'));
    paper.removeAttribute('style');
    paper.hidden = true;
    el.stub.hidden = true;
    el.display.textContent = REDUCED ? '0.00' : '0.00';
    drag = null;
    setState('ready');
  }

  el.action.addEventListener('click', () => {
    if (state === 'ready') print();
    else if (state === 'printed') tear(NaN, NaN);
    else if (state === 'torn') reset();
  });

  el.paper.addEventListener('pointerdown', onPaperDown);
  el.paper.addEventListener('pointermove', onPaperMove);
  el.paper.addEventListener('pointerup', onPaperUp);
  el.paper.addEventListener('pointercancel', onPaperUp);

  (async () => {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) {
      showError(el.error, 'مفيش رقم طلب في الرابط.');
      return;
    }

    try {
      const [orderRes, configRes] = await Promise.all([
        api('/api/orders/' + encodeURIComponent(id)),
        api('/api/config')
      ]);
      order = orderRes.order;
      store = configRes.store || store;
      taxRate = configRes.tax_rate ?? taxRate;
      tipOptions = configRes.tip_options || tipOptions;

      buildPaper(order);
      buildTips(order);
      el.display.textContent = '0.00';
      setState('ready');
      el.action.disabled = false;
      document.title = 'فاتورة #' + shortNumber(order.id) + ' — ' + store.name;
    } catch (e) {
      showError(el.error, e.message);
    }
  })();
})();
