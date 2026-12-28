/* toskystore — Core Shared State, Branding, Auth, Intro, Mandatory Review & API Helpers */
(function () {
  var KEYS = {
    products: 'tsk_products_v1',
    categories: 'tsk_categories_v1',
    branding: 'tsk_branding_v1',
    promo: 'tsk_promo_v1',
    plans: 'tsk_plans_v1',
    fee: 'tsk_panel_fee_v1',
    history: 'tsk_history_v1',
    reviews: 'tsk_reviews_v1',
    servers: 'tsk_servers_v1',
    wishlist: 'tsk_wishlist_v1',
    session: 'tsk_session_v1',
    introSeen: 'tsk_intro_seen_v1',
    pendingReview: 'tsk_pending_review_v1'
  };

  var DEFAULT_SEED = {
    branding: {
      storeName: 'toskystore',
      logoUrl: 'assets/logo-icon.jpg',
      heroBannerUrl: 'assets/hero-banner.jpg',
      introPosterUrl: 'assets/intro-poster.jpg',
      bioAvatarUrl: 'assets/logo-avatar.jpg'
    },
    promo: {
      active: true,
      badge: 'FLASH SALE',
      text: 'Bundle Website Custom + Logo Brand — Hemat 25%'
    },
    categories: ['Website', 'Desain', 'Tools', 'Bundle'],
    panelFee: 2000,
    plans: [
      { id: '1gb', label: '1GB', price: 1500, needsFee: false },
      { id: '2gb', label: '2GB', price: 2000, needsFee: false },
      { id: '3gb', label: '3GB', price: 2500, needsFee: false },
      { id: '4gb', label: '4GB', price: 3000, needsFee: false },
      { id: '5gb', label: '5GB', price: 4000, needsFee: true },
      { id: '6gb', label: '6GB', price: 4500, needsFee: true },
      { id: '7gb', label: '7GB', price: 5000, needsFee: true },
      { id: '8gb', label: '8GB', price: 5500, needsFee: true },
      { id: '9gb', label: '9GB', price: 6000, needsFee: true },
      { id: '10gb', label: '10GB', price: 6500, needsFee: true },
      { id: 'unli', label: 'Unlimited', price: 8000, needsFee: true }
    ],
    products: []
  };

  function lsGet(k, fallback) {
    try {
      var v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function lsSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function rp(n) {
    return 'Rp ' + Math.max(0, Math.round(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  function copyText(txt, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(okMsg || 'Tersalin!'); }).catch(fallbackCopy);
    } else fallbackCopy();
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(okMsg || 'Tersalin!'); } catch (e) { toast('Salin manual ya'); }
      ta.remove();
    }
  }

  // Load seed JSON once if products not yet cached
  function initStore(cb) {
    var existing = lsGet(KEYS.products, null);
    if (Array.isArray(existing) && existing.length > 0) {
      if (cb) cb();
      return;
    }
    fetch('data/products.json')
      .then(function (r) { return r.json(); })
      .then(function (seed) {
        if (!lsGet(KEYS.products, null)) lsSet(KEYS.products, seed.products || []);
        if (!lsGet(KEYS.categories, null)) lsSet(KEYS.categories, seed.categories || DEFAULT_SEED.categories);
        if (!lsGet(KEYS.branding, null)) lsSet(KEYS.branding, seed.branding || DEFAULT_SEED.branding);
        if (!lsGet(KEYS.promo, null)) lsSet(KEYS.promo, seed.promo || DEFAULT_SEED.promo);
        if (!lsGet(KEYS.plans, null)) lsSet(KEYS.plans, seed.plans || DEFAULT_SEED.plans);
        if (!lsGet(KEYS.fee, null)) lsSet(KEYS.fee, seed.panelFee || 2000);
        if (cb) cb();
      })
      .catch(function () { if (cb) cb(); });
  }

  function getBranding() { return lsGet(KEYS.branding, DEFAULT_SEED.branding); }
  function getPromo() { return lsGet(KEYS.promo, DEFAULT_SEED.promo); }
  function getCategories() { return lsGet(KEYS.categories, DEFAULT_SEED.categories); }
  function getProducts() { return lsGet(KEYS.products, []); }
  function getPlans() { return lsGet(KEYS.plans, DEFAULT_SEED.plans); }
  function getFee() { return Math.max(100, parseInt(lsGet(KEYS.fee, 2000), 10) || 2000); }
  function getHistory() { return lsGet(KEYS.history, []); }
  function getReviews() { return lsGet(KEYS.reviews, []); }
  function getServers() { return lsGet(KEYS.servers, []); }
  function getWishlist() { return lsGet(KEYS.wishlist, {}); }
  function getSession() { return lsGet(KEYS.session, null); }

  function hasVariants(p) { return !!(p && Array.isArray(p.variants) && p.variants.length > 0); }
  function getTotalStock(p) {
    if (hasVariants(p)) return p.variants.reduce(function (s, v) { return s + ((v.stocks || []).length); }, 0);
    return Array.isArray(p && p.stocks) ? p.stocks.length : 0;
  }
  function getMinPrice(p) {
    if (hasVariants(p)) return Math.min.apply(null, p.variants.map(function (v) { return Number(v.price) || 0; }));
    return Number(p && p.price) || 0;
  }
  function getProductReviews(productId, productName) {
    return getReviews().filter(function (r) {
      if (r.productId && r.productId === productId) return true;
      if (!r.productId && productName && (r.title || '').toLowerCase().indexOf(productName.toLowerCase()) === 0) return true;
      return false;
    });
  }
  function getRatingBadge(p) {
    var list = getProductReviews(p.id, p.name);
    if (!list.length) return '';
    var avg = (list.reduce(function (s, r) { return s + r.stars; }, 0) / list.length).toFixed(1);
    return '<span class="tag-orange">★ ' + avg + ' (' + list.length + ')</span>';
  }

  function applyBranding() {
    var b = getBranding();
    document.querySelectorAll('[data-brand-logo]').forEach(function (img) { img.src = b.logoUrl || 'assets/logo-icon.jpg'; });
    document.querySelectorAll('[data-hero-banner]').forEach(function (img) { img.src = b.heroBannerUrl || 'assets/hero-banner.jpg'; });
    document.querySelectorAll('[data-bio-avatar]').forEach(function (img) { img.src = b.bioAvatarUrl || 'assets/logo-avatar.jpg'; });
    var fav = document.querySelector('link[rel="icon"]');
    if (fav && b.logoUrl) fav.href = b.logoUrl;
  }

  function buildChrome(active) {
    var b = getBranding();
    var histCount = getHistory().length;
    var sess = getSession();
    var header = document.getElementById('siteHeader');
    if (header) {
      header.innerHTML =
        '<div class="container header-inner">' +
          '<a href="index.html" class="brand" id="secretLogoTrigger" aria-label="toskystore beranda">' +
            '<img class="brand-logo" data-brand-logo src="' + esc(b.logoUrl) + '" alt="logo">' +
            '<span>' + esc(b.storeName || 'toskystore') + '</span>' +
          '</a>' +
          '<nav class="desk-nav" aria-label="Navigasi utama">' +
            '<a class="nav-link' + (active === 'home' ? ' active' : '') + '" href="index.html">Home</a>' +
            '<a class="nav-link' + (active === 'katalog' ? ' active' : '') + '" href="katalog.html">Katalog</a>' +
            '<a class="nav-link' + (active === 'panel' ? ' active' : '') + '" href="panel.html">Panel</a>' +
            '<a class="nav-link' + (active === 'bio' ? ' active' : '') + '" href="bio.html">Bio</a>' +
          '</nav>' +
          '<div class="header-actions">' +
            '<a class="pill-btn" href="riwayat.html">LOG (' + histCount + ')</a>' +
            '<a class="pill-btn' + (sess ? ' orange' : '') + '" href="login.html">' + (sess ? esc(sess.name.split(' ')[0].toUpperCase()) : 'LOGIN') + '</a>' +
          '</div>' +
        '</div>';
    }
    var mnav = document.getElementById('mobileNav');
    if (mnav) {
      mnav.innerHTML =
        '<a href="index.html" class="' + (active === 'home' ? 'active' : '') + '">Home</a>' +
        '<a href="katalog.html" class="' + (active === 'katalog' ? 'active' : '') + '">Katalog</a>' +
        '<a href="panel.html" class="' + (active === 'panel' ? 'active' : '') + '">Panel</a>' +
        '<a href="riwayat.html" class="' + (active === 'riwayat' ? 'active' : '') + '">Log (' + histCount + ')</a>';
    }
    var footer = document.getElementById('siteFooter');
    if (footer) {
      footer.innerHTML =
        '<div class="container footer-inner">' +
          '<span>© 2026 ' + esc(b.storeName || 'toskystore') + '</span>' +
          '<a href="https://wa.me/' + esc(window.TOSKY_CONFIG.waNumber) + '" target="_blank" rel="noopener noreferrer">WhatsApp Resmi</a>' +
        '</div>';
    }
    bindSecretAdmin();
    applyBranding();
  }

  // Hidden Admin Trigger: Tap logo 5x fast (no accidental refresh!) or Ctrl+Shift+A
  function bindSecretAdmin() {
    var logo = document.getElementById('secretLogoTrigger');
    var taps = 0;
    var resetTimer = null;
    var navTimer = null;
    if (logo) {
      logo.addEventListener('click', function (e) {
        e.preventDefault();
        taps++;
        clearTimeout(resetTimer);
        clearTimeout(navTimer);
        if (taps >= 5) {
          taps = 0;
          window.location.href = 'admin.html';
          return;
        }
        if (taps === 1) {
          navTimer = setTimeout(function () {
            if (taps === 1) window.location.href = 'index.html';
          }, 360);
        }
        resetTimer = setTimeout(function () { taps = 0; }, 1500);
      });
    }
    if (!bindSecretAdmin._bound) {
      bindSecretAdmin._bound = true;
      document.addEventListener('keydown', function (e) {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          window.location.href = 'admin.html';
        }
      });
    }
  }

  // Intro Splash Screen (shows once per session, ~3.5s, tap to skip)
  function runIntroIfNeeded() {
    if (sessionStorage.getItem(KEYS.introSeen) === '1') return;
    sessionStorage.setItem(KEYS.introSeen, '1');
    var b = getBranding();
    var wrap = document.createElement('div');
    wrap.className = 'intro-splash';
    wrap.setAttribute('role', 'status');
    wrap.innerHTML =
      '<div class="intro-poster-wrap"><img src="' + esc(b.introPosterUrl || 'assets/intro-poster.jpg') + '" alt="Intro toskystore"></div>' +
      '<div class="intro-bar-box">' +
        '<div class="intro-bar-meta"><span>MEMUAT TOSKYSTORE</span><span id="introPct">0%</span></div>' +
        '<div class="intro-bar-track"><div class="intro-bar-fill" id="introFill"></div></div>' +
      '</div>';
    document.body.prepend(wrap);
    var fill = wrap.querySelector('#introFill');
    var pct = wrap.querySelector('#introPct');
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dur = reduced ? 280 : 3200;
    var start = performance.now();
    var closed = false;
    function close() {
      if (closed) return;
      closed = true;
      fill.style.transform = 'scaleX(1)';
      pct.textContent = '100%';
      wrap.classList.add('done');
      setTimeout(function () { wrap.remove(); }, 520);
    }
    wrap.addEventListener('click', close);
    function tick(now) {
      if (closed) return;
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 2);
      fill.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      pct.textContent = Math.round(eased * 100) + '%';
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(close, 350);
    }
    requestAnimationFrame(tick);
  }

  // Mandatory Rating & Comment Modal (locked until submitted)
  function ensureReviewModal() {
    if (document.getElementById('tskReviewModal')) return;
    var el = document.createElement('div');
    el.className = 'modal-backdrop';
    el.id = 'tskReviewModal';
    el.setAttribute('data-open', 'false');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.style.zIndex = '110';
    el.innerHTML =
      '<div class="modal-card">' +
        '<div class="p-top"><h3 style="font-size:1.05rem; font-weight:900;">Wajib Beri Rating &amp; Ulasan</h3><span class="tag-orange">WAJIB</span></div>' +
        '<p id="tskRevOrderLbl" style="font-family:var(--mono); font-size:0.74rem; color:var(--muted);"></p>' +
        '<div class="star-row" id="tskRevStars">' +
          [1,2,3,4,5].map(function (n) { return '<button type="button" class="star-btn" data-star="' + n + '" aria-label="' + n + ' bintang">★</button>'; }).join('') +
        '</div>' +
        '<div id="tskRevHint" style="text-align:center; font-family:var(--mono); font-size:0.72rem; font-weight:800;">Pilih 1 sampai 5 bintang</div>' +
        '<div><label class="field-label" for="tskRevName">Nama Pembeli</label><input id="tskRevName" class="input" maxlength="32" placeholder="Nama kamu"></div>' +
        '<div><label class="field-label" for="tskRevComment">Komentar (Puas / Tidak Puas)</label><textarea id="tskRevComment" class="textarea" maxlength="280" placeholder="Tulis pengalamanmu setelah order..."></textarea></div>' +
        '<div class="err-text" id="tskRevErr">Isi nama pembeli, pilih 1–5 bintang, dan tulis komentar minimal 3 huruf.</div>' +
        '<button type="button" class="btn btn-orange" id="tskRevSubmit" style="width:100%;">Kirim Rating &amp; Komentar</button>' +
      '</div>';
    document.body.appendChild(el);
    var selectedStar = 0;
    var labels = ['', '1/5 — Kurang puas', '2/5 — Cukup', '3/5 — Lumayan', '4/5 — Puas', '5/5 — Sangat puas!'];
    el.querySelector('#tskRevStars').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-star]');
      if (!b) return;
      selectedStar = parseInt(b.getAttribute('data-star'), 10) || 0;
      el.querySelectorAll('.star-btn').forEach(function (x) {
        x.classList.toggle('on', parseInt(x.getAttribute('data-star'), 10) <= selectedStar);
      });
      el.querySelector('#tskRevHint').textContent = labels[selectedStar];
      el.querySelector('#tskRevErr').style.display = 'none';
    });
    el.querySelector('#tskRevSubmit').addEventListener('click', function () {
      var pr = lsGet(KEYS.pendingReview, null);
      var buyer = el.querySelector('#tskRevName').value.trim();
      var comment = el.querySelector('#tskRevComment').value.trim();
      if (!buyer || !selectedStar || comment.length < 3) {
        el.querySelector('#tskRevErr').style.display = 'block';
        return;
      }
      var list = getReviews();
      list.unshift({
        orderId: (pr && pr.orderId) || 'ORDER',
        productId: (pr && pr.productId) || '',
        buyer: buyer,
        title: (pr && pr.title) || 'Pembelian',
        stars: selectedStar,
        comment: comment,
        time: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
      });
      lsSet(KEYS.reviews, list);
      localStorage.removeItem(KEYS.pendingReview);
      el.setAttribute('data-open', 'false');
      selectedStar = 0;
      toast('Terima kasih! Ulasanmu tersimpan.');
      if (typeof ensureReviewModal._onDone === 'function') {
        var cb = ensureReviewModal._onDone;
        ensureReviewModal._onDone = null;
        cb();
      }
    });
  }

  function openReviewModal(orderId, title, productId, onDone) {
    if (getReviews().some(function (r) { return r.orderId === orderId; })) { if (onDone) onDone(); return; }
    ensureReviewModal();
    lsSet(KEYS.pendingReview, { orderId: orderId, title: title, productId: productId || '' });
    ensureReviewModal._onDone = onDone || null;
    var el = document.getElementById('tskReviewModal');
    var sess = getSession();
    el.querySelector('#tskRevOrderLbl').textContent = 'Pesanan: ' + title + ' (' + orderId + ')';
    el.querySelector('#tskRevName').value = sess ? sess.name : '';
    el.querySelector('#tskRevComment').value = '';
    el.querySelector('#tskRevErr').style.display = 'none';
    el.querySelector('#tskRevHint').textContent = 'Pilih 1 sampai 5 bintang';
    el.querySelectorAll('.star-btn').forEach(function (x) { x.classList.remove('on'); });
    el.setAttribute('data-open', 'true');
  }

  function cardHTML(p) {
    var stok = getTotalStock(p);
    var vBadge = hasVariants(p) ? '<span class="tag-white">' + p.variants.length + ' VARIAN</span>' : '';
    var rBadge = getRatingBadge(p);
    var priceTxt = hasVariants(p) ? 'Mulai ' + rp(getMinPrice(p)) : rp(p.price);
    var wish = !!getWishlist()[p.id];
    return '<article class="card">' +
      (p.photo ? '<img class="p-thumb" src="' + esc(p.photo) + '" alt="' + esc(p.name) + '">' : '') +
      '<div class="p-top"><span class="tag-orange">' + esc(p.cat) + '</span>' +
      '<button type="button" class="wish-btn" data-wish="' + esc(p.id) + '" aria-pressed="' + (wish ? 'true' : 'false') + '">' + (wish ? '♥' : '♡') + '</button></div>' +
      '<h3 class="p-title">' + esc(p.name) + '</h3>' +
      '<p class="p-desc">' + esc(p.desc) + '</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">' +
        (stok > 0 ? '<span class="tag-dark">STOK: ' + stok + '</span>' : '<span class="tag-orange">HABIS — VIA WA</span>') +
        vBadge + rBadge +
      '</div>' +
      '<div>' + (p.old ? '<span class="p-strike">' + rp(p.old) + '</span>' : '') + '<span class="p-price">' + priceTxt + '</span></div>' +
      '<div class="p-actions">' +
        '<a class="btn btn-white btn-sm" href="detail.html?id=' + encodeURIComponent(p.id) + '">Detail</a>' +
        '<a class="btn btn-orange btn-sm" href="checkout.html?id=' + encodeURIComponent(p.id) + '">Beli</a>' +
      '</div></article>';
  }

  // Global wishlist handler
  document.addEventListener('click', function (e) {
    var wb = e.target.closest('[data-wish]');
    if (!wb) return;
    var id = wb.getAttribute('data-wish');
    var w = getWishlist();
    w[id] = !w[id];
    lsSet(KEYS.wishlist, w);
    wb.setAttribute('aria-pressed', w[id] ? 'true' : 'false');
    wb.textContent = w[id] ? '♥' : '♡';
    toast(w[id] ? 'Disimpan ke wishlist' : 'Dihapus dari wishlist');
  });

  // Payment Gateway Serverless Proxy helper
  async function apiTrx(action, body) {
    var res = await fetch('/api/trx/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || 'Gagal menghubungi server pembayaran');
    return data;
  }

  window.TSK = {
    KEYS: KEYS,
    lsGet: lsGet,
    lsSet: lsSet,
    rp: rp,
    esc: esc,
    toast: toast,
    copyText: copyText,
    initStore: initStore,
    getBranding: getBranding,
    getPromo: getPromo,
    getCategories: getCategories,
    getProducts: getProducts,
    getPlans: getPlans,
    getFee: getFee,
    getHistory: getHistory,
    getReviews: getReviews,
    getServers: getServers,
    getSession: getSession,
    hasVariants: hasVariants,
    getTotalStock: getTotalStock,
    getMinPrice: getMinPrice,
    getProductReviews: getProductReviews,
    getRatingBadge: getRatingBadge,
    buildChrome: buildChrome,
    applyBranding: applyBranding,
    runIntroIfNeeded: runIntroIfNeeded,
    openReviewModal: openReviewModal,
    cardHTML: cardHTML,
    apiTrx: apiTrx
  };
})();
