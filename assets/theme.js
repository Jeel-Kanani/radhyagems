(() => {
  const config = window.themeConfig || {};
  const strings = config.strings || {};
  const cartDialog = document.getElementById('CartDrawer');
  const searchDialog = document.getElementById('SearchDrawer');
  const quickViewDialog = document.getElementById('QuickViewModal');
  const sizeGuideDialog = document.getElementById('SizeGuideModal');
  const zoomDialog = document.getElementById('ProductZoomModal');

  const formatMoney = (cents) => {
    const raw = Number(cents || 0) / 100;
    const amount = raw.toFixed(2);
    const withoutDecimals = String(Math.round(raw));
    const withThousands = amount.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const withoutDecimalsWithThousands = withoutDecimals.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (config.moneyFormat || '${{amount}}')
      .replace(/<[^>]*>/g, '')
      .replace(/\{\{\s*amount\s*\}\}/g, withThousands)
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, withoutDecimals)
      .replace(/\{\{\s*amount_with_comma_separator\s*\}\}/g, withThousands.replace(/,/g, 'X').replace('.', ',').replace(/X/g, '.'))
      .replace(/\{\{\s*amount_no_decimals_with_comma_separator\s*\}\}/g, withoutDecimalsWithThousands.replace(/,/g, '.'));
  };

  const FLAT_DISCOUNT_PCT = 25;
  const getDiscountedCents = (cents) => Math.round((Number(cents || 0) * (100 - FLAT_DISCOUNT_PCT)) / 100);

  const createMoneyEl = (cents, tag = 'span', className = '') => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    const moneySpan = document.createElement('span');
    moneySpan.className = 'money';
    moneySpan.textContent = formatMoney(cents);
    el.append(moneySpan);
    return el;
  };

  let reconvertTimer;
  const reconvertMoney = () => {
    try {
      if (window.bucksCC && typeof window.bucksCC.reConvert === 'function') {
        window.bucksCC.reConvert();
        return;
      }
      window.clearTimeout(reconvertTimer);
      reconvertTimer = window.setTimeout(() => {
        if (window.bucksCC && typeof window.bucksCC.reConvert === 'function') {
          window.bucksCC.reConvert();
        }
      }, 450);
    } catch {}
  };
  window.addEventListener('load', reconvertMoney);

  const openDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  };

  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  };

  const createEl = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const setCartStatus = (message) => {
    document.querySelectorAll('[data-cart-status], [data-cart-page-status]').forEach((node) => {
      node.textContent = message || '';
    });
  };

  const updateCartCount = (count) => {
    document.querySelectorAll('[data-cart-count]').forEach((node) => {
      const hasParens = node.textContent.trim().startsWith('(');
      node.textContent = hasParens ? `(${count})` : String(count);
    });
  };

  const updateShippingBars = (totalPriceCents) => {
    const threshold = Number(config.freeShippingThresholdCents || 0);
    if (!config.freeShippingEnabled || threshold <= 0) return;

    const pct = Math.min(100, Math.round((totalPriceCents / threshold) * 100));
    const remaining = Math.max(0, threshold - totalPriceCents);

    document.querySelectorAll('[data-shipping-bar]').forEach((bar) => {
      const textEl = bar.querySelector('[data-shipping-bar-text]');
      const fillEl = bar.querySelector('[data-shipping-bar-fill]');
      const trackEl = bar.querySelector('[role="progressbar"]');
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (trackEl) trackEl.setAttribute('aria-valuenow', String(pct));
      if (textEl) {
        if (remaining === 0) {
          textEl.textContent = strings.freeShippingUnlocked || 'You have unlocked complimentary insured shipping';
        } else {
          const tpl = strings.freeShippingRemaining || 'Add {{amount}} more for complimentary insured shipping';
          const parts = tpl.split(/\{\{\s*amount\s*\}\}/);
          textEl.replaceChildren();
          parts.forEach((part, idx) => {
            if (part) textEl.append(document.createTextNode(part));
            if (idx < parts.length - 1) textEl.append(createMoneyEl(remaining));
          });
        }
      }
    });
  };

  const DEFAULT_JEWELLERY_MAX_QTY = 10;
  const variantMaxMap = new Map();
  let cartQtyByVariant = new Map();

  const isTrackedDeny = (v) => v && v.inventory_management === 'shopify' && v.inventory_policy === 'deny';

  const getVariantStockLimit = (v) => {
    if (!v) return 0;
    if (isTrackedDeny(v)) return Math.max(0, Number(v.inventory_quantity || 0));
    const cached = variantMaxMap.get(Number(v.id));
    if (typeof cached === 'number') return cached;
    return v.available ? DEFAULT_JEWELLERY_MAX_QTY : 0;
  };

  const syncDomMaxCache = () => {
    document.querySelectorAll('[data-variant-id][data-max-qty]').forEach((el) => {
      const id = Number(el.dataset.variantId);
      const maxVal = Number(el.dataset.maxQty);
      if (id > 0 && Number.isFinite(maxVal) && maxVal > 0) variantMaxMap.set(id, maxVal);
    });
  };

  const buildQuantityStepper = (qty, lineKey, inputId, maxQty = DEFAULT_JEWELLERY_MAX_QTY) => {
    const safeMax = Math.max(qty, Number(maxQty) || DEFAULT_JEWELLERY_MAX_QTY);
    const wrap = createEl('div', 'quantity-stepper');
    const dec = createEl('button', 'quantity-stepper__btn');
    dec.type = 'button';
    dec.dataset.cartQtyStep = '-1';
    dec.dataset.lineKey = lineKey;
    dec.dataset.currentQty = String(qty);
    dec.disabled = qty <= 0;
    dec.setAttribute('aria-label', strings.decreaseQuantity || 'Decrease quantity');
    dec.textContent = '−';

    const input = createEl('input');
    input.id = inputId;
    input.type = 'number';
    input.value = String(qty);
    input.min = '0';
    input.max = String(safeMax);
    input.inputMode = 'numeric';
    input.dataset.cartQtyInput = '';
    input.dataset.lineKey = lineKey;
    input.dataset.maxQty = String(safeMax);
    input.setAttribute('aria-label', strings.quantity || 'Quantity');

    const inc = createEl('button', 'quantity-stepper__btn');
    inc.type = 'button';
    inc.dataset.cartQtyStep = '1';
    inc.dataset.lineKey = lineKey;
    inc.dataset.currentQty = String(qty);
    inc.dataset.maxQty = String(safeMax);
    inc.disabled = qty >= safeMax;
    inc.setAttribute('aria-label', strings.increaseQuantity || 'Increase quantity');
    inc.textContent = '+';

    wrap.append(dec, input, inc);
    return wrap;
  };

  const renderCartDrawer = (cart) => {
    syncDomMaxCache();
    cartQtyByVariant = new Map();
    (cart.items || []).forEach((it) => {
      const vid = Number(it.variant_id);
      if (vid > 0) cartQtyByVariant.set(vid, Number(it.quantity || 0));
    });
    updateCartCount(cart.item_count);
    updateShippingBars(cart.total_price);

    document.querySelectorAll('[data-cart-subtotal]').forEach((node) => {
      node.replaceChildren(createMoneyEl(cart.total_price));
    });

    const footer = document.querySelector('[data-cart-footer]');
    if (footer) footer.hidden = cart.items.length === 0;

    const noteEl = document.querySelector('[data-cart-note]');
    if (noteEl && typeof cart.note === 'string' && document.activeElement !== noteEl) {
      noteEl.value = cart.note;
    }

    const cartContent = document.querySelector('[data-cart-content]');
    if (cartContent) {
      cartContent.replaceChildren();

      if (cart.items.length === 0) {
        const emptyWrap = createEl('div', 'cart-drawer__empty');
        emptyWrap.append(createEl('p', '', strings.emptyCart || 'Your bag is currently empty.'));
        const explore = createEl('a', 'button button--outline', 'Explore the collection');
        explore.href = '/collections/all';
        emptyWrap.append(explore);
        cartContent.append(emptyWrap);
      } else {
        const list = createEl('ul', 'cart-lines');
        cart.items.forEach((item, index) => {
          const vid = Number(item.variant_id);
          const knownMax = variantMaxMap.get(vid) ?? DEFAULT_JEWELLERY_MAX_QTY;
          const line = createEl('li', 'cart-line');
          line.dataset.lineKey = item.key;
          line.dataset.variantId = String(vid);
          line.dataset.maxQty = String(Math.max(item.quantity, knownMax));

          const imageLink = createEl('a', 'cart-line__image');
          imageLink.href = item.url;
          if (item.image) {
            const img = createEl('img');
            img.src = item.image;
            img.alt = item.product_title;
            img.loading = 'lazy';
            imageLink.append(img);
          }

          const details = createEl('div', 'cart-line__details');
          const top = createEl('div', 'cart-line__top');
          const titleLink = createEl('a', 'cart-line__title', item.product_title);
          titleLink.href = item.url;
          const removeBtn = createEl('button', 'icon-button cart-line__remove', '×');
          removeBtn.type = 'button';
          removeBtn.dataset.cartRemoveKey = item.key;
          removeBtn.setAttribute('aria-label', `${strings.remove || 'Remove'} ${item.product_title}`);
          top.append(titleLink, removeBtn);
          details.append(top);

          if (item.variant_title && item.variant_title !== 'Default Title') {
            details.append(createEl('small', '', item.variant_title));
          }
          details.append(createMoneyEl(item.final_line_price, 'span', 'cart-line__price'));
          details.append(buildQuantityStepper(item.quantity, item.key, `DrawerQuantity-${index}`, knownMax));

          line.append(imageLink, details);
          list.append(line);
        });

        cartContent.append(list);
      }
    }

    document.dispatchEvent(new CustomEvent('radhya:cart-updated'));
    reconvertMoney();
  };

  const syncCartPageIfPresent = async () => {
    const cartPage = document.querySelector('[data-cart-page]');
    if (!cartPage) return;
    try {
      const response = await fetch(window.location.href);
      if (!response.ok) return;
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextCartPage = doc.querySelector('[data-cart-page]');
      if (nextCartPage) {
        cartPage.replaceWith(nextCartPage);
        reconvertMoney();
      }
    } catch (e) {
      console.error('Cart page sync failed', e);
    }
  };

  const getCart = async () => {
    const response = await fetch(`${config.cartUrl || '/cart'}.js`, {
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('Unable to load the bag.');
    return response.json();
  };

  const changeCartLine = async (key, quantity, maxAllowed = null) => {
    const lineEl = document.querySelector(`.cart-line[data-line-key="${CSS.escape(key)}"]`);
    const lineMax = maxAllowed || Number(lineEl?.dataset.maxQty || 0) || DEFAULT_JEWELLERY_MAX_QTY;
    const vid = Number(lineEl?.dataset.variantId || 0);
    const parsed = Math.max(0, Math.round(Number(quantity) || 0));
    const capped = parsed > lineMax ? lineMax : parsed;
    const wasClamped = parsed > lineMax;

    const response = await fetch(`${config.cartChangeUrl || '/cart/change'}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: key, quantity: capped })
    });
    const result = await response.json();
    if (!response.ok) {
      const prevQty = Number(lineEl?.querySelector('[data-cart-qty-input]')?.value || cartQtyByVariant.get(vid) || 0);
      if (response.status === 422 && vid > 0 && prevQty > 0) variantMaxMap.set(vid, prevQty);
      const latestCart = await getCart().catch(() => null);
      if (latestCart) renderCartDrawer(latestCart);
      await syncCartPageIfPresent();
      throw new Error(result.description || result.message || 'Unable to update bag.');
    }
    renderCartDrawer(result);
    await syncCartPageIfPresent();
    if (wasClamped) setCartStatus(`Maximum available stock (${lineMax}) reached.`);
    else setCartStatus('');
    return result;
  };

  const addToCartForm = async (form) => {
    const fd = new FormData(form);
    const vid = Number(fd.get('id') || 0);
    const response = await fetch(`${config.cartAddUrl || '/cart/add'}.js`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: fd
    });
    const result = await response.json();
    if (!response.ok) {
      if (response.status === 422 && vid > 0) {
        const cartNow = await getCart().catch(() => null);
        if (cartNow) {
          renderCartDrawer(cartNow);
          const inBag = cartQtyByVariant.get(vid) || 0;
          if (inBag > 0) variantMaxMap.set(vid, inBag);
          document.dispatchEvent(new CustomEvent('radhya:cart-updated'));
        }
      }
      throw new Error(result.description || result.message || 'Could not add item to bag.');
    }
    const cart = await getCart();
    renderCartDrawer(cart);
    await syncCartPageIfPresent();
    return cart;
  };

  // Predictive Search
  let searchTimer;
  const searchInput = document.querySelector('[data-predictive-search-input]');
  const searchResults = document.querySelector('[data-predictive-search-results]');
  const searchQuickLinks = document.querySelector('[data-search-quick-links]');

  const runPredictiveSearch = async (query) => {
    if (!searchResults || !config.predictiveSearchEnabled) return;
    const trimmed = query.trim();
    if (!trimmed) {
      searchResults.hidden = true;
      searchResults.replaceChildren();
      if (searchQuickLinks) searchQuickLinks.hidden = false;
      return;
    }

    try {
      const url = `${config.predictiveSearchUrl || '/search/suggest'}.json?q=${encodeURIComponent(trimmed)}&resources[type]=product,collection&resources[limit]=8`;
      const response = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!response.ok) return;
      const data = await response.json();
      const products = data?.resources?.results?.products || [];
      const collections = data?.resources?.results?.collections || [];

      searchResults.replaceChildren();
      if (searchQuickLinks) searchQuickLinks.hidden = true;

      if (collections.length > 0) {
        const chipsWrap = createEl('div', 'search-drawer__chips');
        chipsWrap.style.marginBottom = '1rem';
        collections.forEach((col) => {
          const a = createEl('a', 'search-chip', col.title);
          a.href = col.url;
          chipsWrap.append(a);
        });
        searchResults.append(chipsWrap);
      }

      if (products.length > 0) {
        const grid = createEl('div', 'search-results__grid');
        products.forEach((p) => {
          const card = createEl('a', 'search-result-card');
          card.href = p.url;
          const imgWrap = createEl('div', 'search-result-card__img');
          if (p.image) {
            const img = createEl('img');
            img.src = p.image;
            img.alt = p.title;
            img.loading = 'lazy';
            imgWrap.append(img);
          }
          card.append(imgWrap, createEl('span', 'search-result-card__title', p.title));
          if (p.price) {
            card.append(createMoneyEl(Number(p.price) * 100, 'span', 'search-result-card__price'));
          }
          grid.append(card);
        });
        searchResults.append(grid);
        reconvertMoney();
      } else if (collections.length === 0) {
        searchResults.append(createEl('p', '', strings.noResults || 'No matching pieces found.'));
      }

      const viewAll = createEl('a', 'text-button', (strings.searchViewAll || 'View all results for “{{terms}}”').replace(/\{\{\s*terms\s*\}\}/g, trimmed));
      viewAll.href = `${config.searchUrl || '/search'}?q=${encodeURIComponent(trimmed)}&options[prefix]=last`;
      searchResults.append(viewAll);
      searchResults.hidden = false;
    } catch (err) {
      console.error('Predictive search error', err);
    }
  };

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => runPredictiveSearch(searchInput.value), 220);
    });
  }

  // Product Root Initialization (Main Product & Quick View)
  const initProductRoot = (root) => {
    const variantData = root.querySelector('[data-product-variants]');
    const productForm = root.querySelector('.product-cart-form');
    const variantInput = root.querySelector('[data-variant-id]');
    const selects = [...root.querySelectorAll('[data-product-option]')];
    const pills = [...root.querySelectorAll('[data-option-pill]')];

    // Gallery Thumbnails
    const thumbs = [...root.querySelectorAll('[data-media-thumb]')];
    const slides = [...root.querySelectorAll('[data-media-slide]')];
    const activateMedia = (mediaId) => {
      if (!mediaId || !slides.length) return;
      const targetSlide = slides.find((s) => s.dataset.mediaId === String(mediaId));
      if (!targetSlide) return;
      slides.forEach((s) => {
        const active = s === targetSlide;
        s.classList.toggle('is-active', active);
        s.hidden = !active;
      });
      thumbs.forEach((t) => {
        const active = t.dataset.mediaThumb === String(mediaId);
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    };

    thumbs.forEach((thumb) => {
      thumb.addEventListener('click', () => activateMedia(thumb.dataset.mediaThumb));
    });

    if (!variantData || !productForm || !variantInput) return;

    let variants = [];
    try {
      variants = JSON.parse(variantData.textContent);
    } catch (e) {
      return;
    }

    variants.forEach((v) => {
      if (isTrackedDeny(v)) variantMaxMap.set(Number(v.id), Math.max(0, Number(v.inventory_quantity || 0)));
    });

    let activeVariant = null;

    const syncStockControls = () => {
      const qtyStepper = root.querySelector('[data-product-qty-stepper]');
      const qtyInput = qtyStepper?.querySelector('input[type="number"]');
      const decBtn = qtyStepper?.querySelector('[data-qty-step="-1"]');
      const incBtn = qtyStepper?.querySelector('[data-qty-step="1"]');
      const addButton = root.querySelector('[data-add-button]');
      const stickyButton = root.querySelector('[data-sticky-add]');
      const availEl = root.querySelector('[data-product-availability]');
      if (!activeVariant) return;

      const stockLimit = getVariantStockLimit(activeVariant);
      const inBag = cartQtyByVariant.get(Number(activeVariant.id)) || 0;
      const remaining = isTrackedDeny(activeVariant)
        ? Math.max(0, stockLimit - inBag)
        : Math.max(0, stockLimit - inBag);
      const canAdd = Boolean(activeVariant.available && remaining > 0);
      const isLow = Boolean(activeVariant.available && isTrackedDeny(activeVariant) && stockLimit > 0 && stockLimit <= 5);

      if (qtyInput) {
        const cap = Math.max(1, remaining);
        qtyInput.max = String(cap);
        const cur = Math.max(1, Math.min(cap, Math.round(Number(qtyInput.value) || 1)));
        qtyInput.value = String(cur);
        if (decBtn) decBtn.disabled = !canAdd || cur <= 1;
        if (incBtn) incBtn.disabled = !canAdd || cur >= cap;
      }

      if (availEl) {
        availEl.classList.remove('is-out', 'is-low');
        if (!activeVariant.available) {
          availEl.textContent = strings.outOfStock || 'Currently out of stock';
          availEl.classList.add('is-out');
        } else if (remaining <= 0) {
          availEl.textContent = `All available pieces (${inBag}) are already in your bag`;
          availEl.classList.add('is-low');
        } else if (isLow && inBag > 0) {
          availEl.textContent = `Only ${stockLimit} left in stock (${inBag} in bag · ${remaining} more available)`;
          availEl.classList.add('is-low');
        } else if (isLow) {
          availEl.textContent = `Only ${stockLimit} left in stock — ready to dispatch`;
          availEl.classList.add('is-low');
        } else {
          availEl.textContent = strings.inStock || 'In stock — ready to dispatch';
        }
      }

      [addButton, stickyButton].filter(Boolean).forEach((btn) => {
        btn.disabled = !canAdd;
        if (!activeVariant.available) btn.textContent = strings.soldOut || 'Sold out';
        else if (remaining <= 0) btn.textContent = 'Max in bag';
        else btn.textContent = strings.addToCart || 'Add to bag';
      });
    };

    const formatOptionLabel = (select, value) => {
      const optLabel = (select.getAttribute('aria-label') || select.name || '').toLowerCase();
      if (/color|colour|finish|tone/.test(optLabel) && !/metal/.test(optLabel)) {
        const low = String(value || '').trim().toLowerCase();
        if (low === 'gold') return 'Yellow Gold';
        if (low === 'silver') return 'White Gold';
      }
      return value;
    };

    const syncOptionUI = () => {
      const selectedOptions = selects.map((s) => s.value);
      selects.forEach((select, optIdx) => {
        const group = select.closest('.product-option-group') || select.closest('fieldset');
        if (!group) return;
        const label = group.querySelector('[data-option-selected-label]');
        if (label) label.textContent = formatOptionLabel(select, select.value);
        group.querySelectorAll('[data-option-pill]').forEach((p) => {
          const val = p.dataset.optionValue;
          const selected = val === select.value;
          p.classList.toggle('is-selected', selected);
          p.setAttribute('aria-pressed', String(selected));
          const candidateOptions = [...selectedOptions];
          candidateOptions[optIdx] = val;
          const candidate = variants.find((v) => v.options.every((o, i) => o === candidateOptions[i]));
          const existsAnywhere = variants.some((v) => v.options[optIdx] === val && v.available);
          p.classList.toggle('is-unavailable', !existsAnywhere);
          p.classList.toggle('is-combo-unavailable', Boolean(existsAnywhere && (!candidate || !candidate.available)));
        });
      });
    };

    const updateVariant = (changedOptionIndex = null) => {
      let selectedOptions = selects.map((s) => s.value);
      let variant = variants.find((v) =>
        v.options.every((val, idx) => val === selectedOptions[idx])
      );

      // If exact combo doesn't exist when switching color/metal/size, snap to first matching available variant for that option
      if (!variant && changedOptionIndex !== null) {
        const targetVal = selectedOptions[changedOptionIndex];
        variant = variants.find((v) => v.options[changedOptionIndex] === targetVal && v.available)
          || variants.find((v) => v.options[changedOptionIndex] === targetVal);
        if (variant) {
          variant.options.forEach((val, idx) => {
            if (selects[idx]) selects[idx].value = val;
          });
          selectedOptions = [...variant.options];
        }
      }

      syncOptionUI();

      const addButton = root.querySelector('[data-add-button]');
      const stickyButton = root.querySelector('[data-sticky-add]');
      const availEl = root.querySelector('[data-product-availability]');
      const skuEl = root.querySelector('[data-product-sku]');
      const priceEl = root.querySelector('[data-product-price]');
      const stickyPrice = root.querySelector('[data-sticky-price]');
      const stickyVariant = root.querySelector('[data-sticky-variant]');

      if (!variant) {
        activeVariant = null;
        [addButton, stickyButton].filter(Boolean).forEach((btn) => {
          btn.disabled = true;
          btn.textContent = strings.unavailable || 'Unavailable';
        });
        if (availEl) {
          availEl.textContent = strings.unavailable || 'Unavailable';
          availEl.classList.add('is-out');
        }
        return;
      }

      variantInput.value = String(variant.id);

      if (!root.closest('.quick-view-modal') && window.history?.replaceState) {
        const url = new URL(window.location.href);
        url.searchParams.set('variant', String(variant.id));
        window.history.replaceState({}, '', url.toString());
      }

      if (priceEl) {
        priceEl.replaceChildren();
        if (variant.price > 0) {
          priceEl.append(createMoneyEl(getDiscountedCents(variant.price)));
          priceEl.append(createMoneyEl(variant.price, 's'));
          priceEl.append(createEl('span', 'product-discount-badge', `Save ${FLAT_DISCOUNT_PCT}%`));
        } else {
          priceEl.append(createMoneyEl(variant.price));
        }
        reconvertMoney();
      }

      if (stickyPrice) stickyPrice.replaceChildren(createMoneyEl(variant.price > 0 ? getDiscountedCents(variant.price) : variant.price));
      if (stickyVariant) {
        stickyVariant.textContent = variant.title && variant.title !== 'Default Title' ? variant.title : '';
      }

      if (skuEl) {
        if (variant.sku) {
          skuEl.hidden = false;
          const span = skuEl.querySelector('span');
          if (span) span.textContent = variant.sku;
        } else {
          skuEl.hidden = true;
        }
      }

      activeVariant = variant;

      if (availEl) {
        availEl.textContent = variant.available ? (strings.inStock || 'In stock — ready to dispatch') : (strings.outOfStock || 'Currently out of stock');
        availEl.classList.toggle('is-out', !variant.available);
      }

      [addButton, stickyButton].filter(Boolean).forEach((btn) => {
        btn.disabled = !variant.available;
        btn.textContent = variant.available ? (strings.addToCart || 'Add to bag') : (strings.soldOut || 'Sold out');
      });

      syncStockControls();

      const tryOnBtn = root.querySelector('[data-open-tryon]');
      const qvImg = root.querySelector('[data-qv-image]');
      if (qvImg && variant.featured_image) qvImg.src = variant.featured_image;
      if (variant.featured_media_id) {
        activateMedia(variant.featured_media_id);
        if (tryOnBtn && variant.featured_image) tryOnBtn.dataset.tryonImage = variant.featured_image;
      } else if (variant.featured_image && slides.length) {
        const matchSlide = slides.find((s) => s.querySelector('img')?.src?.includes(variant.featured_image.split('?')[0].split('/').pop()));
        if (matchSlide?.dataset.mediaId) activateMedia(matchSlide.dataset.mediaId);
        if (tryOnBtn) tryOnBtn.dataset.tryonImage = variant.featured_image;
      } else if (slides.length && selectedOptions.length) {
        const lowerOpts = selectedOptions.map((o) => o.toLowerCase());
        const altSlide = slides.find((s) => {
          const alt = (s.querySelector('img')?.alt || '').toLowerCase();
          return alt && lowerOpts.some((optVal) => optVal.length > 2 && alt.includes(optVal));
        });
        if (altSlide?.dataset.mediaId) activateMedia(altSlide.dataset.mediaId);
      }
    };

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const idx = Number(pill.dataset.optionIndex);
        const val = pill.dataset.optionValue;
        const select = selects.find((s) => Number(s.dataset.optionIndex) === idx);
        if (select) {
          select.value = val;
          updateVariant(idx);
        }
      });
    });

    selects.forEach((select) => select.addEventListener('change', () => updateVariant(Number(select.dataset.optionIndex))));

    // Line-item Color swatch picker (does not alter price or variant)
    root.querySelectorAll('[data-color-property-group]').forEach((colorGroup) => {
      const colorBtns = [...colorGroup.querySelectorAll('[data-color-property-btn]')];
      const colorLabel = colorGroup.querySelector('[data-color-property-label]');
      const colorInput = colorGroup.querySelector('[data-color-property-input]');
      colorBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.dataset.colorValue || '';
          colorBtns.forEach((b) => {
            const isSel = b === btn;
            b.classList.toggle('is-selected', isSel);
            b.setAttribute('aria-pressed', String(isSel));
          });
          if (colorLabel) colorLabel.textContent = val;
          if (colorInput) colorInput.value = val;
        });
      });
    });

    const qtyInputEl = root.querySelector('[data-product-qty-stepper] input[type="number"]');
    qtyInputEl?.addEventListener('change', syncStockControls);
    qtyInputEl?.addEventListener('input', () => {
      const cap = Math.max(1, Number(qtyInputEl.max) || DEFAULT_JEWELLERY_MAX_QTY);
      const val = Math.round(Number(qtyInputEl.value) || 1);
      if (val > cap) qtyInputEl.value = String(cap);
      else if (val < 1) qtyInputEl.value = '1';
      syncStockControls();
    });
    document.addEventListener('radhya:cart-updated', syncStockControls);
    updateVariant();
  };

  document.querySelectorAll('[data-product-root]').forEach(initProductRoot);

  // Quick View Loader
  const openQuickView = async (handle, productUrl) => {
    if (!quickViewDialog) {
      window.location.href = productUrl || `/products/${handle}`;
      return;
    }
    const body = quickViewDialog.querySelector('[data-quick-view-body]');
    if (!body) return;
    body.replaceChildren(createEl('p', 'quick-view-modal__loading', 'Loading piece details...'));
    openDialog(quickViewDialog);

    try {
      const response = await fetch(`/products/${encodeURIComponent(handle)}.js`, {
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) throw new Error('Product could not be loaded.');
      const product = await response.json();
      const firstVariant = product.variants.find((v) => v.available) || product.variants[0];

      const root = createEl('div', 'quick-view__grid');
      root.dataset.productRoot = '';

  const getOptionSwatchGrad = (optName, val) => {
    if (/karat|purity|carat|caret|weight|size|length|ring|diamond|stone|gem|\bct\b|metal/i.test(optName || '')) return '';
    if (!/color|colour|finish|tone/i.test(optName || '')) return '';
    const low = String(val || '').toLowerCase();
    if (low.includes('rose') || low.includes('pink')) return 'linear-gradient(135deg, #f2c8b8 0%, #c78b76 50%, #f6d8cc 52%, #b4735e 100%)';
    if (low.includes('white') || low.includes('silver') || low.includes('platinum') || low.includes('rhodium')) return 'linear-gradient(135deg, #f4f6f7 0%, #c2c7cd 50%, #ffffff 52%, #adb3ba 100%)';
    if (low.includes('pearl') || low.includes('ivory')) return 'linear-gradient(135deg, #faf6ee 0%, #dfd6c5 55%, #ffffff 100%)';
    if (low.includes('emerald') || low.includes('green')) return 'linear-gradient(135deg, #5da07f 0%, #245c43 52%, #76b697 54%, #1a4733 100%)';
    if (low.includes('sapphire') || low.includes('blue')) return 'linear-gradient(135deg, #5d82b8 0%, #244577 52%, #7699cb 54%, #1a355e 100%)';
    if (low.includes('ruby') || low.includes('red') || low.includes('maroon')) return 'linear-gradient(135deg, #c65162 0%, #832231 52%, #d96b7b 54%, #671724 100%)';
    if (low.includes('black') || low.includes('onyx') || low.includes('oxid')) return 'linear-gradient(135deg, #635e5a 0%, #252220 52%, #78736e 54%, #151312 100%)';
    if (low.includes('copper') || low.includes('bronze') || low.includes('champagne')) return 'linear-gradient(135deg, #e5c39f 0%, #a97748 52%, #efd3b4 54%, #8d5f35 100%)';
    return 'linear-gradient(135deg, #f3df8a 0%, #c89b3c 50%, #f6e7a4 52%, #b0822a 100%)';
  };

      const media = createEl('div', 'quick-view__media');
      if (product.featured_image) {
        const img = createEl('img');
        img.src = (firstVariant.featured_image?.src || firstVariant.featured_image) || product.featured_image;
        img.alt = product.title;
        img.dataset.qvImage = '';
        media.append(img);
      }

      const info = createEl('div', 'quick-view__info');
      if (product.type) info.append(createEl('p', 'eyebrow', product.type));
      const title = createEl('h2', '', product.title);
      title.id = 'QuickViewTitle';
      info.append(title);

      const priceEl = createEl('div', 'product-info__price');
      priceEl.dataset.productPrice = '';
      if (firstVariant.price > 0) {
        priceEl.append(createMoneyEl(getDiscountedCents(firstVariant.price)));
        priceEl.append(createMoneyEl(firstVariant.price, 's'));
        priceEl.append(createEl('span', 'product-discount-badge', `Save ${FLAT_DISCOUNT_PCT}%`));
      } else {
        priceEl.append(createMoneyEl(firstVariant.price));
      }
      info.append(priceEl);

      const availEl = createEl('p', `product-availability${firstVariant.available ? '' : ' is-out'}`);
      availEl.dataset.productAvailability = '';
      availEl.textContent = firstVariant.available ? (strings.inStock || 'In stock') : (strings.outOfStock || 'Currently out of stock');
      info.append(availEl);

      const form = createEl('form', 'product-form product-cart-form');
      form.action = config.cartAddUrl || '/cart/add';
      form.method = 'post';

      const isRingProduct = /ring/i.test(product.type || '') || /ring/i.test(product.title || '') || (Array.isArray(product.tags) && product.tags.some((t) => /ring/i.test(t)));
      let renderedQvSize = false;
      let renderedQvColor = false;
      const optionsWrap = createEl('div', 'product-options');
      if (product.options && !(product.variants.length === 1 && product.variants[0].title === 'Default Title')) {
        product.options.forEach((opt, optIdx) => {
          const isKaratOrWeight = /karat|purity|carat|caret|weight|diamond|stone|gem|\bct\b/i.test(opt.name || '');
          const isRingOpt = /ring/i.test(opt.name || '');
          const isSizeOpt = !isKaratOrWeight && /size|length|ring|wrist/i.test(opt.name || '');
          const isMetalOpt = !isKaratOrWeight && !isSizeOpt && /metal/i.test(opt.name || '');
          const isDropdownOpt = isSizeOpt;
          const hideNonRingSize = isRingOpt && !isRingProduct;
          if (isSizeOpt && !hideNonRingSize) renderedQvSize = true;
          const isColorGroup = !isDropdownOpt && !isMetalOpt && opt.values.some((val) => Boolean(getOptionSwatchGrad(opt.name, val)));
          if (isColorGroup) renderedQvColor = true;
          const group = createEl('fieldset', `product-option-group${(isColorGroup || isDropdownOpt || isMetalOpt) ? ' product-option-group--divided' : ''}${hideNonRingSize ? ' visually-hidden' : ''}`);
          group.dataset.optionIndex = String(optIdx);
          const header = createEl('div', 'product-option-group__header');
          const legend = createEl('legend', '', isSizeOpt ? `${opt.name}` : `${opt.name}: `);
          if (!isSizeOpt) {
            const selLabel = createEl('strong', '', firstVariant.options[optIdx] || opt.values[0]);
            selLabel.dataset.optionSelectedLabel = '';
            legend.append(selLabel);
          }
          header.append(legend);
          group.append(header);

          const pillsWrap = createEl('div', isColorGroup ? 'product-option-swatches' : 'product-option-pills');
          const selectClass = isSizeOpt
            ? 'product-option-select product-option-select--compact'
            : 'product-option-select visually-hidden';
          const select = createEl('select', selectClass);
          select.dataset.productOption = '';
          select.dataset.optionIndex = String(optIdx);
          select.setAttribute('aria-label', opt.name);

          opt.values.forEach((val) => {
            const isSel = (firstVariant.options[optIdx] || opt.values[0]) === val;
            if (!isDropdownOpt) {
              const swatchGrad = getOptionSwatchGrad(opt.name, val);
              if (swatchGrad) {
                const tile = createEl('button', `swatch-tile${isSel ? ' is-selected' : ''}`);
                tile.type = 'button';
                tile.dataset.optionPill = '';
                tile.dataset.optionIndex = String(optIdx);
                tile.dataset.optionValue = val;
                tile.title = val;
                tile.setAttribute('aria-label', `${opt.name}: ${val}`);
                tile.setAttribute('aria-pressed', String(isSel));
                tile.style.setProperty('--swatch-bg', swatchGrad);
                pillsWrap.append(tile);
              } else {
                const pill = createEl('button', `option-pill${isMetalOpt ? ' option-pill--metal' : ''}${isSel ? ' is-selected' : ''}`, val);
                pill.type = 'button';
                pill.dataset.optionPill = '';
                pill.dataset.optionIndex = String(optIdx);
                pill.dataset.optionValue = val;
                pill.setAttribute('aria-pressed', String(isSel));
                pillsWrap.append(pill);
              }
            }

            const optionEl = createEl('option', '', val);
            optionEl.value = val;
            optionEl.selected = isSel;
            select.append(optionEl);
          });

          if (!isDropdownOpt) group.append(pillsWrap);
          group.append(select);
          if (isSizeOpt && !hideNonRingSize) {
            const sgBtn = createEl('button', 'text-button product-size-help-link', 'Need help finding your size? →');
            sgBtn.type = 'button';
            sgBtn.dataset.openSizeGuide = '';
            group.append(sgBtn);
          }
          optionsWrap.append(group);
        });
      }
      if (!renderedQvColor) {
        const colorGroup = createEl('fieldset', 'product-option-group product-option-group--divided');
        colorGroup.dataset.colorPropertyGroup = '';
        const colorHead = createEl('div', 'product-option-group__header');
        const colorLegend = createEl('legend', '', 'Color: ');
        const colorLabel = createEl('strong', '', 'Rose Gold');
        colorLabel.dataset.colorPropertyLabel = '';
        colorLegend.append(colorLabel);
        colorHead.append(colorLegend);
        colorGroup.append(colorHead);

        const swatchesWrap = createEl('div', 'product-option-swatches');
        const colorChoices = [
          { label: 'Rose Gold', grad: 'linear-gradient(135deg, #f2c8b8 0%, #c78b76 50%, #f6d8cc 52%, #b4735e 100%)' },
          { label: 'Yellow Gold', grad: 'linear-gradient(135deg, #f3df8a 0%, #c89b3c 50%, #f6e7a4 52%, #b0822a 100%)' },
          { label: 'White Gold', grad: 'linear-gradient(135deg, #f4f6f7 0%, #c2c7cd 50%, #ffffff 52%, #adb3ba 100%)' }
        ];
        colorChoices.forEach((choice, idx) => {
          const tile = createEl('button', `swatch-tile${idx === 0 ? ' is-selected' : ''}`);
          tile.type = 'button';
          tile.dataset.colorPropertyBtn = '';
          tile.dataset.colorValue = choice.label;
          tile.title = choice.label;
          tile.setAttribute('aria-label', `Color: ${choice.label}`);
          tile.setAttribute('aria-pressed', String(idx === 0));
          tile.style.setProperty('--swatch-bg', choice.grad);
          swatchesWrap.append(tile);
        });
        const colorInput = createEl('input');
        colorInput.type = 'hidden';
        colorInput.name = 'properties[Color]';
        colorInput.value = 'Rose Gold';
        colorInput.dataset.colorPropertyInput = '';
        colorGroup.append(swatchesWrap, colorInput);
        optionsWrap.append(colorGroup);
      }
      if (isRingProduct && !renderedQvSize) {
        const ringGroup = createEl('fieldset', 'product-option-group product-option-group--divided');
        const ringHead = createEl('div', 'product-option-group__header');
        ringHead.append(createEl('legend', '', 'Ring Size'));
        ringGroup.append(ringHead);
        const ringSel = createEl('select', 'product-option-select product-option-select--compact');
        ringSel.name = 'properties[Ring Size]';
        ringSel.setAttribute('aria-label', 'Ring Size');
        ['4', '4.25', '4.5', '4.75', '5', '5.25', '5.5', '5.75', '6', '6.25', '6.5', '6.75', '7', '7.25', '7.5', '7.75', '8', '8.25', '8.5', '8.75', '9', '9.5', '10', '10.5', '11'].forEach((sz) => {
          const optEl = createEl('option', '', sz);
          optEl.value = sz;
          if (sz === '6.25') optEl.selected = true;
          ringSel.append(optEl);
        });
        const sgBtn = createEl('button', 'text-button product-size-help-link', 'Need help finding your size? →');
        sgBtn.type = 'button';
        sgBtn.dataset.openSizeGuide = '';
        ringGroup.append(ringSel, sgBtn);
        optionsWrap.append(ringGroup);
      }
      if (optionsWrap.children.length) form.append(optionsWrap);

      const varInput = createEl('input');
      varInput.type = 'hidden';
      varInput.name = 'id';
      varInput.value = String(firstVariant.id);
      varInput.dataset.variantId = '';

      const qtyInput = createEl('input');
      qtyInput.type = 'hidden';
      qtyInput.name = 'quantity';
      qtyInput.value = '1';

      const submitBtn = createEl('button', 'button button--primary button--full', firstVariant.available ? (strings.addToCart || 'Add to bag') : (strings.soldOut || 'Sold out'));
      submitBtn.type = 'submit';
      submitBtn.dataset.addButton = '';
      submitBtn.disabled = !firstVariant.available;

      const statusEl = createEl('p', 'form-status');
      statusEl.dataset.productStatus = '';

      form.append(varInput, qtyInput, submitBtn, statusEl);
      info.append(form);

      const fullLink = createEl('a', 'text-button quick-view__full-link', 'View full piece details');
      fullLink.href = product.url || productUrl || `/products/${handle}`;
      info.append(fullLink);

      const varJson = createEl('script');
      varJson.type = 'application/json';
      varJson.dataset.productVariants = '';
      varJson.textContent = JSON.stringify(product.variants.map((v) => ({
        id: v.id,
        title: v.title,
        options: v.options,
        price: v.price,
        compare_at_price: v.compare_at_price || 0,
        available: v.available,
        sku: v.sku || '',
        featured_image: v.featured_image?.src || v.featured_image || ''
      })));

      root.append(media, info, varJson);
      body.replaceChildren(root);
      initProductRoot(root);
    } catch (error) {
      window.location.href = productUrl || `/products/${handle}`;
    }
  };

  // Collection AJAX Filtering & Sorting
  const loadCollectionUrl = async (url) => {
    const sectionEl = document.querySelector('[data-collection-section]');
    if (!sectionEl) {
      window.location.href = url;
      return;
    }
    try {
      const sectionId = sectionEl.dataset.collectionSection;
      const targetUrl = new URL(url, window.location.origin);
      const fetchUrl = new URL(targetUrl.toString());
      fetchUrl.searchParams.set('section_id', sectionId);
      const response = await fetch(fetchUrl.toString());
      if (!response.ok) throw new Error('Filter request failed');
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const nextSection = doc.querySelector('[data-collection-section]');
      if (nextSection) {
        const filtersWereOpen = !sectionEl.querySelector('[data-collection-filters]')?.hidden;
        sectionEl.replaceWith(nextSection);
        if (filtersWereOpen) {
          const nextFilters = nextSection.querySelector('[data-collection-filters]');
          const nextToggle = nextSection.querySelector('[data-filter-toggle]');
          if (nextFilters) nextFilters.hidden = false;
          if (nextToggle) nextToggle.setAttribute('aria-expanded', 'true');
        }
        window.history.pushState({}, '', targetUrl.toString());
        reconvertMoney();
      } else {
        window.location.href = targetUrl.toString();
      }
    } catch (e) {
      window.location.href = url;
    }
  };

  // Global Click Delegation
  document.addEventListener('click', (event) => {
    // Close open desktop dropdowns when clicking outside
    if (!event.target.closest('[data-nav-dropdown]')) {
      document.querySelectorAll('[data-nav-dropdown][open]').forEach((d) => {
        d.open = false;
      });
    } else {
      const current = event.target.closest('[data-nav-dropdown]');
      document.querySelectorAll('[data-nav-dropdown][open]').forEach((d) => {
        if (d !== current) d.open = false;
      });
    }

    const openCartBtn = event.target.closest('[data-open-cart]');
    if (openCartBtn && cartDialog) {
      event.preventDefault();
      openDialog(cartDialog);
      return;
    }

    if (event.target.closest('[data-close-cart]') || event.target === cartDialog) {
      closeDialog(cartDialog);
      return;
    }

    const openSearchBtn = event.target.closest('[data-open-search]');
    if (openSearchBtn && searchDialog) {
      event.preventDefault();
      openDialog(searchDialog);
      window.setTimeout(() => searchInput?.focus(), 40);
      return;
    }

    if (event.target.closest('[data-close-search]') || event.target === searchDialog) {
      closeDialog(searchDialog);
      return;
    }

    const quickViewBtn = event.target.closest('[data-quick-view]');
    if (quickViewBtn) {
      event.preventDefault();
      openQuickView(quickViewBtn.dataset.quickView, quickViewBtn.dataset.productUrl);
      return;
    }

    if (event.target.closest('[data-close-quick-view]') || event.target === quickViewDialog) {
      closeDialog(quickViewDialog);
      return;
    }

    const openSizeGuideBtn = event.target.closest('[data-open-size-guide]');
    if (openSizeGuideBtn && sizeGuideDialog) {
      event.preventDefault();
      openDialog(sizeGuideDialog);
      return;
    }

    if (event.target.closest('[data-close-size-guide]') || event.target === sizeGuideDialog) {
      closeDialog(sizeGuideDialog);
      return;
    }

    const sizeTab = event.target.closest('[data-size-tab]');
    if (sizeTab && sizeGuideDialog) {
      const targetTab = sizeTab.dataset.sizeTab;
      sizeGuideDialog.querySelectorAll('[data-size-tab]').forEach((tab) => {
        const active = tab === sizeTab;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      sizeGuideDialog.querySelectorAll('[data-size-panel]').forEach((panel) => {
        panel.hidden = panel.dataset.sizePanel !== targetTab;
      });
      return;
    }

    const cutBtn = event.target.closest('[data-cut-chart-btn]');
    if (cutBtn) {
      const group = cutBtn.closest('[data-cut-chart-group]');
      const img = group?.querySelector('[data-cut-chart-img]');
      group?.querySelectorAll('[data-cut-chart-btn]').forEach((b) => {
        const active = b === cutBtn;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (img && cutBtn.dataset.cutSrc) {
        img.src = cutBtn.dataset.cutSrc;
        img.alt = cutBtn.dataset.cutAlt || '';
      }
      return;
    }

    const zoomBtn = event.target.closest('[data-zoom-src]');
    if (zoomBtn && zoomDialog) {
      const container = zoomDialog.querySelector('[data-zoom-container]');
      if (container) {
        const img = createEl('img');
        img.src = zoomBtn.dataset.zoomSrc;
        img.alt = zoomBtn.dataset.zoomAlt || '';
        container.replaceChildren(img);
      }
      openDialog(zoomDialog);
      return;
    }

    if (event.target.closest('[data-close-zoom]') || event.target === zoomDialog) {
      closeDialog(zoomDialog);
      return;
    }

    const closeMenu = event.target.closest('[data-close-menu]');
    if (closeMenu) {
      const menu = closeMenu.closest('details');
      if (menu) menu.open = false;
      return;
    }

    const stickyAdd = event.target.closest('[data-sticky-add]');
    if (stickyAdd) {
      const productForm = stickyAdd.closest('[data-product-root]')?.querySelector('.product-cart-form');
      if (productForm) productForm.requestSubmit();
      return;
    }

    const prodQtyStep = event.target.closest('[data-product-qty-stepper] [data-qty-step]');
    if (prodQtyStep) {
      const input = prodQtyStep.closest('[data-product-qty-stepper]')?.querySelector('input[type="number"]');
      if (input) {
        const maxCap = Math.max(1, Number(input.max) || DEFAULT_JEWELLERY_MAX_QTY);
        const cur = Number(input.value || 1);
        const delta = Number(prodQtyStep.dataset.qtyStep);
        const next = Math.max(1, Math.min(maxCap, cur + delta));
        input.value = String(next);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }

    const cartQtyStep = event.target.closest('[data-cart-qty-step]');
    if (cartQtyStep) {
      const key = cartQtyStep.dataset.lineKey;
      const lineMax = Number(cartQtyStep.dataset.maxQty || 0) || DEFAULT_JEWELLERY_MAX_QTY;
      const next = Math.max(0, Math.min(lineMax, Number(cartQtyStep.dataset.currentQty || 1) + Number(cartQtyStep.dataset.cartQtyStep)));
      changeCartLine(key, next, lineMax).catch((err) => setCartStatus(err.message));
      return;
    }

    const removeKeyBtn = event.target.closest('[data-cart-remove-key]');
    if (removeKeyBtn) {
      event.preventDefault();
      changeCartLine(removeKeyBtn.dataset.cartRemoveKey, 0).catch((err) => setCartStatus(err.message));
      return;
    }

    const filterToggle = event.target.closest('[data-filter-toggle]');
    if (filterToggle) {
      const filters = document.getElementById(filterToggle.getAttribute('aria-controls'));
      if (filters) {
        const expanded = filterToggle.getAttribute('aria-expanded') === 'true';
        filterToggle.setAttribute('aria-expanded', String(!expanded));
        filters.hidden = expanded;
      }
      return;
    }

    const ajaxLink = event.target.closest('[data-collection-ajax-link]');
    if (ajaxLink) {
      event.preventDefault();
      loadCollectionUrl(ajaxLink.href);
    }
  });

  // Escape Key Handling
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      document.querySelectorAll('[data-nav-dropdown][open], [data-mobile-menu][open]').forEach((d) => {
        d.open = false;
      });
    }
  });

  // Form Submissions (Add to Bag, Collection Filters, Cart Page)
  document.addEventListener('submit', async (event) => {
    const addForm = event.target.closest('form.product-cart-form');
    if (addForm) {
      event.preventDefault();
      const status = addForm.querySelector('[data-product-status]');
      if (status) status.textContent = '';
      try {
        await addToCartForm(addForm);
        setCartStatus(strings.addedToCart || 'Added to your bag.');
        if (quickViewDialog?.open) closeDialog(quickViewDialog);
        openDialog(cartDialog);
        if (status) status.textContent = strings.addedToCart || 'Added to your bag.';
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Unable to add item.';
        if (status) status.textContent = msg;
        else setCartStatus(msg);
      }
      return;
    }

    const filterForm = event.target.closest('[data-collection-filters]');
    if (filterForm) {
      event.preventDefault();
      const params = new URLSearchParams(new FormData(filterForm));
      loadCollectionUrl(`${filterForm.action}?${params.toString()}`);
    }
  });

  // Input / Change Delegation (Cart Quantity Input, Cart Note, Collection Sort/Filters)
  let noteTimer;
  document.addEventListener('change', (event) => {
    const qtyInput = event.target.closest('[data-cart-qty-input]');
    if (qtyInput) {
      changeCartLine(qtyInput.dataset.lineKey, qtyInput.value).catch((err) => setCartStatus(err.message));
      return;
    }

    const sortSelect = event.target.closest('[data-collection-sort]');
    const filterCheckbox = event.target.closest('[data-collection-filters] input[type="checkbox"]');
    if (sortSelect || filterCheckbox) {
      const form = document.querySelector('[data-collection-filters]');
      if (form) {
        const params = new URLSearchParams(new FormData(form));
        loadCollectionUrl(`${form.action}?${params.toString()}`);
      }
    }
  });

  document.addEventListener('input', (event) => {
    const noteEl = event.target.closest('[data-cart-note]');
    if (noteEl) {
      window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout(async () => {
        try {
          await fetch(`${config.cartUpdateUrl || '/cart/update'}.js`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ note: noteEl.value })
          });
          setCartStatus(strings.noteSaved || 'Note saved');
        } catch (err) {
          console.error('Unable to save cart note', err);
        }
      }, 450);
    }
  });

  // Sticky Bar Observer on Product Page
  const productRoot = document.querySelector('[data-product-root]');
  if (productRoot && 'IntersectionObserver' in window) {
    const addButton = productRoot.querySelector('[data-add-button]');
    const stickyBar = productRoot.querySelector('[data-product-sticky]');
    if (addButton && stickyBar) {
      const observer = new IntersectionObserver(([entry]) => {
        stickyBar.classList.toggle('is-visible', !entry.isIntersecting);
      });
      observer.observe(addButton);
    }
  }

  // Product Recommendations Loader
  const recSection = document.querySelector('[data-product-recommendations]');
  if (recSection && recSection.dataset.url) {
    fetch(recSection.dataset.url)
      .then((res) => (res.ok ? res.text() : ''))
      .then((html) => {
        if (!html) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const nextRec = doc.querySelector('[data-product-recommendations]');
        if (nextRec && nextRec.children.length > 0) {
          recSection.innerHTML = nextRec.innerHTML;
          reconvertMoney();
        }
      })
      .catch((err) => console.error('Recommendations load failed', err));
  }

  // Initial Cart Hydration
  if (config.cartUrl) {
    getCart().then(renderCartDrawer).catch((err) => {
      console.error(err instanceof Error ? err.message : 'Unable to load cart state.');
    });
  }

  // Wishlist Management (localStorage)
  const WISHLIST_KEY = 'radhya_wishlist_v1';
  const wishlistDialog = document.getElementById('WishlistDrawer');
  const getWishlist = () => {
    try {
      const items = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  };
  const saveWishlist = (items) => localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));

  const renderWishlist = () => {
    const items = getWishlist();
    document.querySelectorAll('[data-wishlist-count]').forEach((node) => {
      const hasParens = node.textContent.trim().startsWith('(');
      node.textContent = hasParens ? `(${items.length})` : String(items.length);
    });
    const handles = new Set(items.map((i) => i.handle));
    document.querySelectorAll('[data-wishlist-toggle]').forEach((btn) => {
      const active = handles.has(btn.dataset.wishlistToggle);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const content = document.querySelector('[data-wishlist-content]');
    const footer = document.querySelector('[data-wishlist-footer]');
    if (footer) footer.hidden = items.length === 0;
    if (!content) return;
    content.replaceChildren();
    if (items.length === 0) {
      const empty = createEl('div', 'cart-drawer__empty');
      empty.append(createEl('p', '', strings.wishlistEmpty || "You haven't saved any jewellery pieces yet."));
      const link = createEl('a', 'button button--outline', 'Explore collections');
      link.href = '/collections/all';
      empty.append(link);
      content.append(empty);
      return;
    }
    const list = createEl('ul', 'cart-lines');
    items.forEach((item) => {
      const li = createEl('li', 'cart-line');
      const imgLink = createEl('a', 'cart-line__image');
      imgLink.href = item.url;
      if (item.image) {
        const img = createEl('img');
        img.src = item.image;
        img.alt = item.title;
        img.loading = 'lazy';
        imgLink.append(img);
      }
      const details = createEl('div', 'cart-line__details');
      const top = createEl('div', 'cart-line__top');
      const titleLink = createEl('a', 'cart-line__title', item.title);
      titleLink.href = item.url;
      const rem = createEl('button', 'icon-button cart-line__remove', '×');
      rem.type = 'button';
      rem.dataset.wishlistRemove = item.handle;
      rem.setAttribute('aria-label', `Remove ${item.title}`);
      top.append(titleLink, rem);
      details.append(top);
      if (item.price) details.append(createMoneyEl(item.price, 'span', 'cart-line__price'));
      const viewBtn = createEl('a', 'text-button', 'Select options');
      viewBtn.href = item.url;
      details.append(viewBtn);
      li.append(imgLink, details);
      list.append(li);
    });
    content.append(list);
    reconvertMoney();
  };

  renderWishlist();

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-open-wishlist]') && wishlistDialog) {
      event.preventDefault();
      renderWishlist();
      openDialog(wishlistDialog);
      return;
    }
    if (event.target.closest('[data-close-wishlist]') || event.target === wishlistDialog) {
      closeDialog(wishlistDialog);
      return;
    }
    const toggleBtn = event.target.closest('[data-wishlist-toggle]');
    if (toggleBtn) {
      event.preventDefault();
      const handle = toggleBtn.dataset.wishlistToggle;
      const items = getWishlist();
      const idx = items.findIndex((i) => i.handle === handle);
      if (idx >= 0) items.splice(idx, 1);
      else {
        items.unshift({
          handle,
          title: toggleBtn.dataset.wishlistTitle || handle,
          price: Number(toggleBtn.dataset.wishlistPrice || 0),
          url: toggleBtn.dataset.wishlistUrl || `/products/${handle}`,
          image: toggleBtn.dataset.wishlistImage || ''
        });
      }
      saveWishlist(items);
      renderWishlist();
      return;
    }
    const remWish = event.target.closest('[data-wishlist-remove]');
    if (remWish) {
      const items = getWishlist().filter((i) => i.handle !== remWish.dataset.wishlistRemove);
      saveWishlist(items);
      renderWishlist();
      return;
    }
    if (event.target.closest('[data-clear-wishlist]')) {
      saveWishlist([]);
      renderWishlist();
      return;
    }
  });

  // Track Order Helper
  document.addEventListener('submit', (event) => {
    const trackForm = event.target.closest('[data-track-order-form]');
    if (!trackForm) return;
    event.preventDefault();
    const status = trackForm.querySelector('[data-track-order-status]');
    const orderNum = trackForm.querySelector('#TrackOrderNum')?.value.trim();
    if (status) {
      status.textContent = `Check your order confirmation email for live courier tracking for ${orderNum || 'your order'}, or sign into your customer account below.`;
    }
  });

  // Localization Currency / Country Selector Auto-Submit
  document.addEventListener('change', (event) => {
    const locSelect = event.target.closest('[data-localization-select]');
    if (locSelect) {
      locSelect.closest('form')?.submit();
    }
  });

  // Recently Viewed Products Recorder & Renderer
  const RECENT_KEY = 'radhya_recent_v1';
  if (productRoot && productRoot.dataset.recentHandle) {
    try {
      const current = {
        handle: productRoot.dataset.recentHandle,
        title: productRoot.dataset.recentTitle,
        price: Number(productRoot.dataset.recentPrice || 0),
        url: productRoot.dataset.recentUrl,
        image: productRoot.dataset.recentImage
      };
      let list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (!Array.isArray(list)) list = [];
      list = [current, ...list.filter((i) => i.handle !== current.handle)].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    } catch {}
  }

  const recentSection = document.querySelector('[data-recently-viewed]');
  const recentGrid = document.querySelector('[data-recently-viewed-grid]');
  if (recentSection && recentGrid) {
    try {
      const currentHandle = productRoot?.dataset.recentHandle || '';
      const stored = (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || [])
        .filter((i) => i.handle && i.handle !== currentHandle)
        .slice(0, 4);
      if (stored.length > 0) {
        recentSection.hidden = false;
        stored.forEach((item) => {
          const card = createEl('article', 'product-card');
          const media = createEl('div', 'product-card__media');
          const link = createEl('a', 'product-card__image-link');
          link.href = item.url;
          if (item.image) {
            const img = createEl('img', 'product-card__image');
            img.src = item.image;
            img.alt = item.title;
            img.loading = 'lazy';
            link.append(img);
          }
          media.append(link);
          const details = createEl('div', 'product-card__details');
          const tLink = createEl('a', 'product-card__title', item.title);
          tLink.href = item.url;
          details.append(tLink, createMoneyEl(item.price, 'div', 'price'));
          card.append(media, details);
          recentGrid.append(card);
        });
        reconvertMoney();
      }
    } catch {}
  }

  // Interactive Realistic Virtual Try-On Studio Modal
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
      img.crossOrigin = 'anonymous';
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

    document.addEventListener('click', async (event) => {
      const openBtn = event.target.closest('[data-open-tryon]');
      if (openBtn) {
        event.preventDefault();
        const type = (openBtn.dataset.tryonType || '').toLowerCase();
        bgMode = type.includes('neck') || type.includes('pend') || type.includes('chain') ? 'neck' : type.includes('ear') || type.includes('hoop') || type.includes('stud') ? 'ear' : 'hand';
        const anchor = getDefaultAnchor(bgMode);
        pieceX = anchor.x;
        pieceY = anchor.y;
        pieceScale = anchor.scale;
        pieceRotate = 0;
        const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
        const rotSlider = tryOnDialog.querySelector('[data-tryon-rotate]');
        if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
        if (rotSlider) rotSlider.value = '0';
        tryOnDialog.querySelectorAll('[data-tryon-bg]').forEach((b) => {
          b.classList.toggle('is-selected', b.dataset.tryonBg === bgMode);
        });
        const nameEl = tryOnDialog.querySelector('[data-tryon-piece-name]');
        if (nameEl) nameEl.textContent = openBtn.dataset.tryonTitle || 'Jewellery Piece';
        if (openBtn.dataset.tryonImage) {
          pieceRawImg = new Image();
          pieceRawImg.crossOrigin = 'anonymous';
          pieceRawImg.onload = () => {
            pieceCutoutCanvas = buildCutout(pieceRawImg);
            drawTryOn();
          };
          pieceRawImg.src = openBtn.dataset.tryonImage;
        }
        loadStudioBg(bgMode);
        openDialog(tryOnDialog);
        drawTryOn();
        return;
      }

      if (event.target.closest('[data-close-tryon]') || event.target === tryOnDialog) {
        stopCamera();
        closeDialog(tryOnDialog);
        return;
      }

      const bgBtn = event.target.closest('[data-tryon-bg]');
      if (bgBtn) {
        stopCamera();
        customBgImg = null;
        bgMode = bgBtn.dataset.tryonBg;
        const anchor = getDefaultAnchor(bgMode);
        pieceX = anchor.x;
        pieceY = anchor.y;
        pieceScale = anchor.scale;
        const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
        if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
        tryOnDialog.querySelectorAll('[data-tryon-bg]').forEach((b) => b.classList.toggle('is-selected', b === bgBtn));
        drawTryOn();
        return;
      }

      if (event.target.closest('[data-tryon-camera-btn]')) {
        if (cameraStream) {
          stopCamera();
          drawTryOn();
          return;
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          if (camStatus) camStatus.textContent = 'Camera is not supported in this browser — upload a photo instead.';
          return;
        }
        try {
          if (camStatus) camStatus.textContent = 'Starting live camera...';
          cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 960 } } });
          if (videoEl) {
            videoEl.srcObject = cameraStream;
            await videoEl.play();
          }
          if (camStatus) camStatus.textContent = '';
          event.target.closest('[data-tryon-camera-btn]').textContent = 'Stop Camera';
          renderCameraLoop();
        } catch {
          if (camStatus) camStatus.textContent = 'Camera permission denied — use Studio Models or Upload Photo.';
        }
        return;
      }

      if (event.target.closest('[data-tryon-reset]')) {
        const anchor = getDefaultAnchor(bgMode);
        pieceX = anchor.x;
        pieceY = anchor.y;
        pieceScale = anchor.scale;
        pieceRotate = 0;
        const scaleSlider = tryOnDialog.querySelector('[data-tryon-scale]');
        const rotSlider = tryOnDialog.querySelector('[data-tryon-rotate]');
        if (scaleSlider) scaleSlider.value = String(Math.round(pieceScale * 100));
        if (rotSlider) rotSlider.value = '0';
        drawTryOn();
        return;
      }

      if (event.target.closest('[data-tryon-download]') && canvas) {
        try {
          const link = document.createElement('a');
          link.download = 'radhya-gems-tryon.png';
          link.href = canvas.toDataURL('image/png');
          link.click();
        } catch {}
      }
    });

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
      reader.onload = () => {
        const img = new Image();
        img.onload = () => { customBgImg = img; drawTryOn(); };
        img.src = reader.result;
      };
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
  }
})();
