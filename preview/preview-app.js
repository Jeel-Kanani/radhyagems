(() => {
  const STORAGE_KEY = 'radhya_preview_cart_v2';
  const WISHLIST_KEY = 'radhya_preview_wishlist_v1';
  const RECENT_KEY = 'radhya_preview_recent_v1';
  const CURRENCY_KEY = 'radhya_preview_currency_v1';
  const SHIPPING_THRESHOLD_USD = 150;

  const RATES = {
    USD: { symbol: '$', rate: 1, label: 'USD ($)' },
    INR: { symbol: '₹', rate: 84, label: 'INR (₹)' },
    GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' }
  };

  let currentCurrency = localStorage.getItem(CURRENCY_KEY) || 'USD';
  if (!RATES[currentCurrency]) currentCurrency = 'USD';

  const formatMoney = (usdVal) => {
    const cfg = RATES[currentCurrency] || RATES.USD;
    const val = Number(usdVal || 0) * cfg.rate;
    return currentCurrency === 'INR'
      ? `${cfg.symbol}${Math.round(val).toLocaleString('en-IN')}`
      : `${cfg.symbol}${val.toFixed(2)}`;
  };

  const getOptionSet = (category) => ({
    Rings: { label: 'Ring size', values: ['US 4.5', 'US 5', 'US 6', 'US 7', 'US 8', 'US 9'] },
    Necklaces: { label: 'Chain length', values: ['16 in', '18 in', '20 in'] },
    Pendants: { label: 'Chain length', values: ['16 in', '18 in', '20 in'] },
    Earrings: { label: 'Carat weight', values: ['1.00 CTW Set', '2.00 CTW Set', '3.00 CTW Set'] },
    Bracelets: { label: 'Wrist size', values: ['6 in', '6.5 in', '7 in', '7.5 in'] }
  }[category] || { label: 'Size', values: ['One size'] });

  const loadCart = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return { items: Array.isArray(parsed.items) ? parsed.items : [], note: parsed.note || '' };
    } catch {
      return { items: [], note: '' };
    }
  };
  const saveCart = (cart) => localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));

  const loadWishlist = () => {
    try {
      const items = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
      return Array.isArray(items) ? items : [];
    } catch { return []; }
  };
  const saveWishlist = (items) => localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));

  const crestMarkup = `
    <span class="radhya-brand-lockup">
      <img src="images/logo.jpeg" alt="RADHYA GEMS" class="radhya-logo-img" width="160" height="160">
      <span class="radhya-brand-text">
        <span class="radhya-brand-name">RADHYA GEMS</span>
        <span class="radhya-brand-sub">Natural &amp; Lab-Grown Diamonds</span>
      </span>
    </span>`;

  // Upgrade header brand lockup, wishlist button, currency selector, and WhatsApp FAB
  const enhanceChrome = () => {
    document.querySelectorAll('.site-header__brand').forEach((el) => {
      el.innerHTML = crestMarkup;
    });
    document.querySelectorAll('.site-footer__brand').forEach((el) => {
      el.innerHTML = crestMarkup.replace('radhya-brand-lockup', 'radhya-brand-lockup radhya-brand-lockup--footer');
    });

    const leftUtils = document.querySelector('.site-header__utilities--left');
    if (leftUtils && !leftUtils.querySelector('[data-preview-currency]')) {
      const wrap = document.createElement('div');
      wrap.className = 'site-header__country';
      wrap.innerHTML = `
        <select class="localization-select" data-preview-currency aria-label="Currency">
          ${Object.entries(RATES).map(([k, v]) => `<option value="${k}" ${k === currentCurrency ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>`;
      leftUtils.append(wrap);
    }

    const rightUtils = document.querySelector('.site-header__utilities--right');
    if (rightUtils && !rightUtils.querySelector('[data-open-wishlist]')) {
      const wishBtn = document.createElement('button');
      wishBtn.type = 'button';
      wishBtn.className = 'icon-button site-header__wishlist';
      wishBtn.dataset.openWishlist = '';
      wishBtn.setAttribute('aria-label', 'Saved Wishlist');
      wishBtn.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.7-9.2-9C1.6 8.3 3.7 5 7 5c1.9 0 3.6 1 5 2.7C13.4 6 15.1 5 17 5c3.3 0 5.4 3.3 4.2 6.5-1.7 4.3-9.2 9-9.2 9Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
        <span class="cart-count" data-wishlist-count>0</span>`;
      rightUtils.prepend(wishBtn);
    }

    if (!document.querySelector('.whatsapp-fab')) {
      const fab = document.createElement('a');
      fab.className = 'whatsapp-fab';
      fab.href = 'https://wa.me/17345783417';
      fab.target = '_blank';
      fab.rel = 'noopener noreferrer';
      fab.setAttribute('aria-label', 'WhatsApp Concierge');
      fab.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 21l4.8-1.2A8.8 8.8 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
        <span>WhatsApp</span>`;
      document.body.append(fab);
    }
  };

  const ensureModals = () => {
    if (!document.getElementById('CartDrawer')) {
      const cartEl = document.createElement('dialog');
      cartEl.id = 'CartDrawer';
      cartEl.className = 'cart-drawer';
      cartEl.setAttribute('aria-labelledby', 'CartDrawerTitle');
      cartEl.innerHTML = `
        <div class="cart-drawer__panel">
          <div class="cart-drawer__header">
            <h2 id="CartDrawerTitle">Your bag <span data-cart-count>(0)</span></h2>
            <button class="icon-button" type="button" data-close-cart aria-label="Close">✕</button>
          </div>
          <div class="cart-shipping-bar" data-shipping-bar>
            <p class="cart-shipping-bar__text" data-shipping-bar-text></p>
            <div class="cart-shipping-bar__track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <div class="cart-shipping-bar__fill" data-shipping-bar-fill></div>
            </div>
          </div>
          <div class="cart-drawer__content" data-cart-content aria-live="polite"></div>
          <div class="cart-drawer__footer" data-cart-footer hidden>
            <div class="cart-drawer__note">
              <label for="PreviewCartNote">Gift message or sizing instructions</label>
              <textarea id="PreviewCartNote" rows="2" placeholder="Add a handwritten card note, gift wrap request, or sizing note..." data-preview-cart-note></textarea>
            </div>
            <p class="cart-drawer__subtotal"><span>Subtotal</span><strong data-cart-subtotal>$0.00</strong></p>
            <p class="cart-drawer__tax-note">Complimentary velvet box included. Taxes/GST calculated at checkout.</p>
            <button class="button button--primary button--full" type="button" data-preview-checkout>Proceed to checkout</button>
            <div class="cart-drawer__links">
              <a class="text-button" href="collection.html?category=all">Continue shopping</a>
              <button class="text-button" type="button" data-preview-clear-cart>Clear bag</button>
            </div>
            <p class="form-status" data-cart-status role="status"></p>
          </div>
        </div>`;
      document.body.append(cartEl);
    }

    if (!document.getElementById('WishlistDrawer')) {
      const wEl = document.createElement('dialog');
      wEl.id = 'WishlistDrawer';
      wEl.className = 'cart-drawer wishlist-drawer';
      wEl.setAttribute('aria-labelledby', 'WishlistDrawerTitle');
      wEl.innerHTML = `
        <div class="cart-drawer__panel">
          <div class="cart-drawer__header">
            <h2 id="WishlistDrawerTitle">Saved Wishlist <span data-wishlist-count>(0)</span></h2>
            <button class="icon-button" type="button" data-close-wishlist aria-label="Close">✕</button>
          </div>
          <div class="cart-drawer__content" data-wishlist-content aria-live="polite"></div>
          <div class="cart-drawer__footer" data-wishlist-footer hidden>
            <div class="cart-drawer__links">
              <a class="text-button" href="collection.html?category=all">Continue shopping</a>
              <button class="text-button" type="button" data-clear-wishlist>Clear wishlist</button>
            </div>
          </div>
        </div>`;
      document.body.append(wEl);
    }

    if (!document.getElementById('SearchDrawer')) {
      const searchEl = document.createElement('dialog');
      searchEl.id = 'SearchDrawer';
      searchEl.className = 'search-drawer';
      searchEl.setAttribute('aria-labelledby', 'SearchDrawerTitle');
      searchEl.innerHTML = `
        <div class="search-drawer__panel page-width">
          <div class="search-drawer__header">
            <h2 id="SearchDrawerTitle" class="visually-hidden">Search</h2>
            <form class="search-drawer__form" data-preview-search-form>
              <label class="visually-hidden" for="PreviewSearchInput">Search jewellery</label>
              <input id="PreviewSearchInput" type="search" placeholder="Search rings, necklaces, polki, diamond..." autocomplete="off" data-preview-search-input>
              <button class="button button--primary" type="submit">Search</button>
            </form>
            <button class="icon-button" type="button" data-close-search aria-label="Close">✕</button>
          </div>
          <div class="search-drawer__quick-links" data-search-quick-links>
            <p class="eyebrow">Popular searches</p>
            <div class="search-drawer__chips">
              <a href="collection.html?category=Rings" class="search-chip">Rings</a>
              <a href="collection.html?category=Necklaces" class="search-chip">Necklaces</a>
              <a href="collection.html?category=Earrings" class="search-chip">Earrings</a>
              <a href="collection.html?category=Bracelets" class="search-chip">Bracelets</a>
              <a href="collection.html?category=Pendants" class="search-chip">Pendants</a>
            </div>
          </div>
          <div class="search-drawer__results" data-preview-search-results hidden></div>
        </div>`;
      document.body.append(searchEl);
    }

    if (!document.getElementById('QuickViewModal')) {
      const qvEl = document.createElement('dialog');
      qvEl.id = 'QuickViewModal';
      qvEl.className = 'quick-view-modal';
      qvEl.setAttribute('aria-labelledby', 'QuickViewTitle');
      qvEl.innerHTML = `
        <div class="quick-view-modal__panel">
          <button class="icon-button quick-view-modal__close" type="button" data-close-quick-view aria-label="Close">✕</button>
          <div class="quick-view-modal__body" data-quick-view-body></div>
        </div>`;
      document.body.append(qvEl);
    }

    if (!document.getElementById('SizeGuideModal')) {
      const sgEl = document.createElement('dialog');
      sgEl.id = 'SizeGuideModal';
      sgEl.className = 'size-guide-modal';
      sgEl.setAttribute('aria-labelledby', 'SizeGuideTitle');
      sgEl.innerHTML = `
        <div class="size-guide-modal__panel">
          <div class="size-guide-modal__header">
            <div><p class="eyebrow">Fit &amp; Measurements</p><h2 id="SizeGuideTitle">Jewellery Size Guide</h2></div>
            <button class="icon-button" type="button" data-close-size-guide aria-label="Close">✕</button>
          </div>
          <div class="size-guide-tabs" role="tablist">
            <button type="button" class="size-guide-tab is-active" data-size-tab="rings">Rings</button>
            <button type="button" class="size-guide-tab" data-size-tab="diamonds">Diamond Cuts &amp; IGI</button>
            <button type="button" class="size-guide-tab" data-size-tab="earrings">Earrings &amp; Carats</button>
            <button type="button" class="size-guide-tab" data-size-tab="necklaces">Necklaces</button>
            <button type="button" class="size-guide-tab" data-size-tab="bracelets">Bracelets</button>
          </div>
          <div class="size-guide-panel" data-size-panel="rings">
            <p>Measure the inside diameter of a ring that fits comfortably to match UK, US &amp; EU sizes.</p>
            <figure class="size-guide-visual"><img src="images/chart-ring-size.jpg" alt="RADHYA GEMS Official Ring Size Chart"></figure>
            <div class="size-guide-table-wrap"><table class="size-guide-table"><thead><tr><th>Inside Diameter</th><th>UK</th><th>US</th><th>EU</th></tr></thead><tbody><tr><td>0.55" | 14.05 mm</td><td>UK F</td><td>US 3.25</td><td>EU 44.5</td></tr><tr><td>0.58" | 14.65 mm</td><td>UK H</td><td>US 4.25</td><td>EU 46.5</td></tr><tr><td>0.60" | 15.50 mm</td><td>UK J</td><td>US 5</td><td>EU 48.5</td></tr><tr><td>0.64" | 16.10 mm</td><td>UK L</td><td>US 6</td><td>EU 51</td></tr><tr><td>0.65" | 16.50 mm</td><td>UK M</td><td>US 6.5</td><td>EU 52</td></tr><tr><td>0.70" | 17.40 mm</td><td>UK O</td><td>US 7</td><td>EU 55</td></tr><tr><td>0.72" | 18.20 mm</td><td>UK Q</td><td>US 8</td><td>EU 57</td></tr><tr><td>0.75" | 19.00 mm</td><td>UK S</td><td>US 9</td><td>EU 59.5</td></tr><tr><td>0.77" | 19.50 mm</td><td>UK T</td><td>US 9.5</td><td>EU 61</td></tr></tbody></table></div>
          </div>
          <div class="size-guide-panel" data-size-panel="diamonds" hidden data-cut-chart-group>
            <p>Select a diamond shape below to preview <strong>0.25 CT to 5.00 CT</strong> proportions on a US Size 6 finger, plus our IGI Certification report standard.</p>
            <div class="size-guide-cut-pills">
              <button type="button" class="option-pill is-selected" data-cut-chart-btn data-cut-src="images/chart-diamond-round.jpg" aria-pressed="true">Round</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-oval.jpg" aria-pressed="false">Oval</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-pear.jpg" aria-pressed="false">Pear</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-emerald.jpg" aria-pressed="false">Emerald</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-marquise.jpg" aria-pressed="false">Marquise</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-asscher.jpg" aria-pressed="false">Asscher</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-princess.jpg" aria-pressed="false">Princess</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-radiant.jpg" aria-pressed="false">Radiant</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-long-cushion.jpg" aria-pressed="false">Long Cushion</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-square-cushion.jpg" aria-pressed="false">Square Cushion</button>
              <button type="button" class="option-pill" data-cut-chart-btn data-cut-src="images/chart-diamond-heart.jpg" aria-pressed="false">Heart</button>
            </div>
            <div class="size-guide-visual-grid">
              <figure class="size-guide-visual"><img src="images/chart-diamond-round.jpg" alt="Diamond Size Guide on Size 6 Hand" data-cut-chart-img></figure>
              <figure class="size-guide-visual"><img src="images/chart-igi-cert.jpg" alt="IGI Certified Lab-Grown Diamond Guide"></figure>
            </div>
          </div>
          <div class="size-guide-panel" data-size-panel="earrings" hidden>
            <p><strong>Oval Studs with Detachable Jackets Carat Guide:</strong></p>
            <div class="size-guide-visual-grid">
              <figure class="size-guide-visual"><img src="images/chart-earring-ctw.jpg" alt="Earring Carat Weight Guide"></figure>
              <figure class="size-guide-visual"><img src="images/chart-earring-oval.jpg" alt="Oval Earring On-Ear Size Guide"></figure>
            </div>
            <div class="size-guide-table-wrap"><table class="size-guide-table"><thead><tr><th>Set</th><th>Studs Pair</th><th>Each Stud</th><th>Jackets Pair</th><th>Each Jacket</th></tr></thead><tbody><tr><td>1.00 CTW</td><td>0.34 CTW</td><td>0.17 CT</td><td>0.66 CTW</td><td>0.33 CT</td></tr><tr><td>2.00 CTW</td><td>0.66 CTW</td><td>0.33 CT</td><td>1.34 CTW</td><td>0.67 CT</td></tr><tr><td>3.00 CTW</td><td>1.00 CTW</td><td>0.50 CT</td><td>2.00 CTW</td><td>1.00 CT</td></tr></tbody></table></div>
          </div>
          <div class="size-guide-panel" data-size-panel="necklaces" hidden>
            <div class="size-guide-table-wrap"><table class="size-guide-table"><thead><tr><th>Length</th><th>Style</th><th>Placement</th></tr></thead><tbody><tr><td>16 in</td><td>Collarbone</td><td>Rests along the collarbone</td></tr><tr><td>18 in</td><td>Princess</td><td>Classic everyday drop</td></tr><tr><td>20 in</td><td>Matinee</td><td>Ideal for layering</td></tr></tbody></table></div>
          </div>
          <div class="size-guide-panel" data-size-panel="bracelets" hidden>
            <div class="size-guide-table-wrap"><table class="size-guide-table"><thead><tr><th>Size</th><th>Wrist</th><th>Fit</th></tr></thead><tbody><tr><td>6 in</td><td>5.2–5.6 in</td><td>Close fit</td></tr><tr><td>6.5 in</td><td>5.7–6.1 in</td><td>Standard fit</td></tr><tr><td>7 in</td><td>6.2–6.6 in</td><td>Relaxed fit</td></tr></tbody></table></div>
          </div>
        </div>`;
      document.body.append(sgEl);
    }

    if (!document.getElementById('VirtualTryOnModal')) {
      const vtEl = document.createElement('dialog');
      vtEl.id = 'VirtualTryOnModal';
      vtEl.className = 'size-guide-modal virtual-tryon-modal';
      vtEl.setAttribute('aria-labelledby', 'VirtualTryOnTitle');
      vtEl.dataset.tryonImgHand = 'images/tryon-hand.jpg';
      vtEl.dataset.tryonImgNeck = 'images/tryon-neck.jpg';
      vtEl.dataset.tryonImgEar = 'images/tryon-ear.jpg';
      vtEl.innerHTML = `
        <div class="size-guide-modal__panel">
          <div class="size-guide-modal__header">
            <div><p class="eyebrow">Atelier AR Studio</p><h2 id="VirtualTryOnTitle">Realistic Virtual Try-On</h2></div>
            <button class="icon-button" type="button" data-close-tryon aria-label="Close">✕</button>
          </div>
          <div class="tryon-layout">
            <div class="tryon-stage">
              <canvas class="tryon-canvas" data-tryon-canvas width="640" height="640"></canvas>
              <video class="tryon-camera-feed" data-tryon-video autoplay playsinline muted hidden></video>
              <div class="tryon-stage__hint">Drag jewellery to position · Pinch/slider to resize · Turn dial to angle</div>
            </div>
            <div class="tryon-controls">
              <p class="tryon-piece-name" data-tryon-piece-name>Selected Piece</p>
              <div class="tryon-control-group">
                <span class="eyebrow">1. Studio Model, Live Camera, or Your Photo</span>
                <div class="tryon-presets">
                  <button type="button" class="option-pill is-selected" data-tryon-bg="hand">Model Hand (Rings)</button>
                  <button type="button" class="option-pill" data-tryon-bg="neck">Model Neckline</button>
                  <button type="button" class="option-pill" data-tryon-bg="ear">Model Portrait (Earrings)</button>
                </div>
                <div class="tryon-source-actions">
                  <button type="button" class="button button--outline" data-tryon-camera-btn>Use Live Camera</button>
                  <label class="button button--outline tryon-upload-btn">
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" class="visually-hidden" data-tryon-upload>
                  </label>
                </div>
                <p class="tryon-camera-status" data-tryon-camera-status aria-live="polite"></p>
              </div>
              <div class="tryon-control-group">
                <label for="TryOnScale">2. Piece Size</label>
                <input id="TryOnScale" type="range" min="35" max="175" value="88" data-tryon-scale>
              </div>
              <div class="tryon-control-group">
                <label for="TryOnRotate">3. Tilt &amp; Angle</label>
                <input id="TryOnRotate" type="range" min="-45" max="45" value="0" data-tryon-rotate>
              </div>
              <div class="tryon-control-group">
                <label class="tryon-toggle-row">
                  <input type="checkbox" checked data-tryon-remove-bg>
                  <span>Auto-blend &amp; remove studio background</span>
                </label>
              </div>
              <div class="tryon-footer-actions">
                <button type="button" class="button button--outline" data-tryon-reset>Reset Position</button>
                <button type="button" class="button button--primary" data-tryon-download>Save Look PNG</button>
              </div>
            </div>
          </div>
        </div>`;
      document.body.append(vtEl);
    }
  };

  const renderCard = (p) => {
    const discountPct = p.compareAt && p.compareAt > p.price
      ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100)
      : 0;
    const badgeHtml = discountPct > 0
      ? `<span class="product-card__badge product-card__badge--sale">Save ${discountPct}%</span>`
      : p.badge
        ? `<span class="product-card__badge${p.badge === 'Limited Edition' ? ' product-card__badge--accent' : ''}">${p.badge}</span>`
        : '';

    return `
      <article class="product-card">
        <div class="product-card__media">
          <a class="product-card__image-link" href="product.html?handle=${encodeURIComponent(p.handle)}">
            <img class="product-card__image" src="${p.image}" alt="${p.title}" loading="lazy">
            <img class="product-card__image product-card__image--alternate" src="${p.alternate}" alt="" aria-hidden="true" loading="lazy">
          </a>
          ${badgeHtml}
          <button class="product-card__wishlist" type="button" data-wishlist-toggle="${p.handle}" aria-pressed="false" aria-label="Save ${p.title} to wishlist">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.7-9.2-9C1.6 8.3 3.7 5 7 5c1.9 0 3.6 1 5 2.7C13.4 6 15.1 5 17 5c3.3 0 5.4 3.3 4.2 6.5-1.7 4.3-9.2 9-9.2 9Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
          </button>
          <button class="product-card__quick-view" type="button" data-quick-view="${p.handle}">Quick view</button>
        </div>
        <div class="product-card__details">
          <span class="product-card__type">${p.category} · ${p.purity}</span>
          <a class="product-card__title" href="product.html?handle=${encodeURIComponent(p.handle)}">${p.title}</a>
          <div class="price"><span>${formatMoney(p.price)}</span>${discountPct > 0 ? `<s>${formatMoney(p.compareAt)}</s>` : ''}</div>
          <div class="product-card__actions">
            <button class="text-button" type="button" data-add-handle="${p.handle}">Quick add</button>
          </div>
        </div>
      </article>`;
  };

  const renderWishlist = () => {
    const handles = loadWishlist();
    const products = (window.demoProducts || []).filter((p) => handles.includes(p.handle));
    document.querySelectorAll('[data-wishlist-count]').forEach((el) => {
      el.textContent = el.textContent.trim().startsWith('(') ? `(${products.length})` : String(products.length);
    });
    document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
      const active = handles.includes(btn.dataset.wishlistToggle);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const content = document.querySelector('[data-wishlist-content]');
    const footer = document.querySelector('[data-wishlist-footer]');
    if (footer) footer.hidden = products.length === 0;
    if (!content) return;
    if (products.length === 0) {
      content.innerHTML = `<div class="cart-drawer__empty"><p>You haven't saved any jewellery pieces yet.</p><a class="button button--outline" href="collection.html?category=all">Explore collections</a></div>`;
      return;
    }
    content.innerHTML = `<ul class="cart-lines">${products.map((p) => `
      <li class="cart-line">
        <a href="product.html?handle=${encodeURIComponent(p.handle)}" class="cart-line__image"><img src="${p.image}" alt="${p.title}"></a>
        <div class="cart-line__details">
          <div class="cart-line__top">
            <a class="cart-line__title" href="product.html?handle=${encodeURIComponent(p.handle)}">${p.title}</a>
            <button class="icon-button cart-line__remove" type="button" data-wishlist-toggle="${p.handle}" aria-label="Remove">×</button>
          </div>
          <small>${p.purity} · ${p.material}</small>
          <span class="cart-line__price">${formatMoney(p.price)}</span>
          <button class="text-button" type="button" data-add-handle="${p.handle}">Move to bag</button>
        </div>
      </li>`).join('')}</ul>`;
  };

  const renderCart = () => {
    const cart = loadCart();
    const totalCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
    const totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = el.textContent.trim().startsWith('(') ? `(${totalCount})` : String(totalCount);
    });
    document.querySelectorAll('[data-cart-subtotal]').forEach((el) => {
      el.textContent = formatMoney(totalPrice);
    });

    const pct = Math.min(100, Math.round((totalPrice / SHIPPING_THRESHOLD_USD) * 100));
    const remaining = Math.max(0, SHIPPING_THRESHOLD_USD - totalPrice);
    document.querySelectorAll('[data-shipping-bar]').forEach((bar) => {
      const text = bar.querySelector('[data-shipping-bar-text]');
      const fill = bar.querySelector('[data-shipping-bar-fill]');
      if (fill) fill.style.width = `${pct}%`;
      if (text) {
        text.textContent = remaining === 0
          ? 'You have unlocked complimentary insured shipping'
          : `Add ${formatMoney(remaining)} more for complimentary insured shipping`;
      }
    });

    const footer = document.querySelector('[data-cart-footer]');
    if (footer) footer.hidden = cart.items.length === 0;
    const noteEl = document.querySelector('[data-preview-cart-note]');
    if (noteEl && document.activeElement !== noteEl) noteEl.value = cart.note || '';

    const content = document.querySelector('[data-cart-content]');
    if (!content) return;
    if (cart.items.length === 0) {
      content.innerHTML = `<div class="cart-drawer__empty"><p>Your bag is currently empty.</p><a class="button button--outline" href="collection.html?category=all">Explore the collection</a></div>`;
      return;
    }

    content.innerHTML = `<ul class="cart-lines">${cart.items.map((item, idx) => {
      const prod = (window.demoProducts || []).find((p) => p.handle === item.handle);
      const maxStock = prod?.stock || 10;
      return `
      <li class="cart-line">
        <a href="product.html?handle=${encodeURIComponent(item.handle)}" class="cart-line__image"><img src="${item.image}" alt="${item.title}"></a>
        <div class="cart-line__details">
          <div class="cart-line__top">
            <a class="cart-line__title" href="product.html?handle=${encodeURIComponent(item.handle)}">${item.title}</a>
            <button class="icon-button cart-line__remove" type="button" data-preview-remove="${idx}" aria-label="Remove">×</button>
          </div>
          ${item.variant ? `<small>${item.variant}</small>` : ''}
          <span class="cart-line__price">${formatMoney(item.price * item.quantity)}</span>
          <div class="quantity-stepper">
            <button type="button" class="quantity-stepper__btn" data-preview-qty-idx="${idx}" data-preview-step="-1" aria-label="Decrease quantity">−</button>
            <input type="number" value="${item.quantity}" min="1" max="${maxStock}" readonly aria-label="Quantity">
            <button type="button" class="quantity-stepper__btn" data-preview-qty-idx="${idx}" data-preview-step="1" ${item.quantity >= maxStock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
          </div>
        </div>
      </li>`;
    }).join('')}</ul>`;
    document.dispatchEvent(new CustomEvent('radhya:preview-cart-updated'));
  };

  const getVariantInCart = (handle, variant) => {
    const cart = loadCart();
    const item = cart.items.find((i) => i.handle === handle && i.variant === variant);
    return item ? Number(item.quantity || 0) : 0;
  };

  const addItem = (handle, variant, quantity = 1) => {
    const products = window.demoProducts || [];
    const product = products.find((p) => p.handle === handle) || products[0];
    if (!product) return { added: 0, maxReached: true };
    const maxStock = product.stock || 10;
    const opt = getOptionSet(product.category);
    const chosenVariant = variant || `${opt.values[0]} · ${product.purity} · ${product.material}`;
    const cart = loadCart();
    const existing = cart.items.find((i) => i.handle === product.handle && i.variant === chosenVariant);
    const currentQty = existing ? Number(existing.quantity || 0) : 0;
    const remaining = Math.max(0, maxStock - currentQty);
    const status = document.querySelector('[data-cart-status]');
    if (remaining <= 0) {
      if (status) status.textContent = `Maximum available stock (${maxStock}) already in your bag.`;
      document.getElementById('CartDrawer')?.showModal?.();
      return { added: 0, maxReached: true };
    }
    const toAdd = Math.min(remaining, Math.max(1, Number(quantity || 1)));
    if (existing) existing.quantity += toAdd;
    else cart.items.push({ handle: product.handle, title: product.title, price: product.price, image: product.image, variant: chosenVariant, quantity: toAdd });
    saveCart(cart);
    renderCart();
    if (status) status.textContent = toAdd < Number(quantity) ? `Added ${toAdd} (maximum ${maxStock} available in stock).` : 'Added to your bag.';
    document.getElementById('CartDrawer')?.showModal?.();
    return { added: toAdd, maxReached: currentQty + toAdd >= maxStock };
  };

  const recordRecent = (handle) => {
    try {
      let list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (!Array.isArray(list)) list = [];
      list = [handle, ...list.filter((h) => h !== handle)].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch {}
  };

  const getRecentProducts = (excludeHandle) => {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || [];
      return list
        .filter((h) => h !== excludeHandle)
        .map((h) => (window.demoProducts || []).find((p) => p.handle === h))
        .filter(Boolean)
        .slice(0, 4);
    } catch { return []; }
  };

  window.previewStore = { addItem, getVariantInCart, renderCart, renderWishlist, renderCard, formatMoney, getOptionSet, recordRecent, getRecentProducts };

  enhanceChrome();
  ensureModals();
  renderCart();
  renderWishlist();

  // Realistic Virtual Try-On Studio Controller
  const tryOnDialog = document.getElementById('VirtualTryOnModal');
  if (tryOnDialog) {
    const canvas = tryOnDialog.querySelector('[data-tryon-canvas]');
    const ctx = canvas?.getContext('2d');
    const videoEl = tryOnDialog.querySelector('[data-tryon-video]');
    const camStatus = tryOnDialog.querySelector('[data-tryon-camera-status]');
    const removeBgCheckbox = tryOnDialog.querySelector('[data-tryon-remove-bg]');

    const studioUrls = {
      hand: tryOnDialog.dataset.tryonImgHand,
      neck: tryOnDialog.dataset.tryonImgNeck,
      ear: tryOnDialog.dataset.tryonImgEar
    };
    const studioImgs = {};
    let bgMode = 'hand';
    let pieceScale = 0.88;
    let pieceRotate = 0;
    let pieceX = 315;
    let pieceY = 265;
    let pieceRawImg = null;
    let pieceCutoutCanvas = null;
    let customBgImg = null;
    let cameraStream = null;
    let cameraRaf = null;
    let dragging = false;

    const getDefaultAnchor = (mode) => {
      if (mode === 'neck') return { x: 320, y: 315, scale: 0.95 };
      if (mode === 'ear') return { x: 268, y: 375, scale: 0.65 };
      return { x: 306, y: 270, scale: 0.72 };
    };

    const buildCutout = (img) => {
      if (!img || !img.complete || !img.naturalWidth) return null;
      const off = document.createElement('canvas');
      const maxDim = 420;
      const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      off.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      off.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      const octx = off.getContext('2d', { willReadFrequently: true });
      if (!octx) return off;
      octx.drawImage(img, 0, 0, off.width, off.height);

      if (!removeBgCheckbox?.checked) return off;

      try {
        const imgData = octx.getImageData(0, 0, off.width, off.height);
        const d = imgData.data;
        const sampleAt = (x, y) => {
          const i = (y * off.width + x) * 4;
          return [d[i], d[i + 1], d[i + 2]];
        };
        const corners = [
          sampleAt(2, 2),
          sampleAt(off.width - 3, 2),
          sampleAt(2, off.height - 3),
          sampleAt(off.width - 3, off.height - 3)
        ];
        const bgR = corners.reduce((s, c) => s + c[0], 0) / 4;
        const bgG = corners.reduce((s, c) => s + c[1], 0) / 4;
        const bgB = corners.reduce((s, c) => s + c[2], 0) / 4;

        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.hypot(d[i] - bgR, d[i + 1] - bgG, d[i + 2] - bgB);
          if (dist < 26) d[i + 3] = 0;
          else if (dist < 54) d[i + 3] = Math.round(((dist - 26) / 28) * 255);
        }
        octx.putImageData(imgData, 0, 0);
      } catch {}
      return off;
    };

    const loadStudioBg = (mode) => {
      if (studioImgs[mode]) return studioImgs[mode];
      const url = studioUrls[mode];
      if (!url) return null;
      const img = new Image();
      img.onload = () => drawTryOn();
      img.src = url;
      studioImgs[mode] = img;
      return img;
    };

    const stopCamera = () => {
      if (cameraRaf) {
        window.cancelAnimationFrame(cameraRaf);
        cameraRaf = null;
      }
      if (cameraStream) {
        cameraStream.getTracks().forEach((t) => t.stop());
        cameraStream = null;
      }
      if (videoEl) videoEl.srcObject = null;
      const camBtn = tryOnDialog.querySelector('[data-tryon-camera-btn]');
      if (camBtn) camBtn.textContent = 'Use Live Camera';
    };

    const drawCover = (source, sw, sh, dw, dh, mirror = false) => {
      const ratio = Math.max(dw / sw, dh / sh);
      const nw = sw * ratio;
      const nh = sh * ratio;
      ctx.save();
      if (mirror) {
        ctx.translate(dw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, (dw - nw) / 2, (dh - nh) / 2, nw, nh);
      ctx.restore();
    };

    const drawTryOn = () => {
      if (!ctx || !canvas) return;
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (cameraStream && videoEl && videoEl.readyState >= 2) {
        drawCover(videoEl, videoEl.videoWidth || w, videoEl.videoHeight || h, w, h, true);
      } else if (customBgImg && customBgImg.complete) {
        drawCover(customBgImg, customBgImg.naturalWidth, customBgImg.naturalHeight, w, h, false);
      } else {
        const bgImg = loadStudioBg(bgMode);
        if (bgImg && bgImg.complete && bgImg.naturalWidth) {
          drawCover(bgImg, bgImg.naturalWidth, bgImg.naturalHeight, w, h, false);
        } else {
          ctx.fillStyle = '#efe7da';
          ctx.fillRect(0, 0, w, h);
        }
      }

      if (pieceCutoutCanvas) {
        const baseSize = 180 * pieceScale;
        const aspect = pieceCutoutCanvas.height / pieceCutoutCanvas.width;
        const drawW = baseSize;
        const drawH = baseSize * aspect;
        ctx.save();
        ctx.translate(pieceX, pieceY);
        ctx.rotate((pieceRotate * Math.PI) / 180);
        ctx.shadowColor = 'rgba(20, 14, 10, 0.36)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(pieceCutoutCanvas, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }
    };

    const renderCameraLoop = () => {
      if (!cameraStream || !tryOnDialog.open) return;
      drawTryOn();
      cameraRaf = window.requestAnimationFrame(renderCameraLoop);
    };

    tryOnDialog.querySelector('[data-tryon-scale]')?.addEventListener('input', (e) => {
      pieceScale = Number(e.target.value) / 100;
      drawTryOn();
    });
    tryOnDialog.querySelector('[data-tryon-rotate]')?.addEventListener('input', (e) => {
      pieceRotate = Number(e.target.value);
      drawTryOn();
    });
    removeBgCheckbox?.addEventListener('change', () => {
      if (pieceRawImg) {
        pieceCutoutCanvas = buildCutout(pieceRawImg);
        drawTryOn();
      }
    });
    tryOnDialog.querySelector('[data-tryon-upload]')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      stopCamera();
      const reader = new FileReader();
      reader.onload = () => { const img = new Image(); img.onload = () => { customBgImg = img; drawTryOn(); }; img.src = reader.result; };
      reader.readAsDataURL(file);
    });
    canvas?.addEventListener('pointerdown', () => { dragging = true; });
    canvas?.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const rect = canvas.getBoundingClientRect();
      pieceX = ((e.clientX - rect.left) / rect.width) * canvas.width;
      pieceY = ((e.clientY - rect.top) / rect.height) * canvas.height;
      drawTryOn();
    });
    window.addEventListener('pointerup', () => { dragging = false; });

    window.openPreviewTryOn = (title, type, imageSrc) => {
      const lowType = String(type || '').toLowerCase();
      bgMode = lowType.includes('neck') || lowType.includes('pend') || lowType.includes('chain') ? 'neck' : lowType.includes('ear') ? 'ear' : 'hand';
      const anchor = getDefaultAnchor(bgMode);
      pieceX = anchor.x;
      pieceY = anchor.y;
      pieceScale = anchor.scale;
      pieceRotate = 0;
      const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
      const rotSlider = tryOnDialog.querySelector('[data-tryon-rotate]');
      if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
      if (rotSlider) rotSlider.value = '0';
      tryOnDialog.querySelectorAll('[data-tryon-bg]').forEach((b) => b.classList.toggle('is-selected', b.dataset.tryonBg === bgMode));
      tryOnDialog.querySelector('[data-tryon-piece-name]').textContent = title || 'Jewellery Piece';
      if (imageSrc) {
        pieceRawImg = new Image();
        pieceRawImg.onload = () => {
          pieceCutoutCanvas = buildCutout(pieceRawImg);
          drawTryOn();
        };
        pieceRawImg.src = imageSrc;
      }
      loadStudioBg(bgMode);
      tryOnDialog.showModal?.();
      drawTryOn();
    };
    window.redrawPreviewTryOn = (opts) => {
      if (opts?.bg) {
        stopCamera();
        customBgImg = null;
        bgMode = opts.bg;
        const anchor = getDefaultAnchor(bgMode);
        pieceX = anchor.x;
        pieceY = anchor.y;
        pieceScale = anchor.scale;
        const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
        if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
      }
      if (opts?.reset) {
        const anchor = getDefaultAnchor(bgMode);
        pieceX = anchor.x;
        pieceY = anchor.y;
        pieceScale = anchor.scale;
        pieceRotate = 0;
        const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
        const rotSlider = tryOnDialog.querySelector('[data-tryon-rotate]');
        if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
        if (rotSlider) rotSlider.value = '0';
      }
      if (opts?.toggleCamera) {
        if (cameraStream) {
          stopCamera();
          drawTryOn();
          return;
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          if (camStatus) camStatus.textContent = 'Camera is not supported in this browser — upload a photo instead.';
          return;
        }
        if (camStatus) camStatus.textContent = 'Starting live camera...';
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 960 } } })
          .then(async (stream) => {
            cameraStream = stream;
            if (videoEl) {
              videoEl.srcObject = stream;
              await videoEl.play();
            }
            if (camStatus) camStatus.textContent = '';
            const btn = tryOnDialog.querySelector('[data-tryon-camera-btn]');
            if (btn) btn.textContent = 'Stop Camera';
            renderCameraLoop();
          })
          .catch(() => {
            if (camStatus) camStatus.textContent = 'Camera permission denied — use Studio Models or Upload Photo.';
          });
        return;
      }
      if (opts?.download && canvas) {
        try {
          const link = document.createElement('a');
          link.download = 'radhya-gems-tryon.png';
          link.href = canvas.toDataURL('image/png');
          link.click();
        } catch {}
        return;
      }
      if (opts?.close) stopCamera();
      drawTryOn();
    };
  }

  document.addEventListener('change', (e) => {
    if (e.target.matches('[data-preview-currency]')) {
      currentCurrency = e.target.value;
      localStorage.setItem(CURRENCY_KEY, currentCurrency);
      window.location.reload();
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-cart]')) {
      e.preventDefault();
      document.getElementById('CartDrawer')?.showModal?.();
      return;
    }
    if (e.target.closest('[data-close-cart]') || e.target.id === 'CartDrawer') {
      document.getElementById('CartDrawer')?.close?.();
      return;
    }
    if (e.target.closest('[data-open-wishlist]')) {
      e.preventDefault();
      renderWishlist();
      document.getElementById('WishlistDrawer')?.showModal?.();
      return;
    }
    if (e.target.closest('[data-close-wishlist]') || e.target.id === 'WishlistDrawer') {
      document.getElementById('WishlistDrawer')?.close?.();
      return;
    }
    const wishBtn = e.target.closest('[data-wishlist-toggle]');
    if (wishBtn) {
      e.preventDefault();
      const handle = wishBtn.dataset.wishlistToggle;
      let items = loadWishlist();
      if (items.includes(handle)) items = items.filter((h) => h !== handle);
      else items.unshift(handle);
      saveWishlist(items);
      renderWishlist();
      return;
    }
    if (e.target.closest('[data-clear-wishlist]')) {
      saveWishlist([]);
      renderWishlist();
      return;
    }
    if (e.target.closest('[data-open-search]')) {
      e.preventDefault();
      document.getElementById('SearchDrawer')?.showModal?.();
      setTimeout(() => document.getElementById('PreviewSearchInput')?.focus(), 40);
      return;
    }
    if (e.target.closest('[data-close-search]') || e.target.id === 'SearchDrawer') {
      document.getElementById('SearchDrawer')?.close?.();
      return;
    }
    if (e.target.closest('[data-open-size-guide]')) {
      e.preventDefault();
      document.getElementById('SizeGuideModal')?.showModal?.();
      return;
    }
    if (e.target.closest('[data-close-size-guide]') || e.target.id === 'SizeGuideModal') {
      document.getElementById('SizeGuideModal')?.close?.();
      return;
    }
    const tryBtn = e.target.closest('[data-open-tryon]');
    if (tryBtn && window.openPreviewTryOn) {
      e.preventDefault();
      window.openPreviewTryOn(tryBtn.dataset.tryonTitle, tryBtn.dataset.tryonType || '', tryBtn.dataset.tryonImage);
      return;
    }
    if (e.target.closest('[data-close-tryon]') || e.target.id === 'VirtualTryOnModal') {
      window.redrawPreviewTryOn?.({ close: true });
      document.getElementById('VirtualTryOnModal')?.close?.();
      return;
    }
    const tryBg = e.target.closest('[data-tryon-bg]');
    if (tryBg && window.redrawPreviewTryOn) {
      document.querySelectorAll('[data-tryon-bg]').forEach((b) => b.classList.toggle('is-selected', b === tryBg));
      window.redrawPreviewTryOn({ bg: tryBg.dataset.tryonBg });
      return;
    }
    if (e.target.closest('[data-tryon-camera-btn]') && window.redrawPreviewTryOn) {
      window.redrawPreviewTryOn({ toggleCamera: true });
      return;
    }
    if (e.target.closest('[data-tryon-reset]') && window.redrawPreviewTryOn) {
      window.redrawPreviewTryOn({ reset: true });
      return;
    }
    if (e.target.closest('[data-tryon-download]') && window.redrawPreviewTryOn) {
      window.redrawPreviewTryOn({ download: true });
      return;
    }
    const sizeTab = e.target.closest('[data-size-tab]');
    if (sizeTab) {
      const target = sizeTab.dataset.sizeTab;
      document.querySelectorAll('[data-size-tab]').forEach((t) => t.classList.toggle('is-active', t === sizeTab));
      document.querySelectorAll('[data-size-panel]').forEach((p) => { p.hidden = p.dataset.sizePanel !== target; });
      return;
    }
    const cutBtn = e.target.closest('[data-cut-chart-btn]');
    if (cutBtn) {
      const group = cutBtn.closest('[data-cut-chart-group]');
      const img = group?.querySelector('[data-cut-chart-img]');
      group?.querySelectorAll('[data-cut-chart-btn]').forEach((b) => {
        const active = b === cutBtn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (img && cutBtn.dataset.cutSrc) img.src = cutBtn.dataset.cutSrc;
      return;
    }
    const qvBtn = e.target.closest('[data-quick-view]');
    if (qvBtn) {
      e.preventDefault();
      const handle = qvBtn.dataset.quickView;
      const product = (window.demoProducts || []).find((p) => p.handle === handle);
      const modal = document.getElementById('QuickViewModal');
      if (!product || !modal) return;
      const opt = getOptionSet(product.category);
      modal.querySelector('[data-quick-view-body]').innerHTML = `
        <div class="quick-view__grid">
          <div class="quick-view__media"><img src="${product.image}" alt="${product.title}"></div>
          <div class="quick-view__info">
            <p class="eyebrow">${product.category} · ${product.purity}</p>
            <h2 id="QuickViewTitle">${product.title}</h2>
            <div class="product-info__price"><span>${formatMoney(product.price)}</span></div>
            <p class="product-availability">In stock — ready to dispatch</p>
            <p>${product.description}</p>
            <div class="product-options" style="margin-block: 1rem;">
              <fieldset class="product-option-group">
                <div class="product-option-group__header"><legend>${opt.label}</legend></div>
                <div class="product-option-pills">
                  ${opt.values.map((v, i) => `<button type="button" class="option-pill${i === 0 ? ' is-selected' : ''}" data-qv-pill="${v}">${v}</button>`).join('')}
                </div>
              </fieldset>
            </div>
            <button class="button button--primary button--full" type="button" data-qv-add="${product.handle}">Add to bag</button>
            <a class="text-button quick-view__full-link" href="product.html?handle=${encodeURIComponent(product.handle)}">View full piece details</a>
          </div>
        </div>`;
      modal.showModal?.();
      return;
    }
    if (e.target.closest('[data-close-quick-view]') || e.target.id === 'QuickViewModal') {
      document.getElementById('QuickViewModal')?.close?.();
      return;
    }
    const qvPill = e.target.closest('[data-qv-pill]');
    if (qvPill) {
      qvPill.parentElement.querySelectorAll('[data-qv-pill]').forEach((p) => p.classList.toggle('is-selected', p === qvPill));
      return;
    }
    const qvAdd = e.target.closest('[data-qv-add]');
    if (qvAdd) {
      const selected = document.querySelector('#QuickViewModal [data-qv-pill].is-selected')?.dataset.qvPill;
      const prod = (window.demoProducts || []).find((p) => p.handle === qvAdd.dataset.qvAdd);
      document.getElementById('QuickViewModal')?.close?.();
      addItem(qvAdd.dataset.qvAdd, selected ? `${selected} · ${prod?.purity || ''} · ${prod?.material || ''}` : undefined, 1);
      return;
    }
    const addBtn = e.target.closest('[data-add-handle]');
    if (addBtn) {
      e.preventDefault();
      addItem(addBtn.dataset.addHandle);
      return;
    }
    const stepBtn = e.target.closest('[data-preview-qty-idx]');
    if (stepBtn) {
      const cart = loadCart();
      const idx = Number(stepBtn.dataset.previewQtyIdx);
      const step = Number(stepBtn.dataset.previewStep);
      const status = document.querySelector('[data-cart-status]');
      if (cart.items[idx]) {
        const prod = (window.demoProducts || []).find((p) => p.handle === cart.items[idx].handle);
        const maxStock = prod?.stock || 10;
        const rawNext = cart.items[idx].quantity + step;
        if (rawNext > maxStock) {
          if (status) status.textContent = `Maximum available stock (${maxStock}) reached.`;
          return;
        }
        cart.items[idx].quantity = rawNext;
        if (cart.items[idx].quantity <= 0) cart.items.splice(idx, 1);
        saveCart(cart);
        renderCart();
        if (status) status.textContent = '';
      }
      return;
    }
    const remBtn = e.target.closest('[data-preview-remove]');
    if (remBtn) {
      const cart = loadCart();
      cart.items.splice(Number(remBtn.dataset.previewRemove), 1);
      saveCart(cart);
      renderCart();
      return;
    }
    if (e.target.closest('[data-preview-clear-cart]')) {
      saveCart({ items: [], note: '' });
      renderCart();
      return;
    }
    if (e.target.closest('[data-preview-checkout]')) {
      const status = document.querySelector('[data-cart-status]');
      if (status) status.textContent = 'Preview checkout — publish to Shopify to accept UPI, Cards & International payments.';
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-preview-cart-note]')) {
      const cart = loadCart();
      cart.note = e.target.value;
      saveCart(cart);
    }
    if (e.target.matches('[data-preview-search-input]')) {
      const q = e.target.value.trim().toLowerCase();
      const resEl = document.querySelector('[data-preview-search-results]');
      const quickEl = document.querySelector('[data-search-quick-links]');
      if (!resEl) return;
      if (!q) {
        resEl.hidden = true;
        if (quickEl) quickEl.hidden = false;
        return;
      }
      if (quickEl) quickEl.hidden = true;
      const matches = (window.demoProducts || []).filter((p) =>
        p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.material.toLowerCase().includes(q) || p.stone.toLowerCase().includes(q)
      ).slice(0, 8);
      resEl.innerHTML = matches.length
        ? `<div class="search-results__grid">${matches.map((p) => `
            <a class="search-result-card" href="product.html?handle=${encodeURIComponent(p.handle)}">
              <div class="search-result-card__img"><img src="${p.image}" alt="${p.title}"></div>
              <span class="search-result-card__title">${p.title}</span>
              <span class="search-result-card__price">${formatMoney(p.price)}</span>
            </a>`).join('')}</div>`
        : `<p>No matching pieces found for "${q}".</p>`;
      resEl.hidden = false;
    }
  });
})();
