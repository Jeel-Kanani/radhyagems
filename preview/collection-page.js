(() => {
  const products = window.demoProducts || [];
  const params = new URLSearchParams(window.location.search);
  const requestedCategory = (params.get("category") || "all").toLowerCase();
  const categoryTitles = {
    all: "All Jewellery",
    rings: "Rings",
    necklaces: "Necklaces",
    earrings: "Earrings",
    bracelets: "Bracelets",
    pendants: "Pendants",
    trending: "Trending Now",
    "best-sellers": "Best Sellers",
    "new-arrivals": "New Arrivals"
  };
  const categoryValue = categoryTitles[requestedCategory] ? requestedCategory : "all";
  const title = categoryTitles[categoryValue] || "All Jewellery";
  const titleNode = document.querySelector("[data-collection-title]");
  const descriptionNode = document.querySelector("[data-collection-description]");
  const countNode = document.querySelector("[data-collection-count]");
  const grid = document.querySelector("[data-collection-products]");
  const materialFilter = document.querySelector("[data-material-filter]");
  const occasionFilter = document.querySelector("[data-occasion-filter]");
  const priceFilter = document.querySelector("[data-price-filter]");
  const sortControl = document.querySelector("[data-collection-sort]");
  const emptyState = document.querySelector("[data-collection-empty]");

  const getCategoryProducts = () => {
    if (categoryValue === "all") return [...products];
    if (categoryValue === "trending") return products.filter((p) => p.trending);
    if (categoryValue === "best-sellers") return products.filter((p) => p.bestSeller);
    if (categoryValue === "new-arrivals") return products.filter((p) => p.isNew);
    if (categoryValue === "pendants") return products.filter((p) => p.category.toLowerCase() === "pendants" || p.category.toLowerCase() === "necklaces" || p.handle.includes("huggie"));
    return products.filter((p) => p.category.toLowerCase() === categoryValue);
  };

  const renderProducts = () => {
    let visibleProducts = getCategoryProducts();
    const material = materialFilter?.value || "all";
    const occasion = occasionFilter?.value || "all";
    const priceBand = priceFilter?.value || "all";

    if (material !== "all") visibleProducts = visibleProducts.filter((p) => p.material === material);
    if (occasion !== "all") visibleProducts = visibleProducts.filter((p) => p.occasion === occasion);
    if (priceBand === "under-150") visibleProducts = visibleProducts.filter((p) => p.price < 150);
    else if (priceBand === "150-250") visibleProducts = visibleProducts.filter((p) => p.price >= 150 && p.price <= 250);
    else if (priceBand === "over-250") visibleProducts = visibleProducts.filter((p) => p.price > 250);

    if (sortControl.value === "price-ascending") visibleProducts.sort((a, b) => a.price - b.price);
    else if (sortControl.value === "price-descending") visibleProducts.sort((a, b) => b.price - a.price);
    else if (sortControl.value === "title-ascending") visibleProducts.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortControl.value === "best-selling") visibleProducts.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
    else if (sortControl.value === "newest") visibleProducts.sort((a, b) => Number(b.isNew) - Number(a.isNew));

    countNode.textContent = `${visibleProducts.length} pieces`;
    grid.innerHTML = visibleProducts.map((p) => window.previewStore.renderCard(p)).join("");
    window.previewStore.renderWishlist();
    emptyState.hidden = visibleProducts.length > 0;
    grid.hidden = visibleProducts.length === 0;
  };

  titleNode.textContent = title;
  descriptionNode.textContent = `Explore ${title.toLowerCase()} from RADHYA GEMS — balanced silhouettes finished for everyday elegance and milestone celebrations.`;
  document.title = `${title} — RADHYA GEMS`;
  materialFilter?.addEventListener("change", renderProducts);
  occasionFilter?.addEventListener("change", renderProducts);
  priceFilter?.addEventListener("change", renderProducts);
  sortControl?.addEventListener("change", renderProducts);
  document.querySelector("[data-clear-filters]")?.addEventListener("click", () => {
    if (materialFilter) materialFilter.value = "all";
    if (occasionFilter) occasionFilter.value = "all";
    if (priceFilter) priceFilter.value = "all";
    if (sortControl) sortControl.value = "featured";
    renderProducts();
  });

  renderProducts();
})();
