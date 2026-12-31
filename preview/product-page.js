(() => {
  const products = window.demoProducts || [];
  const params = new URLSearchParams(window.location.search);
  const requestedHandle = params.get("handle") || "kite-bezel-solitaire-ring";
  const product = products.find((p) => p.handle === requestedHandle) || products[0];
  if (!product) return;

  window.previewStore.recordRecent(product.handle);

  const title = document.querySelector("[data-product-title]");
  const price = document.querySelector("[data-product-price]");
  const description = document.querySelector("[data-product-description]");
  const primaryImage = document.querySelector("[data-product-image]");
  const secondaryImage = document.querySelector("[data-product-image-secondary]");
  const colorWrap = document.querySelector("[data-demo-color-pills]");
  const colorLabel = document.querySelector("[data-demo-color-label]");
  const sizeSelect = document.querySelector("[data-demo-option-select]");
  const sizePills = document.querySelector("[data-demo-option-pills]");
  const sizeHelpBtn = document.querySelector("[data-demo-size-help]");
  const purityWrap = document.querySelector("[data-demo-purity-pills]");
  const purityLabel = document.querySelector("[data-demo-purity-label]");
  const optLabel = document.querySelector("[data-demo-option-label]");
  const optValLabel = document.querySelector("[data-demo-option-value]");
  const form = document.querySelector("[data-demo-product-form]");
  const status = document.querySelector("[data-demo-product-status]");
  const stickyTitle = document.querySelector("[data-product-sticky-title]");
  const stickyPrice = document.querySelector("[data-product-sticky-price]");
  const stickyButton = document.querySelector("[data-demo-sticky-add]");
  const qtyInput = document.getElementById("DemoProductQuantity");
  const wishBtn = document.querySelector("[data-pdp-wishlist]");
  const specsTable = document.querySelector("[data-demo-specs]");

  title.textContent = product.title;
  document.querySelectorAll("[data-product-category]").forEach((node) => { node.textContent = product.category; });

  const renderPrice = (currPrice, currCompare) => {
    const discountPct = currCompare && currCompare > currPrice
      ? Math.round(((currCompare - currPrice) / currCompare) * 100)
      : 0;
    price.innerHTML = `<span>${window.previewStore.formatMoney(currPrice)}</span>` +
      (discountPct > 0 ? `<s>${window.previewStore.formatMoney(currCompare)}</s><span class="product-discount-badge">Save ${discountPct}%</span>` : '');
    stickyPrice.textContent = window.previewStore.formatMoney(currPrice);
  };
  renderPrice(product.price, product.compareAt);

  description.textContent = product.description;
  primaryImage.src = product.image;
  primaryImage.alt = product.title;
  if (secondaryImage) {
    secondaryImage.src = product.alternate;
    secondaryImage.alt = `${product.title} alternate view`;
  }
  stickyTitle.textContent = product.title;
  document.title = `${product.title} — RADHYA GEMS`;

  if (wishBtn) {
    wishBtn.dataset.wishlistToggle = product.handle;
    window.previewStore.renderWishlist();
  }

  const colorOptions = product.material === "Silver"
    ? [
        { name: "Sterling Silver", grad: "linear-gradient(135deg, #c2c5c8 0%, #e6e8ea 45%, #b1b5b9 100%)", image: product.image },
        { name: "Gold Vermeil", grad: "linear-gradient(135deg, #cba14b 0%, #f1d98a 45%, #b88a32 100%)", image: product.alternate || product.image },
        { name: "Rose Vermeil", grad: "linear-gradient(135deg, #cf8a77 0%, #eebcb0 45%, #bc7564 100%)", image: product.image }
      ]
    : [
        { name: "Yellow Gold", grad: "linear-gradient(135deg, #cba14b 0%, #f1d98a 45%, #b88a32 100%)", image: product.image },
        { name: "White Gold", grad: "linear-gradient(135deg, #c2c5c8 0%, #e6e8ea 45%, #b1b5b9 100%)", image: product.image },
        { name: "Rose Gold", grad: "linear-gradient(135deg, #cf8a77 0%, #eebcb0 45%, #bc7564 100%)", image: product.alternate || product.image }
      ];

  let selectedColor = colorOptions[0].name;
  let selectedPurity = product.purity;
  const optSet = window.previewStore.getOptionSet(product.category);
  const isRingCategory = product.category === "Rings";
  const isSizeDropdown = optSet.label !== "Carat weight";
  optLabel.textContent = isRingCategory ? "Ring size" : optSet.label;
  let selectedOpt = optSet.values[0];
  if (optValLabel) optValLabel.textContent = selectedOpt;

  const baseWeightNum = parseFloat(String(product.weight || "4.0").replace(/[^0-9.]/g, "")) || 4.0;
  const purityMultipliers = { "925 Sterling": 0.62, "10K (417)": 0.78, "14K (585)": 0.88, "18K (750)": 1, "22K (916)": 1.18 };
  const basePurityMult = purityMultipliers[product.purity] || 1;

  const updateDynamicVariantState = () => {
    const mult = (purityMultipliers[selectedPurity] || 1) / basePurityMult;
    const dynPrice = Math.round(product.price * mult);
    const dynCompare = product.compareAt ? Math.round(product.compareAt * mult) : 0;
    const dynWeight = `${(baseWeightNum * mult).toFixed(1)} g`;
    renderPrice(dynPrice, dynCompare);

    const activeColorObj = colorOptions.find((c) => c.name === selectedColor) || colorOptions[0];
    if (activeColorObj?.image) {
      primaryImage.src = activeColorObj.image;
    }

    if (specsTable) {
      specsTable.innerHTML = `
        <div><dt>Material &amp; Color</dt><dd>${product.material} (${selectedColor})</dd></div>
        <div><dt>Purity / Grade</dt><dd>${selectedPurity}</dd></div>
        <div><dt>Approx. Weight</dt><dd>${dynWeight}</dd></div>
        <div><dt>Stone / Cut</dt><dd>${product.stone}</dd></div>
        ${product.certification ? `<div><dt>Certification</dt><dd>${product.certification}</dd></div>` : ''}
        <div><dt>Occasion</dt><dd>${product.occasion}</dd></div>`;
    }
  };
  updateDynamicVariantState();

  if (colorWrap) {
    if (colorLabel) colorLabel.textContent = selectedColor;
    colorWrap.innerHTML = colorOptions.map((c, idx) => `
      <button type="button" class="swatch-tile${idx === 0 ? " is-selected" : ""}" style="--swatch-grad: ${c.grad};" data-color-pill="${c.name}" aria-label="${c.name}" aria-pressed="${idx === 0}" title="${c.name}"></button>
    `).join("");
    colorWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-color-pill]");
      if (!btn) return;
      selectedColor = btn.dataset.colorPill;
      if (colorLabel) colorLabel.textContent = selectedColor;
      colorWrap.querySelectorAll("[data-color-pill]").forEach((p) => {
        const active = p === btn;
        p.classList.toggle("is-selected", active);
        p.setAttribute("aria-pressed", String(active));
      });
      updateDynamicVariantState();
    });
  }

  if (sizeSelect && sizePills) {
    if (isSizeDropdown) {
      sizeSelect.hidden = false;
      sizePills.hidden = true;
      if (sizeHelpBtn) sizeHelpBtn.hidden = false;
      sizeSelect.setAttribute("aria-label", `Select ${optSet.label.toLowerCase()}`);
      sizeSelect.innerHTML = optSet.values.map((v, i) => `
        <option value="${v}" ${i === 0 ? "selected" : ""}>${v}</option>
      `).join("");
      sizeSelect.addEventListener("change", () => {
        selectedOpt = sizeSelect.value;
        if (optValLabel) optValLabel.textContent = selectedOpt;
      });
    } else {
      sizeSelect.hidden = true;
      sizePills.hidden = false;
      if (sizeHelpBtn) sizeHelpBtn.hidden = true;
      sizePills.innerHTML = optSet.values.map((v, i) => `
        <button type="button" class="option-pill${i === 0 ? " is-selected" : ""}" data-opt-pill="${v}" aria-pressed="${i === 0}">${v}</button>
      `).join("");
      sizePills.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-opt-pill]");
        if (!btn) return;
        selectedOpt = btn.dataset.optPill;
        if (optValLabel) optValLabel.textContent = selectedOpt;
        sizePills.querySelectorAll("[data-opt-pill]").forEach((p) => {
          const active = p === btn;
          p.classList.toggle("is-selected", active);
          p.setAttribute("aria-pressed", String(active));
        });
      });
    }
  }

  if (purityWrap) {
    const purities = ["925 Sterling", "10K (417)", "14K (585)", "18K (750)", "22K (916)"];
    if (!purities.includes(selectedPurity)) purities.unshift(selectedPurity);
    if (purityLabel) purityLabel.textContent = selectedPurity;
    purityWrap.innerHTML = purities.map((pu) => `
      <button type="button" class="option-pill${pu === selectedPurity ? " is-selected" : ""}" data-purity-pill="${pu}" aria-pressed="${pu === selectedPurity}">${pu}</button>
    `).join("");
    purityWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-purity-pill]");
      if (!btn) return;
      selectedPurity = btn.dataset.purityPill;
      if (purityLabel) purityLabel.textContent = selectedPurity;
      purityWrap.querySelectorAll("[data-purity-pill]").forEach((p) => {
        const active = p === btn;
        p.classList.toggle("is-selected", active);
        p.setAttribute("aria-pressed", String(active));
      });
      updateDynamicVariantState();
    });
  }

  const galleryList = Array.isArray(product.gallery) && product.gallery.length ? product.gallery : [product.image, product.alternate].filter(Boolean);
  const thumbsWrap = document.querySelector(".product-gallery__thumbs");
  if (thumbsWrap) {
    thumbsWrap.innerHTML = galleryList.map((src, idx) => `
      <button type="button" class="product-gallery__thumb${idx === 0 ? " is-active" : ""}" data-thumb-src="${src}" aria-label="View angle ${idx + 1}">
        <img src="${src}" alt="${product.title} view ${idx + 1}">
      </button>
    `).join("");
    thumbsWrap.querySelectorAll("[data-thumb-src]").forEach((thumb) => {
      thumb.addEventListener("click", () => {
        primaryImage.src = thumb.dataset.thumbSrc;
        thumbsWrap.querySelectorAll("[data-thumb-src]").forEach((t) => t.classList.toggle("is-active", t === thumb));
      });
    });
  }

  const maxStock = product.stock || 10;
  const availEl = document.querySelector(".product-availability");
  const submitBtn = form.querySelector('button[type="submit"]');
  const decStepBtn = document.querySelector('[data-qty-step="-1"]');
  const incStepBtn = document.querySelector('[data-qty-step="1"]');

  const currentVariantKey = () => {
    const note = document.getElementById("PreviewCustomNote")?.value.trim();
    return `${selectedColor} · ${selectedPurity} · ${selectedOpt}${note ? ` (${note})` : ''}`;
  };

  const syncPreviewStockUI = () => {
    const inBag = window.previewStore.getVariantInCart(product.handle, currentVariantKey());
    const remaining = Math.max(0, maxStock - inBag);
    const cap = Math.max(1, remaining);
    qtyInput.max = String(cap);
    const cur = Math.max(1, Math.min(cap, Math.round(Number(qtyInput.value) || 1)));
    qtyInput.value = String(cur);
    if (decStepBtn) decStepBtn.disabled = remaining <= 0 || cur <= 1;
    if (incStepBtn) incStepBtn.disabled = remaining <= 0 || cur >= cap;
    [submitBtn, stickyButton].filter(Boolean).forEach((b) => {
      b.disabled = remaining <= 0;
      b.textContent = remaining <= 0 ? "Max in bag" : "Add to bag";
    });
    if (availEl) {
      availEl.classList.remove("is-out", "is-low");
      if (remaining <= 0) {
        availEl.textContent = `All ${inBag} available pieces are already in your bag`;
        availEl.classList.add("is-low");
      } else if (maxStock <= 5 && inBag > 0) {
        availEl.textContent = `Only ${maxStock} left in stock (${inBag} in bag · ${remaining} more available)`;
        availEl.classList.add("is-low");
      } else if (maxStock <= 5) {
        availEl.textContent = `Only ${maxStock} left in stock — ready to dispatch`;
        availEl.classList.add("is-low");
      } else {
        availEl.textContent = "In stock — ready to dispatch";
      }
    }
  };

  document.querySelectorAll("[data-qty-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cap = Math.max(1, Number(qtyInput.max) || maxStock);
      qtyInput.value = String(Math.max(1, Math.min(cap, Number(qtyInput.value || 1) + Number(btn.dataset.qtyStep))));
      syncPreviewStockUI();
    });
  });

  qtyInput.addEventListener("input", () => {
    const cap = Math.max(1, Number(qtyInput.max) || maxStock);
    if (Number(qtyInput.value) > cap) qtyInput.value = String(cap);
    else if (Number(qtyInput.value) < 1) qtyInput.value = "1";
    syncPreviewStockUI();
  });

  document.addEventListener("radhya:preview-cart-updated", syncPreviewStockUI);
  syncPreviewStockUI();

  // Render matching & recently viewed
  const recGrid = document.getElementById("PreviewRecGrid");
  if (recGrid) {
    const recs = products.filter((p) => p.handle !== product.handle).slice(0, 4);
    recGrid.innerHTML = recs.map((p) => window.previewStore.renderCard(p)).join("");
  }
  const recentGrid = document.getElementById("PreviewRecentGrid");
  const recentSec = document.getElementById("PreviewRecentSection");
  if (recentGrid && recentSec) {
    const recents = window.previewStore.getRecentProducts(product.handle);
    if (recents.length > 0) {
      recentSec.hidden = false;
      recentGrid.innerHTML = recents.map((p) => window.previewStore.renderCard(p)).join("");
    }
  }
  window.previewStore.renderWishlist();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = window.previewStore.addItem(product.handle, currentVariantKey(), Number(qtyInput.value || 1));
    status.textContent = res.added > 0 ? "Added to your bag." : `Maximum available stock (${maxStock}) already in your bag.`;
    syncPreviewStockUI();
  });
  stickyButton.addEventListener("click", () => form.requestSubmit());
})();
