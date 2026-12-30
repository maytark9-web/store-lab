/* ============================================================
   هيرو "علاقة الهدوم" — HTML/CSS/JS عادي، من غير أي مكتبة.
   الفكرة: قطع معلّقة على علاقة خشب، بتتحرك بالفيزياء،
   وبتلف للزبون لما تقف عليها، وبتتقلب تشوف ضهرها.
   الصور: مفيش صور — كل قطعة مرسومة SVG. لو حطيت رابط صورة
   في image / backImage / sideImage بتستخدم الصورة بدل الرسمة.
   ============================================================ */

(function () {
  'use strict';

  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- بيانات القطع (نفس شكل بيانات المكوّن الأصلي) ---------- */
  const GARMENTS = [
    {
      id: 'tee-bone',
      name: 'تيشيرت تجريبي · بيج',
      kind: 'tee',
      color: '#EFEBE2',
      tag: '240 ج.م',
      description: 'قطعة تجريبية للعرض على العلاقة. غيّر الاسم واللون والسعر من مصفوفة البيانات في rail-hero.js.',
      details: ['قطن ٢٤٠ جرام', 'قصّة عادية', 'تطريز صغير على الصدر'],
      image: null, backImage: null, sideImage: null
    },
    {
      id: 'hoodie-grey',
      name: 'هودي تجريبي · رمادي',
      kind: 'hoodie',
      color: '#A0A5AB',
      tag: '420 ج.م',
      description: 'هودي تجريبي بجيب قدامي ورباط كابوتشا. بياناته هنا مجرد مثال.',
      details: ['فليس ٤٠٠ جرام', 'جيب كانجرو', 'كابوتشا مبطّنة'],
      image: null, backImage: null, sideImage: null
    },
    {
      id: 'shirt-sky',
      name: 'قميص تجريبي · سماوي',
      kind: 'shirt',
      color: '#A3D3EB',
      tag: '380 ج.م',
      description: 'قميص تجريبي بياقة وأزرار. جرّب تسحبه على العلاقة وتشوف اللي جنبه بيتحرك.',
      details: ['قطن أوكسفورد', 'ياقة بزر', 'جيب على الصدر'],
      image: null, backImage: null, sideImage: null
    },
    {
      id: 'knit-olive',
      name: 'تريكو تجريبي · زيتي',
      kind: 'knit',
      color: '#758151',
      tag: '520 ج.م',
      description: 'تريكو تجريبي صوف بزرار خشب. ألوانه هادية عشان تبان على العلاقة.',
      details: ['صوف', 'زرار خشب', 'رقبة V'],
      image: null, backImage: null, sideImage: null
    },
    {
      id: 'jacket-navy',
      name: 'جاكيت تجريبي · كحلي',
      kind: 'jacket',
      color: '#2B3A55',
      tag: '690 ج.م',
      description: 'جاكيت تجريبي بسحاب. أتقل قطعة على العلاقة، جرّب تحرّكها بسرعة.',
      details: ['مبطّن', 'سحاب معدني', 'جيبين'],
      image: null, backImage: null, sideImage: null
    },
    {
      id: 'tee-ink',
      name: 'تيشيرت تجريبي · أسود',
      kind: 'tee',
      color: '#22252A',
      tag: '260 ج.م',
      description: 'تيشيرت تجريبي أسود. آخر قطعة على اليمين.',
      details: ['قطن ٢٤٠ جرام', 'قصّة واسعة', 'طبعة صغيرة'],
      image: null, backImage: null, sideImage: null
    }
  ];

  /* ---------- رسم القطع ---------- */
  function shade(hex, amount) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    let r = (n >> 16) & 255;
    let g = (n >> 8) & 255;
    let b = n & 255;
    r = Math.min(255, Math.max(0, r + amount));
    g = Math.min(255, Math.max(0, g + amount));
    b = Math.min(255, Math.max(0, b + amount));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  const BODY = {
    tee: 'M38 20 C46 30 74 30 82 20 L97 27 L110 47 L92 57 L84 48 L84 124 C72 130 48 130 36 124 L36 48 L28 57 L10 47 L23 27 Z',
    knit: 'M38 20 C46 29 74 29 82 20 L98 27 L111 90 L95 96 L85 62 L85 124 C72 130 48 130 35 124 L35 62 L25 96 L9 90 L22 27 Z',
    hoodie: 'M38 20 C46 29 74 29 82 20 L97 27 L110 47 L92 57 L84 48 L84 126 C72 132 48 132 36 126 L36 48 L28 57 L10 47 L23 27 Z',
    shirt: 'M38 20 C46 29 74 29 82 20 L98 27 L111 90 L95 96 L85 62 L85 124 C72 130 48 130 35 124 L35 62 L25 96 L9 90 L22 27 Z',
    jacket: 'M38 20 C46 29 74 29 82 20 L97 27 L110 47 L92 57 L84 48 L84 126 C72 132 48 132 36 126 L36 48 L28 57 L10 47 L23 27 Z'
  };

  function detailsFor(kind, face, color) {
    const line = shade(color, -55);
    const soft = shade(color, -25);
    if (face === 'back') {
      return (
        '<path d="M38 24 C46 32 74 32 82 24" fill="none" stroke="' + soft + '" stroke-width="1.6"/>' +
        '<rect x="55" y="40" width="10" height="6" rx="1" fill="' + line + '" opacity=".65"/>'
      );
    }
    switch (kind) {
      case 'tee':
        return (
          '<path d="M40 22 C48 31 72 31 80 22" fill="none" stroke="' + line + '" stroke-width="2"/>' +
          '<path d="M36 122 C50 127 70 127 84 122" fill="none" stroke="' + soft + '" stroke-width="1.4"/>'
        );
      case 'hoodie':
        return (
          '<path d="M42 20 C44 7 76 7 78 20 C70 27 50 27 42 20 Z" fill="' + soft + '" stroke="' + line + '" stroke-width="1.6"/>' +
          '<path d="M45 92 L75 92 L73 116 L47 116 Z" fill="none" stroke="' + line + '" stroke-width="1.6"/>' +
          '<path d="M52 28 L50 56" stroke="' + line + '" stroke-width="1.6" fill="none"/>' +
          '<path d="M68 28 L70 56" stroke="' + line + '" stroke-width="1.6" fill="none"/>'
        );
      case 'shirt':
        return (
          '<path d="M40 20 L57 21 L53 35 Z" fill="' + soft + '" stroke="' + line + '" stroke-width="1.4"/>' +
          '<path d="M80 20 L63 21 L67 35 Z" fill="' + soft + '" stroke="' + line + '" stroke-width="1.4"/>' +
          '<path d="M60 35 L60 122" stroke="' + line + '" stroke-width="1.8"/>' +
          '<circle cx="60" cy="52" r="1.8" fill="' + line + '"/>' +
          '<circle cx="60" cy="76" r="1.8" fill="' + line + '"/>' +
          '<circle cx="60" cy="100" r="1.8" fill="' + line + '"/>'
        );
      case 'jacket':
        return (
          '<path d="M40 20 L60 27 L54 46 Z" fill="' + soft + '" stroke="' + line + '" stroke-width="1.4"/>' +
          '<path d="M80 20 L60 27 L66 46 Z" fill="' + soft + '" stroke="' + line + '" stroke-width="1.4"/>' +
          '<path d="M60 27 L60 128" stroke="' + line + '" stroke-width="2.6"/>' +
          '<path d="M46 96 L46 112 M74 96 L74 112" stroke="' + line + '" stroke-width="1.4"/>'
        );
      default:
        return (
          '<path d="M38 20 C46 29 74 29 82 20" fill="none" stroke="' + line + '" stroke-width="2"/>' +
          '<path d="M35 116 L85 116" stroke="' + soft + '" stroke-width="1.4"/>' +
          '<path d="M35 120 L85 120" stroke="' + soft + '" stroke-width="1.4"/>'
        );
    }
  }

  function garmentSVG(item, face) {
    const color = item.color || '#d9d9d9';
    const body = BODY[item.kind] || BODY.tee;
    const stroke = shade(color, -60);
    const side = face === 'side';
    const group = side
      ? '<g transform="translate(60 0) scale(0.52 1) translate(-60 0)">'
      : '<g>';
    return (
      '<svg viewBox="0 0 120 140" role="img" aria-hidden="true">' +
      group +
      '<path d="' + body + '" fill="' + color + '" stroke="' + stroke + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="' + body + '" fill="none" stroke="' + shade(color, 30) + '" stroke-width="1" opacity=".35"/>' +
      detailsFor(item.kind, face, color) +
      '</g></svg>'
    );
  }

  function faceMarkup(item, face) {
    const src = face === 'front' ? item.image : face === 'back' ? item.backImage : item.sideImage;
    if (src) {
      return '<img src="' + src + '" alt="" loading="lazy" />';
    }
    return garmentSVG(item, face);
  }

  const LABELS = {
    rail: 'تشكيلة على العلاقة — اسحب القطع أو اضغط عليها',
    close: 'اقفل',
    shop: 'روح للمنتجات',
    views: { front: 'أمام', back: 'ورا', side: 'جانب' }
  };

  /* ---------- العلاقة ---------- */
  function Rail(root) {
    this.root = root;
    this.track = root.querySelector('[data-rail-track]');
    this.width = 0;
    this.itemW = 108;
    this.slots = [];
    this.dragging = null;
    this.hovered = null;
    this.lastFocus = null;
    this.autoplayTimer = null;
    this.autoplayIndex = 0;
    this.items = GARMENTS.map(function (g, i) {
      return { g: g, index: i, x: 0, vx: 0, angle: 0, av: 0, order: i, lift: 0, liftTarget: 0, el: null, swing: null };
    });
    this.build();
    this.bind();
    this.measure(true);
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    this.startAutoplay();
  }

  Rail.prototype.build = function () {
    const self = this;
    const frag = document.createDocumentFragment();

    this.items.forEach(function (item, i) {
      const li = document.createElement('li');
      li.className = 'rail-item';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-label', item.g.name + '، ' + item.g.tag);
      li.setAttribute('aria-selected', 'false');
      li.tabIndex = i === 0 ? 0 : -1;
      li.dataset.index = String(i);

      li.innerHTML =
        '<div class="rail-swing">' +
          '<svg class="rail-hanger" viewBox="0 0 120 44" aria-hidden="true">' +
            '<path class="hook" d="M60 16 C60 6 70 6 70 12 C70 16 64 16 62 14"/>' +
            '<path class="bar" d="M20 36 L60 14 L100 36"/>' +
            '<path class="bar-shade" d="M24 37 L60 17 L96 37"/>' +
          '</svg>' +
          '<div class="rail-garment">' +
            '<div class="rail-face rail-face--front">' + faceMarkup(item.g, 'front') + '</div>' +
            '<div class="rail-face rail-face--back">' + faceMarkup(item.g, 'back') + '</div>' +
          '</div>' +
        '</div>' +
        '<span class="rail-price">' + item.g.tag + '</span>';

      item.el = li;
      item.swing = li.querySelector('.rail-swing');
      frag.append(li);
    });

    this.track.innerHTML = '';
    this.track.append(frag);
    this.root.querySelector('[data-rail-count]').textContent = String(this.items.length);
  };

  Rail.prototype.bind = function () {
    const self = this;

    this.items.forEach(function (item) {
      const el = item.el;

      el.addEventListener('pointerdown', function (e) { self.onDown(item, e); });
      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        self.hovered = item;
        el.classList.add('is-hover');
        item.liftTarget = -6;
        self.stopAutoplay();
      });
      el.addEventListener('pointerleave', function () {
        if (self.hovered === item) self.hovered = null;
        el.classList.remove('is-hover');
        item.liftTarget = 0;
        self.startAutoplay();
      });

      el.addEventListener('keydown', function (e) { self.onKey(item, e); });
      el.addEventListener('focus', function () {
        self.items.forEach(function (other) {
          other.el.tabIndex = other === item ? 0 : -1;
        });
        self.stopAutoplay();
      });
      el.addEventListener('blur', function () { self.startAutoplay(); });
    });

    window.addEventListener('pointermove', function (e) { self.onMove(e); }, { passive: true });
    window.addEventListener('pointerup', function (e) { self.onUp(e); });
    window.addEventListener('pointercancel', function (e) { self.onUp(e); });

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { self.measure(true); }, 120);
    });
  };

  Rail.prototype.measure = function (snap) {
    this.width = this.track.clientWidth || this.root.clientWidth;
    const styles = getComputedStyle(this.root);
    const w = parseFloat(styles.getPropertyValue('--rail-item-w'));
    if (w > 0) this.itemW = w;

    const n = this.items.length;
    const pad = this.itemW * 0.62;
    const usable = Math.max(this.width - pad * 2, this.itemW);
    const spread = usable / Math.max(1, n - 1 || 1);
    const gap = Math.max(this.itemW * 0.96, Math.min(this.itemW * 1.35, spread));
    const total = gap * (n - 1);
    const start = (this.width - total) / 2;

    this.slots = this.items.map(function (_, i) { return start + i * gap; });
    this.minGap = this.itemW * 0.94;

    if (snap) {
      const self = this;
      this.items.forEach(function (item) {
        item.x = self.slots[item.order];
        item.vx = 0;
      });
      this.paint();
    }
  };

  Rail.prototype.onDown = function (item, e) {
    if (e.button !== undefined && e.button !== 0) return;
    this.dragging = item;
    item.dragging = true;
    item.el.classList.add('is-dragging');
    item.el.setPointerCapture && item.el.setPointerCapture(e.pointerId);
    this.dragStartX = e.clientX;
    this.dragOrigin = item.x;
    this.dragMoved = 0;
    this.dragStartTime = performance.now();
    this.dragPointerType = e.pointerType || 'mouse';
    item.liftTarget = -8;
    this.stopAutoplay();
  };

  Rail.prototype.onMove = function (e) {
    const item = this.dragging;
    if (!item) return;
    const dx = e.clientX - this.dragStartX;
    this.dragMoved = Math.max(this.dragMoved, Math.abs(dx));
    const min = this.itemW * 0.5;
    const max = this.width - this.itemW * 0.5;
    item.x = Math.max(min, Math.min(max, this.dragOrigin + dx));
    item.vx = (e.movementX || 0) * 0.6;
    this.pushNeighbours(item);
  };

  Rail.prototype.pushNeighbours = function (dragged) {
    const minGap = this.minGap || this.itemW * 0.94;
    const others = this.items.filter(function (i) { return i !== dragged; });

    for (let pass = 0; pass < 3; pass++) {
      others.sort(function (a, b) { return a.x - b.x; });
      let moved = false;
      for (const other of others) {
        const gap = other.x - dragged.x;
        if (Math.abs(gap) < minGap) {
          const dir = gap >= 0 ? 1 : -1;
          other.x = dragged.x + dir * minGap;
          other.vx = 0;
          moved = true;
        }
        other.x = Math.max(this.itemW * 0.5, Math.min(this.width - this.itemW * 0.5, other.x));
      }
      if (!moved) break;
    }
  };

  Rail.prototype.onUp = function (e) {
    const item = this.dragging;
    if (!item) return;
    this.dragging = null;
    item.dragging = false;
    item.el.classList.remove('is-dragging');
    item.liftTarget = 0;

    // الترتيب الجديد بيتحدد بأقرب مكان في العلاقة، مش بمقارنة الإحداثيات،
    // عشان القطعة اللي بتتسحب تقدر تعدّي اللي جنبها.
    let nearest = 0;
    let nearestDistance = Infinity;
    const draggedX = item.x;
    this.slots.forEach(function (slotX, idx) {
      const distance = Math.abs(slotX - draggedX);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = idx;
      }
    });

    const rest = this.items
      .filter(function (it) { return it !== item; })
      .sort(function (a, b) { return a.x - b.x; });
    rest.splice(nearest, 0, item);
    rest.forEach(function (it, idx) { it.order = idx; });

    const elapsed = performance.now() - this.dragStartTime;
    const isTap = this.dragMoved < 6 && elapsed < 600;
    if (isTap) this.activate(item, this.dragPointerType);

    this.startAutoplay();
  };

  Rail.prototype.activate = function (item, pointerType) {
    const turned = item.el.classList.contains('is-turned');
    if (pointerType !== 'mouse' && !turned) {
      item.el.classList.add('is-turned');
      item.el.setAttribute('aria-selected', 'true');
      return;
    }
    this.openModal(item);
  };

  Rail.prototype.onKey = function (item, e) {
    const list = this.items;
    const i = list.indexOf(item);
    let next = null;

    if (e.key === 'ArrowLeft') next = list[i + 1];
    else if (e.key === 'ArrowRight') next = list[i - 1];
    else if (e.key === 'Home') next = list[0];
    else if (e.key === 'End') next = list[list.length - 1];
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.openModal(item);
      return;
    } else {
      return;
    }

    e.preventDefault();
    if (next) next.el.focus();
  };

  /* ---------- النافذة ---------- */
  Rail.prototype.buildModal = function () {
    if (this.modal) return;
    const modal = document.createElement('div');
    modal.className = 'rail-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'rail-modal-name');
    modal.innerHTML =
      '<div class="rail-modal-card" tabindex="-1">' +
        '<div class="rail-modal-top">' +
          '<div>' +
            '<h3 class="rail-modal-name" id="rail-modal-name"></h3>' +
            '<p class="rail-modal-price"></p>' +
          '</div>' +
          '<button type="button" class="rail-modal-close">' + LABELS.close + '</button>' +
        '</div>' +
        '<div class="rail-modal-stage"></div>' +
        '<div class="rail-views" role="group" aria-label="شكل القطعة">' +
          '<button type="button" data-view="front" aria-pressed="true">' + LABELS.views.front + '</button>' +
          '<button type="button" data-view="back" aria-pressed="false">' + LABELS.views.back + '</button>' +
          '<button type="button" data-view="side" aria-pressed="false">' + LABELS.views.side + '</button>' +
        '</div>' +
        '<p class="rail-modal-desc"></p>' +
        '<ul class="rail-modal-details"></ul>' +
        '<a class="btn ghost" href="#products" data-modal-shop>' + LABELS.shop + '</a>' +
      '</div>';

    document.body.append(modal);
    this.modal = modal;

    const self = this;
    modal.querySelector('.rail-modal-close').addEventListener('click', function () { self.closeModal(); });
    modal.addEventListener('pointerdown', function (e) {
      if (e.target === modal) self.closeModal();
    });
    modal.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        modal.querySelectorAll('[data-view]').forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        self.showView(btn.dataset.view);
      });
    });
    modal.querySelector('[data-modal-shop]').addEventListener('click', function () { self.closeModal(); });
    this.onModalKey = function (e) { self.handleModalKey(e); };
  };

  Rail.prototype.showView = function (view) {
    if (!this.modalItem) return;
    const stage = this.modal.querySelector('.rail-modal-stage');
    stage.innerHTML = faceMarkup(this.modalItem.g, view);
  };

  Rail.prototype.openModal = function (item) {
    this.buildModal();
    this.modalItem = item;
    this.lastFocus = document.activeElement;

    const modal = this.modal;
    modal.querySelector('.rail-modal-name').textContent = item.g.name;
    modal.querySelector('.rail-modal-price').textContent = item.g.tag;
    modal.querySelector('.rail-modal-desc').textContent = item.g.description || '';

    const list = modal.querySelector('.rail-modal-details');
    list.innerHTML = '';
    (item.g.details || []).forEach(function (detail) {
      const li = document.createElement('li');
      li.textContent = detail;
      list.append(li);
    });

    modal.querySelectorAll('[data-view]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === 'front'));
    });
    this.showView('front');

    modal.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', this.onModalKey);
    modal.querySelector('.rail-modal-close').focus();
    this.stopAutoplay();
  };

  Rail.prototype.closeModal = function () {
    if (!this.modal || !this.modal.classList.contains('is-open')) return;
    this.modal.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', this.onModalKey);
    const back = this.lastFocus && this.lastFocus.focus ? this.lastFocus : null;
    if (back) back.focus();
    this.modalItem = null;
    this.startAutoplay();
  };

  Rail.prototype.handleModalKey = function (e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.closeModal();
      return;
    }
    if (e.key !== 'Tab') return;

    const focusables = this.modal.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  /* ---------- الحركة ---------- */
  Rail.prototype.paint = function () {
    const self = this;
    this.items.forEach(function (item) {
      item.el.style.transform = 'translate3d(' + item.x.toFixed(2) + 'px,0,0)';
      item.swing.style.transform =
        'translateY(' + item.lift.toFixed(2) + 'px) rotate(' + item.angle.toFixed(2) + 'deg)';
    });
  };

  Rail.prototype.step = function (dt) {
    const self = this;
    this.items.forEach(function (item) {
      item.lift += (item.liftTarget - item.lift) * Math.min(1, dt * 12);
      if (item.dragging) return;
      const target = self.slots[item.order];
      item.vx += (target - item.x) * 55 * dt;
      item.vx *= Math.max(0, 1 - 9 * dt);
      item.x += item.vx * dt;
    });

    // حدود العلاقة بس. منع التراكب بيحصل وقت السحب (pushNeighbours)؛
    // بعد ما تسيب، كل قطعة بترجع لمكانها، فلو اتنين بيتبادلوا أماكنهم
    // بيعدّوا جنب بعض بدل ما يتزاحموا.
    const lo = this.itemW * 0.5;
    const hi = this.width - this.itemW * 0.5;
    this.items.forEach(function (item) {
      if (item.x < lo) { item.x = lo; if (item.vx < 0) item.vx = 0; }
      if (item.x > hi) { item.x = hi; if (item.vx > 0) item.vx = 0; }
    });

    // التمايل
    this.items.forEach(function (item) {
      if (REDUCED) { item.angle = 0; item.av = 0; return; }
      if (item.dragging) {
        const targetAngle = Math.max(-9, Math.min(9, -item.vx * 0.04));
        item.angle += (targetAngle - item.angle) * Math.min(1, dt * 10);
        item.av = 0;
      } else {
        item.av += (-26 * item.angle - 5.5 * item.av) * dt;
        item.angle += item.av * dt;
      }
    });
  };

  Rail.prototype.loop = function (now) {
    const last = this.lastTime || now;
    let dt = (now - last) / 1000;
    if (!isFinite(dt) || dt <= 0) dt = 0.016;
    dt = Math.min(dt, 0.05);
    this.lastTime = now;

    this.step(dt);
    this.paint();
    requestAnimationFrame(this.loop);
  };

  /* ---------- التشغيل التلقائي ---------- */
  Rail.prototype.startAutoplay = function () {
    if (REDUCED || this.autoplayTimer) return;
    const self = this;
    this.autoplayTimer = setInterval(function () {
      if (self.dragging || self.modal && self.modal.classList.contains('is-open')) return;
      const item = self.items[self.autoplayIndex % self.items.length];
      self.autoplayIndex += 1;
      if (!item || self.hovered) return;
      item.el.classList.add('is-hover');
      item.liftTarget = -6;
      setTimeout(function () {
        if (self.hovered === item) return;
        item.el.classList.remove('is-hover');
        item.liftTarget = 0;
      }, 1500);
    }, 3800);
  };

  Rail.prototype.stopAutoplay = function () {
    if (!this.autoplayTimer) return;
    clearInterval(this.autoplayTimer);
    this.autoplayTimer = null;
  };

  /* ---------- التشغيل ---------- */
  function init() {
    const root = document.querySelector('[data-rail]');
    if (!root) return;
    const rail = new Rail(root);
    window.__storeLabRail = rail; // للتجربة من الكونسول
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
