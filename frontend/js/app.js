(function () {
  const STOREFRONT_API_KEY = 'gehad_web_storefront_2026';

  const state = {
    categories: [],
    toppings: [],
    items: [],
    allowedZones: [],
    excludedZones: [],
    offers: [],
    heroCard: { svgKey: 'pizza-cheese-mix', imageUrl: null, priceLabel: 'أسعار تبدأ من', priceValue: '25 ج.م' },
    menuDiscount: { enabled: false, percent: 0, label: '' },
    branchLocation: { lat: 30.1205, lng: 31.3145, maxRadiusKm: 8.5 },
    activeCategory: 'all',
    searchQuery: '',
    cart: [],
    selectedModalItem: null,
    selectedSizeCode: null,
    selectedToppings: new Set(),
    pinnedCoordinates: null,
    activeOrder: null,
    editingOrderId: null,
    countdownTimerId: null,
    adminPassword: '',
  };

  const $ = (id) => document.getElementById(id);

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': STOREFRONT_API_KEY,
        ...(state.adminPassword ? { 'x-admin-password': state.adminPassword } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data?.error?.message || 'حدث خطأ في الاتصال بالخادم');
      err.code = data?.error?.code;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function showToast(msg) {
    const toast = $('toast');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add('hidden'), 3200);
  }

  function formatMMSS(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  }

  function renderItemVisual(item) {
    if (item.imageUrl) {
      return `<img src="${item.imageUrl}" alt="${item.nameAr}" class="menu-item-img" />`;
    }
    return window.GehadSVG.getIllustration(item.svgKey);
  }

  function isMenuDiscountActive() {
    return Boolean(state.menuDiscount && state.menuDiscount.enabled && Number(state.menuDiscount.percent) > 0);
  }

  function applyMenuDiscount(price) {
    if (!isMenuDiscountActive()) return price;
    return Math.round(price * (1 - Number(state.menuDiscount.percent) / 100));
  }

  function syncDiscountAdminInputs() {
    const d = state.menuDiscount || { enabled: false, percent: 0, label: '' };
    if ($('admin-discount-enabled')) $('admin-discount-enabled').checked = Boolean(d.enabled && d.percent > 0);
    if ($('admin-discount-percent')) $('admin-discount-percent').value = d.percent || 0;
    if ($('admin-discount-label')) $('admin-discount-label').value = d.label || '';
    const st = $('admin-discount-status');
    if (st) {
      if (d.enabled && d.percent > 0) {
        st.textContent = `✅ الخصم مفعّل حالياً: ${d.percent}% على المنيو كله`;
        st.className = 'alert alert-success';
        st.classList.remove('hidden');
      } else {
        st.textContent = 'الخصم غير مفعّل حالياً.';
        st.className = 'alert';
        st.classList.remove('hidden');
      }
    }
  }

    async function loadMenuAndRender() {
    const menuData = await apiFetch('/api/menu');
    state.categories = menuData.categories || [];
    state.toppings = menuData.toppings || [];
    state.items = menuData.items || [];
    renderCategories();
    renderMenuGrid();
    populateAdminCategorySelect();
    if (state.adminPassword) {
      renderAdminItemsList();
      renderAdminToppingsList();
    }
  }

  async function loadZonesAndRender() {
    const zonesData = await apiFetch('/api/delivery-zones');
    state.allowedZones = zonesData.allowedZones || [];
    state.excludedZones = zonesData.excludedZones || [];
    state.branchLocation = zonesData.branchLocation || state.branchLocation;
    renderAllowedZonesPills();
    populateCheckoutAreas();
    renderMapZoneDots();
    if (state.adminPassword) {
      renderAdminZonesList();
    }
  }

  async function loadSettingsAndRender() {
    const data = await apiFetch('/api/settings');
    if (data.heroCard) {
      state.heroCard = data.heroCard;
      renderHeroCard();
    }
    if (data.menuDiscount) {
      state.menuDiscount = data.menuDiscount;
      syncDiscountAdminInputs();
      renderMenuGrid();
    }
  }

  function renderHeroCard() {
    const hc = state.heroCard;
    if (hc.imageUrl) {
      $('hero-svg-stage').innerHTML = `<img src="${hc.imageUrl}" alt="بيتزا جهاد" style="width:100%;max-width:250px;max-height:200px;object-fit:cover;border-radius:14px;border:2px solid #111111;" />`;
    } else {
      $('hero-svg-stage').innerHTML = window.GehadSVG.getIllustration(hc.svgKey || 'pizza-cheese-mix');
    }
    if ($('hero-price-label')) $('hero-price-label').textContent = hc.priceLabel || 'أسعار تبدأ من';
    if ($('hero-price-value')) $('hero-price-value').textContent = hc.priceValue || '25 ج.م';

    if ($('admin-hero-price-label')) $('admin-hero-price-label').value = hc.priceLabel || '';
    if ($('admin-hero-price-value')) $('admin-hero-price-value').value = hc.priceValue || '';
    if ($('admin-hero-svg-key')) $('admin-hero-svg-key').value = hc.svgKey || 'pizza-cheese-mix';
    if ($('admin-hero-image-url')) $('admin-hero-image-url').value = hc.imageUrl || '';
  }

  async function loadOffersAndRender() {
    const data = await apiFetch('/api/offers');
    state.offers = data.offers || [];
    renderOffersBanner();
  }

  function renderOffersBanner() {
    const section = $('offers-banner-section');
    const grid = $('offers-grid');
    if (!state.offers || state.offers.length === 0) {
      section.classList.add('hidden');
      grid.innerHTML = '';
      return;
    }
    section.classList.remove('hidden');
    grid.innerHTML = state.offers
      .map(
        (offer) => `
        <div class="offer-card">
          <span class="offer-badge">${offer.badgeText || 'عرض خاص'}</span>
          <h3>${offer.title}</h3>
          ${offer.description ? `<p>${offer.description}</p>` : ''}
        </div>
      `
      )
      .join('');
  }

  function checkAdminRoute() {
    const path = window.location.pathname;
    const hash = window.location.hash;
    if (path === '/admin' || hash === '#admin') {
      $('admin-modal').classList.remove('hidden');
      if (state.adminPassword) {
        renderAdminItemsList();
      renderAdminToppingsList();
        renderAdminZonesList();
        loadAdminOffers();
      }
    }
  }

  async function init() {
    $('hero-svg-stage').innerHTML = window.GehadSVG.getIllustration('pizza-cheese-mix');

    try {
      await Promise.all([loadMenuAndRender(), loadZonesAndRender(), loadOffersAndRender(), loadSettingsAndRender()]);
    } catch (err) {
      showToast(err.message);
    }

    bindEvents();
    loadCartFromStorage();
    const savedOrderId = localStorage.getItem('gehad_last_order_id');
    if (savedOrderId) {
      $('lookup-order-id').value = savedOrderId;
    }

    checkAdminRoute();
    window.addEventListener('hashchange', checkAdminRoute);
  }

  function saveCartToStorage() {
    localStorage.setItem('gehad_cart', JSON.stringify(state.cart));
  }

  function loadCartFromStorage() {
    try {
      const raw = localStorage.getItem('gehad_cart');
      if (raw) state.cart = JSON.parse(raw) || [];
    } catch {
      state.cart = [];
    }
    renderCart();
  }

  function renderCategories() {
    const container = $('category-tabs');
    const allBtn = `
      <button type="button" class="cat-tab ${state.activeCategory === 'all' ? 'active' : ''}" data-cat="all">
        <span>🍽️</span>
        <span>كل الأصناف</span>
      </button>
    `;
    const catBtns = state.categories
      .map(
        (cat) => `
        <button type="button" class="cat-tab ${state.activeCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
          ${cat.imageUrl ? `<img src="${cat.imageUrl}" alt="${cat.nameAr}" class="cat-tab-img" loading="lazy" />` : window.GehadSVG.getIllustration(cat.svgKey)}
          <span>${cat.nameAr}</span>
        </button>
      `
      )
      .join('');
    container.innerHTML = allBtn + catBtns;
  }

  function renderMenuGrid() {
    const grid = $('menu-grid');
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.items.filter((item) => {
      const matchesCat = state.activeCategory === 'all' || item.categoryId === state.activeCategory;
      const matchesSearch =
        !q ||
        item.nameAr.toLowerCase().includes(q) ||
        item.descriptionAr.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="info-card">لا توجد أصناف مطابقة لبحثك حالياً.</div>`;
      return;
    }

    const renderCard = (item) => {
      const discOn = isMenuDiscountActive();
      const rawMin = Math.min(...item.sizes.map((s) => s.price));
      const minPrice = applyMenuDiscount(rawMin);
      const sizesHtml = item.sizes
        .map((s) => {
          const dp = applyMenuDiscount(s.price);
          return discOn
            ? `<span class="size-pill">${s.code}: <del class="price-old">${s.price}</del> <strong>${dp} ج.م</strong></span>`
            : `<span class="size-pill">${s.code}: ${s.price} ج.م</span>`;
        })
        .join('');
      const visualHtml = item.imageUrl
        ? `<div class="card-svg-wrap">
            ${item.popular ? '<span class="popular-badge">الأكثر طلباً</span>' : ''}
            <img src="${item.imageUrl}" alt="${item.nameAr}" class="menu-item-img" loading="lazy" />
          </div>`
        : (item.popular ? `<div class="card-popular-row"><span class="popular-badge popular-inline">الأكثر طلباً</span></div>` : '');
      return `
        <article class="menu-card">
          <div>
            ${visualHtml}
            <h3>${item.nameAr}</h3>
            <p>${item.descriptionAr}</p>
            <div class="sizes-preview">${sizesHtml}</div>
          </div>
          <div class="card-footer">
            <span class="price-start">يبدأ من ${discOn ? `<del class="price-old">${rawMin}</del> ` : ''}${minPrice} ج.م</span>
            <button type="button" class="btn btn-primary btn-open-item" data-item-id="${item.id}">
              + اختر وخصص
            </button>
          </div>
        </article>
      `;
    };

    const renderSectionBanner = (cat) => {
      if (!cat || !cat.imageUrl) return '';
      return `
        <div class="category-banner" style="grid-column: 1 / -1;">
          <img src="${cat.imageUrl}" alt="${cat.nameAr}" class="category-banner-img" loading="lazy" />
          <div class="category-banner-overlay">
            <h3>${cat.nameAr}</h3>
            <p>${cat.descriptionAr || ''}</p>
          </div>
        </div>
      `;
    };

    const discBannerHtml = isMenuDiscountActive()
      ? `<div class="menu-discount-banner">🏷️ ${state.menuDiscount.label ? `${state.menuDiscount.label} — ` : ''}خصم ${state.menuDiscount.percent}% على المنيو كله!</div>`
      : '';
    if (state.activeCategory !== 'all') {
      const activeCat = state.categories.find((c) => c.id === state.activeCategory);
      grid.innerHTML = discBannerHtml + renderSectionBanner(activeCat) + filtered.map(renderCard).join('');
    } else {
      const htmlParts = [];
      state.categories.forEach((cat) => {
        const catItems = filtered.filter((i) => i.categoryId === cat.id);
        if (catItems.length === 0) return;
        htmlParts.push(renderSectionBanner(cat));
        htmlParts.push(catItems.map(renderCard).join(''));
      });
      grid.innerHTML = discBannerHtml + htmlParts.join('');
    }
  }

  function renderAllowedZonesPills() {
    const container = $('allowed-zones-pills');
    container.innerHTML = state.allowedZones
      .map(
        (z) =>
          `<span class="zone-pill">${z.nameAr}${z.exclusionNote ? ` (${z.exclusionNote})` : ''} · ${z.deliveryFee} ج.م</span>`
      )
      .join('');
    const warnEl = $('excluded-zones-warning');
    if (warnEl) {
      const exclNames = state.excludedZones.map((e) => e.nameAr).join('، ') || 'المناطق خارج النطاق';
      warnEl.innerHTML = `<strong>⚠️ تنبيه هام:</strong> التوصيل غير متاح حالياً لمنطقة <strong>${exclNames}</strong> أو أي مناطق خارج النطاق المحدد (${state.branchLocation.maxRadiusKm} كم).`;
    }
  }

  function populateCheckoutAreas() {
    const select = $('delivery-area');
    const options = ['<option value="">-- اختر منطقة التوصيل --</option>'];
    state.allowedZones.forEach((z) => {
      options.push(
        `<option value="${z.nameAr}">${z.nameAr}${z.exclusionNote ? ` (${z.exclusionNote})` : ''} — توصيل ${z.deliveryFee} ج.م</option>`
      );
    });
    state.excludedZones.forEach((ez) => {
      options.push(`<option value="${ez.nameAr}">${ez.nameAr} (غير متاح)</option>`);
    });
    options.push('<option value="منطقة أخرى خارج النطاق">منطقة أخرى خارج النطاق</option>');
    select.innerHTML = options.join('');
  }

  function openItemModal(itemId) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;

    state.selectedModalItem = item;
    state.selectedSizeCode = item.sizes[0].code;
    state.selectedToppings = new Set();

    $('modal-item-title').textContent = item.nameAr;
    $('modal-item-desc').textContent = item.descriptionAr;
    $('modal-item-svg').innerHTML = renderItemVisual(item);
    $('modal-qty').value = 1;
    $('modal-item-notes').value = '';

    renderModalSizes();
    renderModalToppings();
    updateModalTotal();

    $('item-modal').classList.remove('hidden');
  }

  function renderModalSizes() {
    const item = state.selectedModalItem;
    $('modal-sizes-list').innerHTML = item.sizes
      .map(
        (s) => `
        <button type="button" class="size-option-btn ${s.code === state.selectedSizeCode ? 'selected' : ''}" data-size="${s.code}">
          <span>${s.labelAr}</span>
          <strong>${s.price} ج.م</strong>
        </button>
      `
      )
      .join('');
  }

  function getAvailableToppingsForItem(item) {
    return (state.toppings || []).filter((t) => {
      const catIds = Array.isArray(t.categoryIds) ? t.categoryIds : [];
      const itIds = Array.isArray(t.itemIds) ? t.itemIds : [];
      if (catIds.length > 0 || itIds.length > 0) {
        return catIds.includes(item.categoryId) || itIds.includes(item.id);
      }
      return item.toppingType !== 'none' && t.type === item.toppingType;
    });
  }

  function renderModalToppings() {
    const item = state.selectedModalItem;
    const section = $('modal-toppings-section');
    const availableToppings = getAvailableToppingsForItem(item);
    if (availableToppings.length === 0) {
      section.classList.add('hidden');
      $('modal-toppings-list').innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    $('modal-toppings-list').innerHTML = availableToppings
      .map(
        (t) => `
        <label class="topping-check">
          <span>
            <input type="checkbox" value="${t.id}" ${state.selectedToppings.has(t.id) ? 'checked' : ''} />
            ${t.nameAr}
          </span>
          <strong>+${t.price} ج.م</strong>
        </label>
      `
      )
      .join('');
  }

  function updateModalTotal() {
    const item = state.selectedModalItem;
    if (!item) return;
    const sizeObj = item.sizes.find((s) => s.code === state.selectedSizeCode) || item.sizes[0];
    let toppingsSum = 0;
    state.selectedToppings.forEach((tid) => {
      const t = state.toppings.find((x) => x.id === tid);
      if (t) toppingsSum += t.price;
    });
    const qty = Number($('modal-qty').value || 1);
    const total = (sizeObj.price + toppingsSum) * qty;
    $('modal-total-price').textContent = `${total} ج.م`;
  }

  function addModalItemToCart() {
    const item = state.selectedModalItem;
    if (!item) return;
    const sizeObj = item.sizes.find((s) => s.code === state.selectedSizeCode) || item.sizes[0];
    const toppingsArr = Array.from(state.selectedToppings)
      .map((tid) => state.toppings.find((t) => t.id === tid))
      .filter(Boolean);
    const toppingsSum = toppingsArr.reduce((s, t) => s + t.price, 0);
    const qty = Number($('modal-qty').value || 1);
    const notes = $('modal-item-notes').value.trim();

    state.cart.push({
      cartUid: `${item.id}_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`,
      itemId: item.id,
      nameAr: item.nameAr,
      size: sizeObj.code,
      sizeLabelAr: sizeObj.labelAr,
      basePrice: sizeObj.price,
      toppings: toppingsArr.map((t) => t.id),
      toppingNames: toppingsArr.map((t) => t.nameAr),
      unitPrice: sizeObj.price + toppingsSum,
      quantity: qty,
      itemNotes: notes,
    });

    saveCartToStorage();
    renderCart();
    $('item-modal').classList.add('hidden');
    openCartDrawer();
    showToast(`تمت إضافة ${item.nameAr} إلى السلة`);
  }

  function openCartDrawer() {
    $('cart-backdrop').classList.remove('hidden');
    $('cart-drawer').classList.add('open');
    $('cart-drawer').setAttribute('aria-hidden', 'false');
  }

  function closeCartDrawer() {
    $('cart-backdrop').classList.add('hidden');
    $('cart-drawer').classList.remove('open');
    $('cart-drawer').setAttribute('aria-hidden', 'true');
  }

  function renderCart() {
    const totalCount = state.cart.reduce((sum, c) => sum + c.quantity, 0);
    const discOn = isMenuDiscountActive();
    const rawSubtotal = state.cart.reduce((sum, c) => sum + c.unitPrice * c.quantity, 0);
    const discAmt = discOn ? Math.round((rawSubtotal * Number(state.menuDiscount.percent)) / 100) : 0;
    const subtotal = Math.max(0, rawSubtotal - discAmt);
    $('cart-count-badge').textContent = totalCount;
    $('cart-subtotal').innerHTML = discOn
      ? `<del class="price-old">${rawSubtotal}</del> <strong>${subtotal} ج.م</strong> <span style="color:#e1251b;font-size:0.85em;">(خصم ${state.menuDiscount.percent}%)</span>`
      : `${subtotal} ج.م`;

    const checkoutBtn = $('proceed-checkout-btn');
    checkoutBtn.disabled = state.cart.length === 0;
    checkoutBtn.textContent = state.editingOrderId
      ? `حفظ تعديل الطلب (${state.editingOrderId})`
      : 'إتمام الطلب والتوصيل';

    if (state.editingOrderId) {
      $('editing-mode-banner').classList.remove('hidden');
      $('editing-order-id-label').textContent = state.editingOrderId;
    } else {
      $('editing-mode-banner').classList.add('hidden');
    }

    const container = $('cart-items-container');
    if (state.cart.length === 0) {
      container.innerHTML = `<p class="muted" style="text-align:center;margin-top:2rem;">السلة فارغة حالياً. اختر أصنافك المفضلة من المنيو!</p>`;
      return;
    }

    container.innerHTML = state.cart
      .map(
        (c, idx) => `
        <div class="cart-item">
          <div class="cart-item-top">
            <div>
              <strong>${c.nameAr}</strong>
              <div class="muted">${c.sizeLabelAr}</div>
              ${c.toppingNames?.length ? `<div class="muted">+ ${c.toppingNames.join('، ')}</div>` : ''}
              ${c.itemNotes ? `<div class="muted">📝 ${c.itemNotes}</div>` : ''}
            </div>
            <button type="button" class="btn-link btn-remove-cart" data-idx="${idx}">حذف</button>
          </div>
          <div class="cart-item-controls">
            <div class="qty-stepper">
              <button type="button" class="qty-btn btn-cart-qty" data-idx="${idx}" data-delta="-1">−</button>
              <input type="number" value="${c.quantity}" readonly />
              <button type="button" class="qty-btn btn-cart-qty" data-idx="${idx}" data-delta="1">+</button>
            </div>
            <strong>${discOn ? `<del class="price-old">${c.unitPrice * c.quantity}</del> ${Math.round(c.unitPrice * c.quantity * (1 - Number(state.menuDiscount.percent) / 100))} ج.م <span style="color:#e1251b;font-size:0.82em;">(-${state.menuDiscount.percent}%)</span>` : `${c.unitPrice * c.quantity} ج.م`}</strong>
          </div>
        </div>
      `
      )
      .join('');
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function renderMapZoneDots() {
    const group = $('map-zone-dots');
    const { lat: bLat, lng: bLng } = state.branchLocation;
    group.innerHTML = state.allowedZones
      .map((z) => {
        const x = 180 + (z.center.lng - bLng) * 1400;
        const y = 140 - (z.center.lat - bLat) * 1400;
        if (x < 20 || x > 340 || y < 20 || y > 260) return '';
        return `
          <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
            <circle r="4" fill="#111111" />
            <text y="-7" text-anchor="middle" font-size="8.5" font-weight="700" fill="#111111">${z.nameAr}</text>
          </g>
        `;
      })
      .join('');
  }

  function getFulfillmentType() {
    const checked = document.querySelector('input[name="fulfillment-type"]:checked');
    return checked ? checked.value : 'delivery';
  }

  function evaluateCheckoutZone() {
    const isPickup = getFulfillmentType() === 'pickup';
    const deliveryWrap = $('delivery-fields-wrap');
    const mapWrap = $('delivery-map-wrap');
    const pickupBox = $('pickup-info-box');
    const areaInput = $('delivery-area');
    const addrInput = $('cust-address');
    const submitBtn = $('confirm-order-btn');
    const subtotal = state.cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0);

    if (deliveryWrap) deliveryWrap.classList.toggle('hidden', isPickup);
    if (mapWrap) mapWrap.classList.toggle('hidden', isPickup);
    if (pickupBox) pickupBox.classList.toggle('hidden', !isPickup);
    if (areaInput) areaInput.required = !isPickup;
    if (addrInput) addrInput.required = !isPickup;

    if (isPickup) {
      submitBtn.disabled = false;
      $('co-subtotal').textContent = `${subtotal} ج.م`;
      $('co-delivery-fee').textContent = '0 ج.م';
      $('co-total').textContent = `${subtotal} ج.م`;
      return;
    }

    const area = areaInput.value;
    const alertBox = $('delivery-zone-alert');

    let deliveryFee = 0;
    let blockedMsg = '';

    const matchedExcl = state.excludedZones.find((ez) => ez.nameAr === area);
    if (matchedExcl) {
      blockedMsg = `⛔ ${matchedExcl.reason || `نأسف، التوصيل غير متاح حالياً لمنطقة ${matchedExcl.nameAr}.`}`;
    } else if (area === 'منطقة أخرى خارج النطاق') {
      blockedMsg = '⛔ نأسف، هذه المنطقة خارج نطاق التوصيل المعتمد لبيتزا جهاد.';
    } else if (area) {
      const zone = state.allowedZones.find((z) => z.nameAr === area);
      if (zone) deliveryFee = zone.deliveryFee;
    }

    if (!blockedMsg && state.pinnedCoordinates) {
      const { lat, lng } = state.pinnedCoordinates;
      const inZahraa = lat >= 30.032 && lat <= 30.054 && lng >= 31.385 && lng <= 31.425;
      const dist = haversineKm(state.branchLocation.lat, state.branchLocation.lng, lat, lng);
      if (inZahraa) {
        blockedMsg = '⛔ الدبوس المحدد على الخريطة يقع داخل زهراء مدينة نصر (خارج التغطية).';
      } else if (dist > state.branchLocation.maxRadiusKm) {
        blockedMsg = `⛔ الموقع المحدد يبعد ${dist.toFixed(1)} كم عن الفرع، وهو خارج الحد الأقصى (${state.branchLocation.maxRadiusKm} كم).`;
      }
    }

    if (blockedMsg) {
      alertBox.textContent = blockedMsg;
      alertBox.className = 'alert alert-error';
      submitBtn.disabled = true;
    } else if (area) {
      const zone = state.allowedZones.find((z) => z.nameAr === area);
      alertBox.textContent = `✅ التوصيل متاح إلى ${area} (${zone?.estimatedMinutes || ''})`;
      alertBox.className = 'alert alert-success';
      submitBtn.disabled = false;
    } else {
      alertBox.classList.add('hidden');
      submitBtn.disabled = false;
    }

    $('co-subtotal').textContent = `${subtotal} ج.م`;
    $('co-delivery-fee').textContent = `${deliveryFee} ج.م`;
    $('co-total').textContent = `${subtotal + deliveryFee} ج.م`;
  }

  function handleMapClick(evt) {
    const svg = $('cairo-delivery-map');
    const rect = svg.getBoundingClientRect();
    const svgX = ((evt.clientX - rect.left) / rect.width) * 360;
    const svgY = ((evt.clientY - rect.top) / rect.height) * 280;

    const lng = state.branchLocation.lng + (svgX - 180) / 1400;
    const lat = state.branchLocation.lat - (svgY - 140) / 1400;

    state.pinnedCoordinates = { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };

    const pin = $('customer-map-pin');
    pin.setAttribute('transform', `translate(${svgX.toFixed(1)}, ${svgY.toFixed(1)})`);
    pin.classList.remove('hidden');

    const dist = haversineKm(state.branchLocation.lat, state.branchLocation.lng, lat, lng);
    $('map-pin-status').textContent = `📍 تم تثبيت الموقع (${dist.toFixed(1)} كم من فرع المطرية)`;
    evaluateCheckoutZone();
  }

  async function submitCheckout(evt) {
    evt.preventDefault();
    if (state.isSubmittingOrder) return;
    const errBox = $('checkout-submit-error');
    errBox.classList.add('hidden');
    const submitBtn = $('confirm-order-btn');
    const origBtnText = submitBtn ? submitBtn.textContent : '';
    state.isSubmittingOrder = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'جاري إرسال الطلب...';
    }

    const fulfillmentType = getFulfillmentType();
    const isPickup = fulfillmentType === 'pickup';
    const payload = {
      fulfillmentType,
      customer: {
        name: $('cust-name').value.trim(),
        phone: $('cust-phone').value.trim(),
        address: isPickup ? 'استلام من المطعم' : $('cust-address').value.trim(),
      },
      delivery: isPickup
        ? { type: 'pickup', area: 'استلام من المطعم', coordinates: null }
        : {
            type: 'delivery',
            area: $('delivery-area').value,
            coordinates: state.pinnedCoordinates,
          },
      items: state.cart.map((c) => ({
        itemId: c.itemId,
        size: c.size,
        quantity: c.quantity,
        toppings: c.toppings,
        itemNotes: c.itemNotes,
      })),
      notes: $('order-notes').value.trim(),
    };

    try {
      const data = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      state.cart = [];
      state.editingOrderId = null;
      localStorage.removeItem('gehad_cart');
      renderCart();
      $('checkout-modal').classList.add('hidden');
      closeCartDrawer();

      localStorage.setItem('gehad_last_order_id', data.order.id);
      $('lookup-order-id').value = data.order.id;
      openOrderTrackerWithOrder(data.order, { orderOnly: true });
      showToast('تم تأكيد الطلب وإفراغ السلة!');
    } catch (err) {
      errBox.textContent = err.message;
      errBox.classList.remove('hidden');
    } finally {
      state.isSubmittingOrder = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origBtnText;
      }
    }
  }

  function openOrderTrackerWithOrder(order, { orderOnly = false } = {}) {
    state.activeOrder = order;
    $('order-tracker-modal').classList.remove('hidden');
    $('lookup-error').classList.add('hidden');
    $('tracked-order-view').classList.remove('hidden');
    $('toppings-editor-panel').classList.add('hidden');

    if (orderOnly) {
      $('order-lookup-bar').classList.add('hidden');
      $('tracker-title').textContent = '✅ تم استلام طلبك بنجاح';
    } else {
      $('order-lookup-bar').classList.remove('hidden');
      $('tracker-title').textContent = 'متابعة وتعديل الطلب';
    }

    $('tr-order-id').textContent = order.id;
    $('tr-order-status').textContent = order.statusAr;
    $('tr-order-delivery').textContent = `التوصيل إلى: ${order.delivery.area} (${order.delivery.estimatedMinutes}) — ${order.customer.address}`;
    const discPct = Number(order.pricing.discountPercent || 0);
    const discAmt = Number(order.pricing.discountAmount || 0);
    const discLabel = order.pricing.discountLabel || '';
    const hasDisc = discPct > 0 || discAmt > 0;

    if (hasDisc) {
      $('tr-order-total').innerHTML = `
        <div style="text-align:left;line-height:1.6;">
          <div style="font-size:0.88rem;color:#555;">قبل الخصم: <del>${order.pricing.subtotal} ج.م</del></div>
          <div style="font-size:0.9rem;color:#e1251b;font-weight:700;">🏷️ خصم ${discPct > 0 ? `${discPct}%` : ''}${discLabel ? ` (${discLabel})` : ''}: -${discAmt} ج.م</div>
          <div style="font-size:0.88rem;color:#555;">التوصيل: ${order.pricing.deliveryFee} ج.م</div>
          <div style="font-size:1.1rem;font-weight:800;color:#111;">الإجمالي: ${order.pricing.total} ج.م</div>
        </div>
      `;
    } else {
      $('tr-order-total').textContent = `${order.pricing.total} ج.م`;
    }
    $('tr-order-notes').textContent = order.notes ? `ملاحظات: ${order.notes}` : '';

    $('tr-order-items').innerHTML = order.items
      .map((line) => {
        const lineDiscPct = Number(line.discountPercent || discPct || 0);
        const lineHasDisc = lineDiscPct > 0;
        const discountedLine = lineHasDisc ? Math.round(line.lineTotal * (1 - lineDiscPct / 100)) : line.lineTotal;
        return `
        <div class="summary-row" style="padding:0.35rem 0;border-bottom:1px dashed var(--border);">
          <div>
            <strong>${line.quantity}× ${line.nameAr}</strong> (${line.sizeLabelAr})
            ${lineHasDisc ? `<div style="color:#e1251b;font-size:0.82rem;font-weight:700;">🏷️ خصم ${lineDiscPct}% على المنتج</div>` : ''}
            ${line.toppings?.length ? `<div class="muted">+ ${line.toppings.map((t) => t.nameAr).join('، ')}</div>` : ''}
          </div>
          <div style="text-align:left;">
            ${lineHasDisc ? `<del class="price-old">${line.lineTotal} ج.م</del><br/>` : ''}
            <strong>${discountedLine} ج.م</strong>
          </div>
        </div>
      `;
      })
      .join('');

    startLiveTimers();
  }

  function startLiveTimers() {
    clearInterval(state.countdownTimerId);

    const tick = () => {
      const order = state.activeOrder;
      if (!order) return;

      const now = Date.now();
      const fullExpires = new Date(order.editWindows.fullOrderEdit.expiresAt).getTime();
      const topExpires = new Date(order.editWindows.toppingsEdit.expiresAt).getTime();

      const fullRem = Math.max(0, Math.floor((fullExpires - now) / 1000));
      const topRem = Math.max(0, Math.floor((topExpires - now) / 1000));

      $('full-edit-countdown').textContent = formatMMSS(fullRem);
      $('toppings-edit-countdown').textContent = formatMMSS(topRem);

      const fullBtn = $('btn-trigger-full-edit');
      const fullCard = $('full-edit-timer-card');
      if (fullRem <= 0) {
        fullBtn.disabled = true;
        fullBtn.textContent = 'انتهت مهلة الـ 5 دقائق';
        fullCard.classList.add('expired');
      } else {
        fullBtn.disabled = false;
        fullBtn.textContent = 'تعديل الطلب بالكامل الآن';
        fullCard.classList.remove('expired');
      }

      const topBtn = $('btn-trigger-toppings-edit');
      const topCard = $('toppings-edit-timer-card');
      if (topRem <= 0) {
        topBtn.disabled = true;
        topBtn.textContent = 'انتهت مهلة الـ 10 دقائق';
        topCard.classList.add('expired');
      } else {
        topBtn.disabled = false;
        topBtn.textContent = 'تعديل إضافات الأصناف';
        topCard.classList.remove('expired');
      }

      if (fullRem <= 0 && topRem <= 0) {
        clearInterval(state.countdownTimerId);
      }
    };

    tick();
    state.countdownTimerId = setInterval(tick, 1000);
  }

  async function handleProceedCheckoutOrSaveFullEdit() {
    if (!state.editingOrderId) {
      evaluateCheckoutZone();
      $('checkout-submit-error').classList.add('hidden');
      $('checkout-modal').classList.remove('hidden');
      return;
    }

    try {
      const data = await apiFetch(`/api/orders/${state.editingOrderId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          items: state.cart.map((c) => ({
            itemId: c.itemId,
            size: c.size,
            quantity: c.quantity,
            toppings: c.toppings,
            itemNotes: c.itemNotes,
          })),
        }),
      });
      state.editingOrderId = null;
      state.cart = [];
      saveCartToStorage();
      renderCart();
      closeCartDrawer();
      openOrderTrackerWithOrder(data.order, { orderOnly: true });
      showToast('تم حفظ تعديل الطلب بالكامل بنجاح!');
    } catch (err) {
      showToast(err.message);
    }
  }

  function openToppingsEditor() {
    const order = state.activeOrder;
    if (!order) return;

    const linesHtml = order.items
      .map((line) => {
        const menuItem = state.items.find((i) => i.id === line.itemId);
        const type = menuItem ? menuItem.toppingType : 'savory';
        if (type === 'none') {
          return `<div class="toppings-line-card"><strong>${line.nameAr}</strong> — لا توجد إضافات لهذا الصنف.</div>`;
        }
        const avail = state.toppings.filter((t) => t.type === type);
        const currentIds = new Set((line.toppings || []).map((t) => t.id));

        return `
          <div class="toppings-line-card" data-line-id="${line.lineId}">
            <strong>${line.quantity}× ${line.nameAr} (${line.sizeLabelAr})</strong>
            <div class="toppings-grid" style="margin-top:0.5rem;">
              ${avail
                .map(
                  (t) => `
                  <label class="topping-check">
                    <span>
                      <input type="checkbox" value="${t.id}" ${currentIds.has(t.id) ? 'checked' : ''} />
                      ${t.nameAr}
                    </span>
                    <strong>+${t.price} ج.م</strong>
                  </label>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .join('');

    $('toppings-editor-lines').innerHTML = linesHtml;
    $('toppings-editor-panel').classList.remove('hidden');
  }

  async function saveToppingsEdit() {
    const order = state.activeOrder;
    if (!order) return;

    const lineCards = Array.from(document.querySelectorAll('#toppings-editor-lines .toppings-line-card[data-line-id]'));
    const itemsPayload = lineCards.map((card) => {
      const lineId = card.getAttribute('data-line-id');
      const checked = Array.from(card.querySelectorAll('input[type="checkbox"]:checked')).map(
        (cb) => cb.value
      );
      return { lineId, toppings: checked };
    });

    try {
      const data = await apiFetch(`/api/orders/${order.id}/toppings`, {
        method: 'PATCH',
        body: JSON.stringify({ items: itemsPayload }),
      });
      openOrderTrackerWithOrder(data.order, { orderOnly: true });
      showToast('تم تحديث الإضافات بنجاح!');
    } catch (err) {
      showToast(err.message);
    }
  }

  // Admin Panel Helpers
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function uploadImageFile(file) {
    const dataUrl = await fileToDataUrl(file);
    const res = await apiFetch('/api/admin/upload-image', {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    });
    return res.imageUrl;
  }

  function populateAdminCategorySelect() {
    const sel = $('new-item-cat');
    if (!sel) return;
    sel.innerHTML = state.categories
      .map((c) => `<option value="${c.id}">${c.nameAr}</option>`)
      .join('');
  }


  function renderAdminToppingsList() {
    const container = $('admin-toppings-list');
    if (!container) return;
    if (!state.toppings || state.toppings.length === 0) {
      container.innerHTML = '<div class="info-card">لا توجد إضافات حالياً.</div>';
      return;
    }
    const itemOptionsHtml = (state.items || [])
      .map((it) => `<option value="${it.id}">${it.nameAr}</option>`)
      .join('');

    container.innerHTML = state.toppings
      .map((t) => {
        const catIds = Array.isArray(t.categoryIds) ? t.categoryIds : [];
        const itIds = Array.isArray(t.itemIds) ? t.itemIds : [];
        const scopeBadge = (catIds.length > 0 || itIds.length > 0)
          ? `أقسام: ${catIds.length} | أصناف: ${itIds.length}`
          : `الكل (${t.type === 'sweet' ? 'حلو' : 'حادق'})`;

        const catChecksHtml = (state.categories || [])
          .map(
            (c) => `
            <label style="display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #ddd;border-radius:8px;padding:3px 8px;font-size:0.84rem;cursor:pointer;">
              <input type="checkbox" class="admin-top-cat-chk" value="${c.id}" ${catIds.includes(c.id) ? 'checked' : ''} />
              <span>${c.nameAr}</span>
            </label>
          `
          )
          .join('');

        const itemChipsHtml = itIds
          .map((iid) => {
            const found = (state.items || []).find((x) => x.id === iid);
            const label = found ? found.nameAr : iid;
            return `<span class="admin-top-item-chip" data-item-id="${iid}" style="display:inline-flex;align-items:center;gap:5px;background:#fff3cd;border:1px solid #fdb813;border-radius:12px;padding:2px 8px;font-size:0.82rem;">${label} <button type="button" class="btn-remove-top-item" style="border:none;background:none;color:#e1251b;cursor:pointer;font-weight:bold;padding:0 2px;">×</button></span>`;
          })
          .join('');

        return `
        <div class="admin-item-row" data-topping-id="${t.id}">
          <div class="admin-img-row" style="flex-wrap:wrap;gap:8px;align-items:center;">
            <input type="text" class="admin-top-name flex-1" value="${t.nameAr}" />
            <input type="number" class="admin-top-price" min="0" step="1" value="${t.price}" style="width:90px;" />
            <select class="admin-top-type" style="width:90px;">
              <option value="savory" ${t.type === 'savory' ? 'selected' : ''}>حادق</option>
              <option value="sweet" ${t.type === 'sweet' ? 'selected' : ''}>حلو</option>
            </select>
            <button type="button" class="btn btn-primary btn-save-topping" data-topping-id="${t.id}">حفظ</button>
            <button type="button" class="btn btn-outline btn-delete-topping" data-topping-id="${t.id}" style="color:#e1251b;border-color:#e1251b;">حذف</button>
          </div>
          <details style="margin-top:8px;background:#fff9ec;border:1px solid #eee;border-radius:10px;padding:8px 10px;">
            <summary style="cursor:pointer;font-weight:700;font-size:0.88rem;color:#333;">
              🎯 تخصيص الأقسام والأصناف — <span style="color:#b91c14;">${scopeBadge}</span>
            </summary>
            <div style="margin-top:8px;">
              <div style="font-size:0.82rem;color:#555;margin-bottom:4px;">اختر أقسام كاملة (اترك الكل فارغ لتظهر لكل الأصناف حسب النوع):</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">${catChecksHtml}</div>
              <div style="font-size:0.82rem;color:#555;margin-bottom:4px;">أو أضف أصناف محددة:</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;align-items:center;">
                <select class="admin-top-item-select" style="flex:1;min-width:180px;">
                  <option value="">-- اختر صنف لإضافته --</option>
                  ${itemOptionsHtml}
                </select>
                <button type="button" class="btn btn-outline btn-add-top-item">+ إضافة صنف</button>
              </div>
              <div class="admin-top-items-chips" style="display:flex;flex-wrap:wrap;gap:6px;">${itemChipsHtml}</div>
            </div>
          </details>
        </div>
      `;
      })
      .join('');
  }

  function renderAdminItemsList() {
    const container = $('admin-items-list');
    container.innerHTML = state.items
      .map(
        (item) => `
        <div class="admin-item-row" data-admin-item-id="${item.id}">
          <div class="admin-item-head">
            <strong>${item.nameAr}</strong>
            <div style="display:flex;align-items:center;gap:14px;">
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:0.9rem;font-weight:700;color:#E1251B;">
                <input type="checkbox" class="admin-item-popular" ${item.popular ? 'checked' : ''} />
                الأكثر طلباً
              </label>
              <button type="button" class="btn-link btn-admin-delete" data-item-id="${item.id}">حذف الصنف</button>
            </div>
          </div>
          <div class="admin-price-inputs">
            ${item.sizes
              .map(
                (s) => `
                <div class="admin-price-field">
                  <label>سعر ${s.code} (ج.م)</label>
                  <input type="number" min="1" class="admin-size-price" data-code="${s.code}" data-label="${s.labelAr}" value="${s.price}" />
                </div>
              `
              )
              .join('')}
          </div>
          <div class="admin-img-row">
            <input type="text" class="admin-img-url flex-1" placeholder="رابط صورة أو مسار (/uploads/...)" value="${item.imageUrl || ''}" dir="ltr" />
            <input type="file" class="admin-img-file" accept="image/*" />
            <button type="button" class="btn btn-primary btn-admin-save" data-item-id="${item.id}">حفظ التعديل</button>
          </div>
        </div>
      `
      )
      .join('');
  }

  function renderAdminZonesList() {
    if ($('admin-max-radius')) {
      $('admin-max-radius').value = state.branchLocation.maxRadiusKm || 8.5;
    }
    const container = $('admin-zones-list');
    container.innerHTML = state.allowedZones
      .map(
        (z) => `
        <div class="admin-item-row" data-zone-id="${z.id}">
          <div class="admin-item-head">
            <strong>${z.nameAr} ${z.exclusionNote ? `(${z.exclusionNote})` : ''}</strong>
            <button type="button" class="btn-link btn-admin-delete-zone" data-zone-id="${z.id}">حذف المنطقة</button>
          </div>
          <div class="admin-price-inputs">
            <div class="admin-price-field" style="width:130px;">
              <label>رسوم التوصيل (ج.م)</label>
              <input type="number" min="0" max="500" class="admin-zone-fee" value="${z.deliveryFee}" />
            </div>
            <div class="admin-price-field flex-1" style="width:auto;">
              <label>مدة التوصيل المتوقعة</label>
              <input type="text" class="admin-zone-eta" value="${z.estimatedMinutes}" />
            </div>
            <button type="button" class="btn btn-primary btn-admin-save-zone" data-zone-id="${z.id}">حفظ الرسوم</button>
          </div>
        </div>
      `
      )
      .join('');

    const exclContainer = $('admin-excl-list');
    if (exclContainer) {
      exclContainer.innerHTML = state.excludedZones.length
        ? state.excludedZones
            .map(
              (ez) => `
              <div class="admin-item-row">
                <div class="admin-item-head">
                  <strong>⛔ ${ez.nameAr}</strong>
                  <button type="button" class="btn-link btn-admin-delete-excl" data-excl-id="${ez.id}">إزالة من الحظر</button>
                </div>
              </div>
            `
            )
            .join('')
        : '<p class="muted">لا توجد مناطق مستبعدة حالياً.</p>';
    }
  }

  async function loadAdminOffers() {
    try {
      const res = await apiFetch('/api/admin/offers');
      const list = $('admin-offers-list');
      if (!res.offers || res.offers.length === 0) {
        list.innerHTML = '<p class="muted">لا توجد عروض معلنة حالياً.</p>';
        return;
      }
      list.innerHTML = res.offers
        .map(
          (o) => `
          <div class="admin-item-row">
            <div class="admin-item-head">
              <div>
                <span class="offer-badge">${o.badgeText}</span>
                <strong>${o.title}</strong>
              </div>
              <div style="display:flex;gap:0.5rem;">
                <button type="button" class="btn btn-outline btn-toggle-offer" data-offer-id="${o.id}" data-active="${!o.active}">
                  ${o.active ? 'إيقاف مؤقت' : 'تفعيل'}
                </button>
                <button type="button" class="btn-link btn-delete-offer" data-offer-id="${o.id}">حذف</button>
              </div>
            </div>
            ${o.description ? `<p class="muted" style="margin:0;">${o.description}</p>` : ''}
          </div>
        `
        )
        .join('');
    } catch (err) {
      showToast(err.message);
    }
  }

  function bindEvents() {
    $('category-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-tab');
      if (!btn) return;
      state.activeCategory = btn.dataset.cat;
      renderCategories();
      renderMenuGrid();
    });

    $('menu-search').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      renderMenuGrid();
    });

    $('menu-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-open-item');
      if (btn) openItemModal(btn.dataset.itemId);
    });

    $('modal-sizes-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.size-option-btn');
      if (!btn) return;
      state.selectedSizeCode = btn.dataset.size;
      renderModalSizes();
      updateModalTotal();
    });

    $('modal-toppings-list').addEventListener('change', (e) => {
      if (e.target.type !== 'checkbox') return;
      if (e.target.checked) state.selectedToppings.add(e.target.value);
      else state.selectedToppings.delete(e.target.value);
      updateModalTotal();
    });

    $('modal-qty-minus').addEventListener('click', () => {
      const v = Number($('modal-qty').value);
      if (v > 1) {
        $('modal-qty').value = v - 1;
        updateModalTotal();
      }
    });

    $('modal-qty-plus').addEventListener('click', () => {
      const v = Number($('modal-qty').value);
      if (v < 50) {
        $('modal-qty').value = v + 1;
        updateModalTotal();
      }
    });

    $('modal-add-to-cart-btn').addEventListener('click', addModalItemToCart);

    $('open-cart-btn').addEventListener('click', openCartDrawer);
    $('close-cart-btn').addEventListener('click', closeCartDrawer);
    $('cart-backdrop').addEventListener('click', closeCartDrawer);

    $('cart-items-container').addEventListener('click', (e) => {
      const removeBtn = e.target.closest('.btn-remove-cart');
      if (removeBtn) {
        state.cart.splice(Number(removeBtn.dataset.idx), 1);
        saveCartToStorage();
        renderCart();
        return;
      }
      const qtyBtn = e.target.closest('.btn-cart-qty');
      if (qtyBtn) {
        const idx = Number(qtyBtn.dataset.idx);
        const delta = Number(qtyBtn.dataset.delta);
        const item = state.cart[idx];
        if (!item) return;
        item.quantity += delta;
        if (item.quantity <= 0) state.cart.splice(idx, 1);
        saveCartToStorage();
        renderCart();
      }
    });

    $('proceed-checkout-btn').addEventListener('click', handleProceedCheckoutOrSaveFullEdit);
    $('cancel-full-edit-btn').addEventListener('click', () => {
      state.editingOrderId = null;
      state.cart = [];
      saveCartToStorage();
      renderCart();
    });

    $('delivery-area').addEventListener('change', evaluateCheckoutZone);
    document.querySelectorAll('input[name="fulfillment-type"]').forEach((radio) => {
      radio.addEventListener('change', evaluateCheckoutZone);
    });
    $('cairo-delivery-map').addEventListener('click', handleMapClick);
    $('checkout-form').addEventListener('submit', submitCheckout);

    $('hero-zones-btn').addEventListener('click', () => {
      $('delivery-info-section').scrollIntoView({ behavior: 'smooth' });
    });

    $('open-track-btn').addEventListener('click', () => {
      $('order-lookup-bar').classList.remove('hidden');
      $('tracker-title').textContent = 'متابعة وتعديل الطلب';
      $('order-tracker-modal').classList.remove('hidden');
      if (state.activeOrder) openOrderTrackerWithOrder(state.activeOrder, { orderOnly: false });
    });

    $('lookup-order-btn').addEventListener('click', async () => {
      const id = $('lookup-order-id').value.trim();
      const errBox = $('lookup-error');
      errBox.classList.add('hidden');
      if (!id) {
        errBox.textContent = 'يرجى إدخال كود الطلب أولاً.';
        errBox.classList.remove('hidden');
        return;
      }
      try {
        const data = await apiFetch(`/api/orders/${encodeURIComponent(id)}`);
        openOrderTrackerWithOrder(data.order, { orderOnly: false });
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
        $('tracked-order-view').classList.add('hidden');
      }
    });

    $('btn-trigger-full-edit').addEventListener('click', () => {
      const order = state.activeOrder;
      if (!order) return;
      state.editingOrderId = order.id;
      state.cart = order.items.map((line) => ({
        cartUid: line.lineId,
        itemId: line.itemId,
        nameAr: line.nameAr,
        size: line.size,
        sizeLabelAr: line.sizeLabelAr,
        basePrice: line.basePrice,
        toppings: (line.toppings || []).map((t) => t.id),
        toppingNames: (line.toppings || []).map((t) => t.nameAr),
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        itemNotes: line.itemNotes || '',
      }));
      saveCartToStorage();
      renderCart();
      $('order-tracker-modal').classList.add('hidden');
      openCartDrawer();
      showToast('تم تحميل الطلب في السلة لتعديله بالكامل');
    });

    $('btn-trigger-toppings-edit').addEventListener('click', openToppingsEditor);
    $('save-toppings-edit-btn').addEventListener('click', saveToppingsEdit);
    $('cancel-toppings-edit-btn').addEventListener('click', () => {
      $('toppings-editor-panel').classList.add('hidden');
    });

    // Admin login & tabs
    $('admin-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = $('admin-login-error');
      errBox.classList.add('hidden');
      const pass = $('admin-password-input').value.trim();
      try {
        await apiFetch('/api/admin/login', {
          method: 'POST',
          body: JSON.stringify({ password: pass }),
        });
        state.adminPassword = pass;
        $('admin-login-form').classList.add('hidden');
        $('admin-dashboard').classList.remove('hidden');
        renderAdminItemsList();
      renderAdminToppingsList();
        renderAdminZonesList();
        await loadAdminOffers();
        showToast('مرحباً بك في لوحة الإدارة');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });

    document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab-btn').forEach((b) => {
          b.classList.remove('btn-primary', 'active');
          b.classList.add('btn-outline');
        });
        btn.classList.remove('btn-outline');
        btn.classList.add('btn-primary', 'active');

        const target = btn.dataset.adminTab;
        $('admin-tab-edit-items').classList.toggle('hidden', target !== 'edit-items');
        $('admin-add-item-form').classList.toggle('hidden', target !== 'add-item');
        $('admin-add-category-form').classList.toggle('hidden', target !== 'add-category');
        $('admin-tab-delivery-fees').classList.toggle('hidden', target !== 'delivery-fees');
        $('admin-tab-offers').classList.toggle('hidden', target !== 'offers');
        $('admin-tab-hero-card').classList.toggle('hidden', target !== 'hero-card');
        if ($('admin-tab-menu-discount')) $('admin-tab-menu-discount').classList.toggle('hidden', target !== 'menu-discount');
        if ($('admin-tab-toppings')) $('admin-tab-toppings').classList.toggle('hidden', target !== 'toppings');
      });
    });

    $('admin-items-list').addEventListener('click', async (e) => {
      const saveBtn = e.target.closest('.btn-admin-save');
      if (saveBtn) {
        const row = saveBtn.closest('.admin-item-row');
        const itemId = saveBtn.dataset.itemId;
        const sizes = Array.from(row.querySelectorAll('.admin-size-price')).map((inp) => ({
          code: inp.dataset.code,
          labelAr: inp.dataset.label,
          price: Number(inp.value),
        }));
        let imageUrl = row.querySelector('.admin-img-url').value.trim() || null;
        const fileInput = row.querySelector('.admin-img-file');
        try {
          if (fileInput.files && fileInput.files[0]) {
            imageUrl = await uploadImageFile(fileInput.files[0]);
            row.querySelector('.admin-img-url').value = imageUrl;
          }
          const popular = Boolean(row.querySelector('.admin-item-popular').checked);
          await apiFetch(`/api/admin/items/${itemId}`, {
            method: 'PATCH',
            body: JSON.stringify({ sizes, imageUrl, popular }),
          });
          await loadMenuAndRender();
          showToast('تم حفظ تعديل الصنف (السعر، الصورة، الأكثر طلباً) بنجاح!');
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      const delBtn = e.target.closest('.btn-admin-delete');
      if (delBtn) {
        const itemId = delBtn.dataset.itemId;
        try {
          await apiFetch(`/api/admin/items/${itemId}`, { method: 'DELETE' });
          await loadMenuAndRender();
          showToast('تم حذف الصنف من المنيو');
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    $('admin-add-item-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const sizes = [];
      const pS = Number($('new-item-price-s').value);
      const pM = Number($('new-item-price-m').value);
      const pL = Number($('new-item-price-l').value);
      if (pS > 0) sizes.push({ code: 'S', labelAr: 'صغير (S)', price: pS });
      if (pM > 0) sizes.push({ code: 'M', labelAr: 'وسط (M)', price: pM });
      if (pL > 0) sizes.push({ code: 'L', labelAr: 'كبير (L)', price: pL });

      let imageUrl = $('new-item-image-url').value.trim() || null;
      const fileInput = $('new-item-image-file');

      try {
        if (fileInput.files && fileInput.files[0]) {
          imageUrl = await uploadImageFile(fileInput.files[0]);
        }
        await apiFetch('/api/admin/items', {
          method: 'POST',
          body: JSON.stringify({
            categoryId: $('new-item-cat').value,
            nameAr: $('new-item-name').value.trim(),
            descriptionAr: $('new-item-desc').value.trim(),
            toppingType: $('new-item-topping-type').value,
            sizes,
            imageUrl,
            popular: Boolean($('new-item-popular') && $('new-item-popular').checked),
          }),
        });
        e.target.reset();
        await loadMenuAndRender();
        showToast('تمت إضافة الصنف الجديد بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('admin-add-category-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({
            nameAr: $('new-cat-name').value.trim(),
            descriptionAr: $('new-cat-desc').value.trim(),
          }),
        });
        e.target.reset();
        await loadMenuAndRender();
        showToast('تمت إضافة القسم الجديد بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    // Admin Delivery Coverage & Fees
    $('admin-save-radius-btn').addEventListener('click', async () => {
      const maxRadiusKm = Number($('admin-max-radius').value);
      try {
        await apiFetch('/api/admin/delivery-settings', {
          method: 'PATCH',
          body: JSON.stringify({ maxRadiusKm }),
        });
        await loadZonesAndRender();
        showToast('تم تحديث أقصى نطاق توصيل بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('admin-add-zone-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/admin/delivery-zones', {
          method: 'POST',
          body: JSON.stringify({
            nameAr: $('new-zone-name').value.trim(),
            deliveryFee: Number($('new-zone-fee').value),
            estimatedMinutes: $('new-zone-eta').value.trim(),
          }),
        });
        e.target.reset();
        $('new-zone-fee').value = 25;
        $('new-zone-eta').value = '35 - 50 دقيقة';
        await loadZonesAndRender();
        showToast('تمت إضافة منطقة التوصيل بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('admin-zones-list').addEventListener('click', async (e) => {
      const saveBtn = e.target.closest('.btn-admin-save-zone');
      if (saveBtn) {
        const row = saveBtn.closest('.admin-item-row');
        const zoneId = saveBtn.dataset.zoneId;
        const deliveryFee = Number(row.querySelector('.admin-zone-fee').value);
        const estimatedMinutes = row.querySelector('.admin-zone-eta').value.trim();

        try {
          await apiFetch(`/api/admin/delivery-zones/${zoneId}`, {
            method: 'PATCH',
            body: JSON.stringify({ deliveryFee, estimatedMinutes }),
          });
          await loadZonesAndRender();
          showToast('تم تحديث رسوم التوصيل بنجاح!');
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      const delBtn = e.target.closest('.btn-admin-delete-zone');
      if (delBtn) {
        try {
          await apiFetch(`/api/admin/delivery-zones/${delBtn.dataset.zoneId}`, { method: 'DELETE' });
          await loadZonesAndRender();
          showToast('تم حذف المنطقة من نطاق التغطية');
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    $('admin-add-excl-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/admin/excluded-zones', {
          method: 'POST',
          body: JSON.stringify({ nameAr: $('new-excl-name').value.trim() }),
        });
        e.target.reset();
        await loadZonesAndRender();
        showToast('تمت إضافة المنطقة لقائمة الحظر');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('admin-excl-list').addEventListener('click', async (e) => {
      const delBtn = e.target.closest('.btn-admin-delete-excl');
      if (!delBtn) return;
      try {
        await apiFetch(`/api/admin/excluded-zones/${delBtn.dataset.exclId}`, { method: 'DELETE' });
        await loadZonesAndRender();
        showToast('تمت إزالة المنطقة من قائمة الحظر');
      } catch (err) {
        showToast(err.message);
      }
    });

    // Admin Offers
    $('admin-add-offer-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiFetch('/api/admin/offers', {
          method: 'POST',
          body: JSON.stringify({
            title: $('new-offer-title').value.trim(),
            badgeText: $('new-offer-badge').value.trim(),
            description: $('new-offer-desc').value.trim(),
          }),
        });
        e.target.reset();
        $('new-offer-badge').value = 'عرض خاص';
        await Promise.all([loadAdminOffers(), loadOffersAndRender()]);
        showToast('تم نشر العرض بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    $('admin-offers-list').addEventListener('click', async (e) => {
      const toggleBtn = e.target.closest('.btn-toggle-offer');
      if (toggleBtn) {
        const offerId = toggleBtn.dataset.offerId;
        const active = toggleBtn.dataset.active === 'true';
        try {
          await apiFetch(`/api/admin/offers/${offerId}`, {
            method: 'PATCH',
            body: JSON.stringify({ active }),
          });
          await Promise.all([loadAdminOffers(), loadOffersAndRender()]);
          showToast(active ? 'تم تفعيل العرض' : 'تم إيقاف العرض مؤقتاً');
        } catch (err) {
          showToast(err.message);
        }
        return;
      }

      const delBtn = e.target.closest('.btn-delete-offer');
      if (delBtn) {
        const offerId = delBtn.dataset.offerId;
        try {
          await apiFetch(`/api/admin/offers/${offerId}`, { method: 'DELETE' });
          await Promise.all([loadAdminOffers(), loadOffersAndRender()]);
          showToast('تم حذف العرض');
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    // Admin Hero Card


    // Toppings / add-ons CRUD handlers
    if ($('admin-add-topping-form')) {
      $('admin-add-topping-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameAr = $('new-topping-name').value.trim();
        const price = Number($('new-topping-price').value);
        const type = $('new-topping-type').value;
        try {
          await apiFetch('/api/admin/toppings', {
            method: 'POST',
            headers: { 'x-admin-password': state.adminPassword },
            body: JSON.stringify({ nameAr, price, type }),
          });
          $('admin-add-topping-form').reset();
          await loadMenuAndRender();
          showToast('تم إضافة الإضافة بنجاح!');
        } catch (err) {
          showToast(err.message || 'تعذر إضافة الإضافة.');
        }
      });
    }

    if ($('admin-toppings-list')) {
      $('admin-toppings-list').addEventListener('click', async (e) => {
        const addItemBtn = e.target.closest('.btn-add-top-item');
        if (addItemBtn) {
          const row = addItemBtn.closest('.admin-item-row');
          const sel = row.querySelector('.admin-top-item-select');
          const iid = sel.value;
          if (!iid) return;
          const chipsWrap = row.querySelector('.admin-top-items-chips');
          if (chipsWrap.querySelector(`.admin-top-item-chip[data-item-id="${iid}"]`)) return;
          const label = sel.options[sel.selectedIndex].text;
          const span = document.createElement('span');
          span.className = 'admin-top-item-chip';
          span.dataset.itemId = iid;
          span.style.cssText = 'display:inline-flex;align-items:center;gap:5px;background:#fff3cd;border:1px solid #fdb813;border-radius:12px;padding:2px 8px;font-size:0.82rem;';
          span.innerHTML = `${label} <button type="button" class="btn-remove-top-item" style="border:none;background:none;color:#e1251b;cursor:pointer;font-weight:bold;padding:0 2px;">×</button>`;
          chipsWrap.appendChild(span);
          sel.value = '';
          return;
        }
        const remItemBtn = e.target.closest('.btn-remove-top-item');
        if (remItemBtn) {
          const chip = remItemBtn.closest('.admin-top-item-chip');
          if (chip) chip.remove();
          return;
        }
        const saveBtn = e.target.closest('.btn-save-topping');
        if (saveBtn) {
          const row = saveBtn.closest('.admin-item-row');
          const id = saveBtn.dataset.toppingId;
          const nameAr = row.querySelector('.admin-top-name').value.trim();
          const price = Number(row.querySelector('.admin-top-price').value);
          const type = row.querySelector('.admin-top-type').value;
          const categoryIds = Array.from(row.querySelectorAll('.admin-top-cat-chk:checked')).map((c) => c.value);
          const itemIds = Array.from(row.querySelectorAll('.admin-top-item-chip')).map((el) => el.dataset.itemId);
          try {
            await apiFetch(`/api/admin/toppings/${id}`, {
              method: 'PATCH',
              headers: { 'x-admin-password': state.adminPassword },
              body: JSON.stringify({ nameAr, price, type, categoryIds, itemIds }),
            });
            await loadMenuAndRender();
            showToast('تم حفظ تعديل الإضافة.');
          } catch (err) {
            showToast(err.message || 'تعذر حفظ التعديل.');
          }
          return;
        }
        const delBtn = e.target.closest('.btn-delete-topping');
        if (delBtn) {
          const id = delBtn.dataset.toppingId;
          try {
            await apiFetch(`/api/admin/toppings/${id}`, {
              method: 'DELETE',
              headers: { 'x-admin-password': state.adminPassword },
            });
            await loadMenuAndRender();
            showToast('تم حذف الإضافة.');
          } catch (err) {
            showToast(err.message || 'تعذر حذف الإضافة.');
          }
        }
      });
    }

    // Site-wide menu discount admin form
    if ($('admin-tab-menu-discount')) {
      $('admin-tab-menu-discount').addEventListener('submit', async (e) => {
        e.preventDefault();
        const enabled = $('admin-discount-enabled').checked;
        const percent = Number($('admin-discount-percent').value) || 0;
        const label = $('admin-discount-label').value.trim();
        if (enabled && (percent <= 0 || percent > 90)) {
          showToast('يرجى إدخال نسبة خصم بين 1% و 90%.');
          return;
        }
        try {
          const res = await apiFetch('/api/admin/menu-discount', {
            method: 'PATCH',
            headers: { 'x-admin-password': state.adminPassword },
            body: JSON.stringify({ enabled, percent, label }),
          });
          state.menuDiscount = res.menuDiscount;
          syncDiscountAdminInputs();
          renderMenuGrid();
          showToast(res.menuDiscount.enabled ? `تم تطبيق خصم ${res.menuDiscount.percent}% على المنيو كله!` : 'تم إلغاء الخصم.');
        } catch (err) {
          showToast(err.message || 'تعذر حفظ الخصم.');
        }
      });
    }

    if ($('admin-disable-discount-btn')) {
      $('admin-disable-discount-btn').addEventListener('click', async () => {
        try {
          const res = await apiFetch('/api/admin/menu-discount', {
            method: 'PATCH',
            headers: { 'x-admin-password': state.adminPassword },
            body: JSON.stringify({ enabled: false, percent: 0, label: '' }),
          });
          state.menuDiscount = res.menuDiscount;
          syncDiscountAdminInputs();
          renderMenuGrid();
          showToast('تم إلغاء الخصم على المنيو كله.');
        } catch (err) {
          showToast(err.message || 'تعذر إلغاء الخصم.');
        }
      });
    }

    $('admin-tab-hero-card').addEventListener('submit', async (e) => {
      e.preventDefault();
      let imageUrl = $('admin-hero-image-url').value.trim() || null;
      const fileInput = $('admin-hero-image-file');
      try {
        if (fileInput.files && fileInput.files[0]) {
          imageUrl = await uploadImageFile(fileInput.files[0]);
          $('admin-hero-image-url').value = imageUrl;
        }
        const res = await apiFetch('/api/admin/hero-card', {
          method: 'PATCH',
          body: JSON.stringify({
            priceLabel: $('admin-hero-price-label').value.trim(),
            priceValue: $('admin-hero-price-value').value.trim(),
            svgKey: $('admin-hero-svg-key').value,
            imageUrl,
          }),
        });
        state.heroCard = res.heroCard;
        renderHeroCard();
        fileInput.value = '';
        showToast('تم تحديث بطاقة الهيرو بنجاح!');
      } catch (err) {
        showToast(err.message);
      }
    });

    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        $(btn.dataset.close).classList.add('hidden');
      });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
