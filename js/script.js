/* ==========================================================================
   SCRIPT — rendu, filtres, recherche, tri, animations, interactions UI
   ========================================================================== */

const CATEGORY_META = {
  all: { label: "Beauty", icon: "fa-spa" },
  fragrances: { label: "Fragrances", icon: "fa-spray-can-sparkles" },
  "skin-care": { label: "Skin Care", icon: "fa-leaf" },
  "hair-care": { label: "Hair Care", icon: "fa-wand-magic-sparkles" },
  makeup: { label: "Makeup", icon: "fa-palette" },
};

/* Taux de conversion configurable : les prix DummyJSON sont en USD, le site
   n'affiche jamais que du MRU (Ouguiya mauritanienne). */
const USD_TO_MRU_RATE = 39.8;

const mruFormatter = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const formatPrice = (usdValue) => `${mruFormatter.format(usdValue * USD_TO_MRU_RATE)} MRU`;

let catalog = [];
let activeCategory = "all";
let activeSort = "default";

/* ----- Étoiles ----- */
function renderStars(rating) {
  const filled = Math.round(rating);
  let stars = "";
  for (let i = 1; i <= 5; i += 1) {
    stars += `<i class="fa-${i <= filled ? "solid" : "regular"} fa-star"></i>`;
  }
  return stars;
}

/* ----- Badge produit (dérivé des données réelles, pas codé en dur) ----- */
function getBadge(product, newestIds) {
  if (product.rating >= 4.5) return { label: "Bestseller", cls: "badge-bestseller" };
  if (product.discountPercentage >= 15) return { label: "-" + Math.round(product.discountPercentage) + "%", cls: "badge-sale" };
  if (newestIds.has(product.id)) return { label: "New", cls: "badge-new" };
  return null;
}

function getNewestIds(products, count = 4) {
  return new Set(
    [...products]
      .sort((a, b) => b.id - a.id)
      .slice(0, count)
      .map((p) => p.id)
  );
}

/* ----- Carte produit ----- */
function productCard(product, newestIds) {
  const discounted = product.price * (1 - (product.discountPercentage || 0) / 100);
  const badge = getBadge(product, newestIds);
  const isWished = Wishlist.has(product.id);

  const card = document.createElement("article");
  card.className = "product-card";
  card.innerHTML = `
    <div class="product-media">
      ${badge ? `<span class="product-badge ${badge.cls}">${badge.label}</span>` : ""}
      <button class="wishlist-btn ${isWished ? "active" : ""}" data-id="${product.id}" aria-label="Ajouter aux favoris">
        <i class="fa-${isWished ? "solid" : "regular"} fa-heart"></i>
      </button>
      <img src="${product.thumbnail}" alt="${product.title}" loading="lazy">
      <button class="quick-add" data-id="${product.id}">
        <i class="fa-solid fa-bag-shopping"></i> Add to Cart
      </button>
    </div>
    <div class="product-info">
      <p class="product-category">${product.apiCategory}</p>
      <h3 class="product-title">${product.title}</h3>
      <div class="product-rating">
        <span class="stars">${renderStars(product.rating)}</span>
        <span>${product.rating.toFixed(1)}</span>
      </div>
      <div class="product-price">
        <span class="price-current">${formatPrice(discounted)}</span>
        ${product.discountPercentage >= 1 ? `<span class="price-old">${formatPrice(product.price)}</span>` : ""}
      </div>
    </div>
  `;
  return card;
}

function renderGrid(container, products) {
  const newestIds = getNewestIds(catalog);
  container.innerHTML = "";
  products.forEach((product, index) => {
    const card = productCard(product, newestIds);
    card.style.animationDelay = `${index * 0.05}s`;
    card.classList.add("card-pop");
    container.appendChild(card);
  });
}

/* ----- Catégories ----- */
function renderCategoryGrid() {
  const grid = document.getElementById("categoryGrid");
  grid.innerHTML = "";

  Object.entries(CATEGORY_META).forEach(([key, meta]) => {
    const sample = catalog.find((p) => key === "all" || p.shopCategories.includes(key));
    const card = document.createElement("div");
    card.className = "category-card";
    card.dataset.category = key;
    card.innerHTML = sample
      ? `<img src="${sample.thumbnail}" alt="${meta.label}"><span>${meta.label}</span>`
      : `<div style="width:100%;height:100%;display:grid;place-items:center;background:var(--secondary);">
           <i class="fa-solid ${meta.icon}" style="font-size:2rem;color:var(--accent);"></i>
         </div><span>${meta.label}</span>`;

    card.addEventListener("click", () => {
      setActiveCategory(key);
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });

    grid.appendChild(card);
  });
}

/* ----- Filtre + tri boutique ----- */
function getFilteredCatalog() {
  let list =
    activeCategory === "all" ? catalog : catalog.filter((p) => p.shopCategories.includes(activeCategory));

  switch (activeSort) {
    case "price-asc":
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case "rating":
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case "newest":
      list = [...list].sort((a, b) => b.id - a.id);
      break;
    default:
      break;
  }

  return list;
}

function renderShop() {
  const grid = document.getElementById("shopGrid");
  const emptyState = document.getElementById("emptyState");
  const list = getFilteredCatalog();

  renderGrid(grid, list);
  emptyState.hidden = list.length > 0;
}

function setActiveCategory(category) {
  activeCategory = category;
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.category === category);
  });
  renderShop();
}

/* ----- Sections dérivées ----- */
function renderCuratedSections() {
  const featured = [...catalog].sort((a, b) => b.discountPercentage - a.discountPercentage).slice(0, 4);
  const bestSellers = [...catalog].sort((a, b) => b.rating - a.rating).slice(0, 4);
  const newArrivals = [...catalog].sort((a, b) => b.id - a.id).slice(0, 4);

  renderGrid(document.getElementById("featuredGrid"), featured);
  renderGrid(document.getElementById("bestSellersGrid"), bestSellers);
  renderGrid(document.getElementById("newArrivalsGrid"), newArrivals);
}

/* ----- Toast ----- */
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${message}`;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

/* ----- Panier : rendu du tiroir ----- */
function renderCartDrawer() {
  const container = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotal");
  const countEl = document.getElementById("cartCount");

  container.innerHTML = "";

  if (Cart.items.length === 0) {
    container.innerHTML = `<p class="drawer-empty">Votre panier est vide.</p>`;
  }

  Cart.items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "drawer-item";
    row.innerHTML = `
      <img src="${item.thumbnail}" alt="${item.title}">
      <div class="info">
        <h4>${item.title}</h4>
        <p class="item-price">${formatPrice(Cart.getItemPrice(item))}</p>
        <div class="qty-controls">
          <button data-action="decrease" data-id="${item.id}" aria-label="Diminuer">−</button>
          <span>${item.quantity}</span>
          <button data-action="increase" data-id="${item.id}" aria-label="Augmenter">+</button>
        </div>
      </div>
      <button class="drawer-remove" data-action="remove" data-id="${item.id}">Retirer</button>
    `;
    container.appendChild(row);
  });

  totalEl.textContent = formatPrice(Cart.getTotal());
  countEl.textContent = Cart.getCount();
}

/* ----- Favoris : rendu du tiroir ----- */
function renderWishlistDrawer() {
  const container = document.getElementById("wishlistItems");
  const countEl = document.getElementById("wishlistCount");
  const products = catalog.filter((p) => Wishlist.has(p.id));

  container.innerHTML = "";

  if (products.length === 0) {
    container.innerHTML = `<p class="drawer-empty">Aucun favori pour le moment.</p>`;
  }

  products.forEach((product) => {
    const row = document.createElement("div");
    row.className = "drawer-item";
    row.innerHTML = `
      <img src="${product.thumbnail}" alt="${product.title}">
      <div class="info">
        <h4>${product.title}</h4>
        <p class="item-price">${formatPrice(product.price)}</p>
        <button class="drawer-add-btn" data-action="add-to-cart" data-id="${product.id}">
          <i class="fa-solid fa-bag-shopping"></i> Ajouter au panier
        </button>
      </div>
      <button class="drawer-remove" data-action="remove-wishlist" data-id="${product.id}">Retirer</button>
    `;
    container.appendChild(row);
  });

  countEl.textContent = Wishlist.items.length;
}

/* ----- Ouverture / fermeture des panneaux ----- */
function openPanel(panel) {
  panel.classList.add("open");
  document.getElementById("overlay").classList.add("show");
}

function closeAllPanels() {
  document.querySelectorAll(".drawer.open").forEach((el) => el.classList.remove("open"));
  document.getElementById("searchOverlay").classList.remove("open");
  document.getElementById("overlay").classList.remove("show");
}

/* ----- Recherche live ----- */
function renderSearchResults(term) {
  const resultsEl = document.getElementById("searchResults");
  resultsEl.innerHTML = "";

  if (!term.trim()) return;

  const matches = searchCatalog(catalog, term).slice(0, 8);

  if (matches.length === 0) {
    resultsEl.innerHTML = `<p class="empty-state">Aucun résultat pour "${term}".</p>`;
    return;
  }

  matches.forEach((product) => {
    const row = document.createElement("div");
    row.className = "search-result-item";
    row.innerHTML = `
      <img src="${product.thumbnail}" alt="${product.title}">
      <div class="info">
        <h4>${product.title}</h4>
        <p>${formatPrice(product.price)}</p>
      </div>
      <button class="btn btn-primary" style="padding:8px 18px;font-size:0.78rem;" data-action="quick-add" data-id="${product.id}">
        Ajouter
      </button>
    `;
    resultsEl.appendChild(row);
  });
}

let searchDebounce = null;

/* ----- Scroll fade-in ----- */
function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  document.querySelectorAll(".fade-in").forEach((el) => observer.observe(el));
}

/* ----- Init ----- */
async function init() {
  try {
    catalog = await fetchBeautyCatalog();
    renderCategoryGrid();
    renderCuratedSections();
    renderShop();
    renderCartDrawer();
    renderWishlistDrawer();
    initScrollAnimations();
  } catch (error) {
    document.getElementById("shopGrid").innerHTML =
      `<p class="empty-state">Impossible de charger les produits. Vérifiez votre connexion internet.</p>`;
    console.error(error);
  }
}

/* ==========================================================================
   EVENEMENTS
   ========================================================================== */

// Menu mobile
document.getElementById("navToggle").addEventListener("click", (e) => {
  e.currentTarget.classList.toggle("active");
  document.getElementById("navMenu").classList.toggle("open");
});

document.getElementById("navMenu").addEventListener("click", (e) => {
  if (e.target.matches(".nav-link")) {
    document.getElementById("navToggle").classList.remove("active");
    document.getElementById("navMenu").classList.remove("open");
  }
});

// Filtres catégories
document.getElementById("filterChips").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  setActiveCategory(chip.dataset.category);
});

// Tri
document.getElementById("sortSelect").addEventListener("change", (e) => {
  activeSort = e.target.value;
  renderShop();
});

// Ajout panier / favoris depuis les grilles produits (délégation globale)
document.addEventListener("click", (e) => {
  const quickAdd = e.target.closest(".quick-add, [data-action='quick-add'], [data-action='add-to-cart']");
  if (quickAdd) {
    const id = Number(quickAdd.dataset.id);
    const product = catalog.find((p) => p.id === id);
    if (product) {
      Cart.add(product);
      showToast(`${product.title} ajouté au panier`);
    }
    return;
  }

  const wishBtn = e.target.closest(".wishlist-btn");
  if (wishBtn) {
    const id = Number(wishBtn.dataset.id);
    const isActive = Wishlist.toggle(id);
    wishBtn.classList.toggle("active", isActive);
    wishBtn.querySelector("i").className = `fa-${isActive ? "solid" : "regular"} fa-heart`;
    return;
  }

  const removeWish = e.target.closest("[data-action='remove-wishlist']");
  if (removeWish) {
    Wishlist.toggle(Number(removeWish.dataset.id));
    return;
  }
});

// Interactions du tiroir panier (qty / remove)
document.getElementById("cartItems").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  const { action } = button.dataset;
  const item = Cart.items.find((entry) => entry.id === id);
  if (!item) return;

  if (action === "increase") Cart.setQuantity(id, item.quantity + 1);
  if (action === "decrease") Cart.setQuantity(id, item.quantity - 1);
  if (action === "remove") Cart.remove(id);
});

// Ouverture / fermeture panneaux
document.getElementById("cartToggle").addEventListener("click", () => openPanel(document.getElementById("cartDrawer")));
document.getElementById("cartClose").addEventListener("click", closeAllPanels);
document.getElementById("wishlistToggle").addEventListener("click", () => openPanel(document.getElementById("wishlistDrawer")));
document.getElementById("wishlistClose").addEventListener("click", closeAllPanels);
document.getElementById("overlay").addEventListener("click", closeAllPanels);

document.getElementById("searchToggle").addEventListener("click", () => {
  document.getElementById("searchOverlay").classList.add("open");
  document.getElementById("searchInput").focus();
});
document.getElementById("searchClose").addEventListener("click", closeAllPanels);

document.getElementById("searchInput").addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  const value = e.target.value;
  searchDebounce = setTimeout(() => renderSearchResults(value), 150);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAllPanels();
});

// Checkout factice
document.getElementById("checkoutBtn").addEventListener("click", () => {
  if (Cart.items.length === 0) return;
  Cart.clear();
  closeAllPanels();
  showToast("Commande confirmée, merci pour votre achat !");
});

// Newsletter factice
document.getElementById("newsletterForm").addEventListener("submit", (e) => {
  e.preventDefault();
  document.getElementById("newsletterSuccess").hidden = false;
  document.getElementById("newsletterEmail").value = "";
});

// Liens catégories du footer
document.querySelectorAll(".footer-col a[data-category]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    setActiveCategory(link.dataset.category);
    document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
  });
});

/* ----- Formulaire de contact : validation ----- */
const CONTACT_RULES = {
  fullName: {
    validate: (v) => v.trim().length >= 2,
    message: "Veuillez indiquer votre nom complet (2 caractères minimum).",
  },
  contactEmail: {
    validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
    message: "Veuillez indiquer une adresse e-mail valide.",
  },
  contactPhone: {
    validate: (v) => /^[+]?[\d\s]{8,15}$/.test(v.trim()),
    message: "Veuillez indiquer un numéro de téléphone valide.",
  },
  contactSubject: {
    validate: (v) => v.trim().length >= 3,
    message: "Veuillez indiquer un sujet (3 caractères minimum).",
  },
  contactMessage: {
    validate: (v) => v.trim().length >= 10,
    message: "Votre message doit contenir au moins 10 caractères.",
  },
};

function validateContactField(fieldId) {
  const field = document.getElementById(fieldId);
  const errorEl = document.getElementById(`${fieldId}Error`);
  const rule = CONTACT_RULES[fieldId];
  const isValid = rule.validate(field.value);

  field.classList.toggle("invalid", !isValid);
  errorEl.textContent = isValid ? "" : rule.message;

  return isValid;
}

const contactForm = document.getElementById("contactForm");

Object.keys(CONTACT_RULES).forEach((fieldId) => {
  document.getElementById(fieldId).addEventListener("blur", () => validateContactField(fieldId));
});

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const results = Object.keys(CONTACT_RULES).map((fieldId) => validateContactField(fieldId));
  const allValid = results.every(Boolean);

  const successEl = document.getElementById("contactSuccess");

  if (!allValid) {
    successEl.hidden = true;
    contactForm.querySelector(".invalid")?.focus();
    return;
  }

  successEl.hidden = false;
  contactForm.reset();
  showToast("Message envoyé avec succès");
});

// Header : ombre au scroll
window.addEventListener("scroll", () => {
  document.getElementById("header").classList.toggle("scrolled", window.scrollY > 10);
});

// Réactions aux mises à jour panier / favoris
document.addEventListener("cart:updated", renderCartDrawer);
document.addEventListener("wishlist:updated", () => {
  renderWishlistDrawer();
  document.querySelectorAll(".wishlist-btn").forEach((btn) => {
    const isActive = Wishlist.has(Number(btn.dataset.id));
    btn.classList.toggle("active", isActive);
    btn.querySelector("i").className = `fa-${isActive ? "solid" : "regular"} fa-heart`;
  });
});

// Affichage immédiat des compteurs (indépendant du chargement du catalogue)
document.getElementById("cartCount").textContent = Cart.getCount();
document.getElementById("wishlistCount").textContent = Wishlist.items.length;

init();
