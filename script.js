const productsGrid = document.getElementById("productsGrid");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterButtons = document.querySelectorAll(".filter-btn");
const cartToggle = document.querySelector(".cart-toggle");
const cartPanel = document.querySelector(".cart-panel");
const cartClose = document.querySelector(".cart-close");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const cartCount = document.querySelector(".cart-count");
const overlay = document.querySelector(".overlay");
const mobileMenuBtn = document.querySelector(".mobile-menu-btn");
const navLinks = document.querySelector(".nav-links");

let products = [];
let cart = [];
let activeCategory = "all";

const formatPrice = (price) => `${price.toLocaleString("fr-FR")} MAD`;

// Charge les produits depuis l'API JSON locale.
async function loadProducts() {
  try {
    const response = await fetch("data/products.json");

    if (!response.ok) {
      throw new Error("Impossible de charger les produits.");
    }

    products = await response.json();
    renderProducts(products);
  } catch (error) {
    productsGrid.innerHTML = `
      <div class="empty-state">
        Les produits n'ont pas pu être chargés. Lancez le site avec un serveur local pour utiliser fetch().
      </div>
    `;
    console.error(error);
  }
}

function renderProducts(items) {
  productsGrid.innerHTML = "";
  emptyState.hidden = items.length > 0;

  items.forEach((product) => {
    const card = document.createElement("article");
    card.className = "product-card";
    card.innerHTML = `
      <div class="product-image">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
      </div>
      <div class="product-info">
        <p class="product-category">${product.category}</p>
        <h3>${product.name}</h3>
        <p class="product-description">${product.description}</p>
        <div class="product-meta">
          <span class="price">${formatPrice(product.price)}</span>
          <span class="rating">★ ${product.rating}</span>
        </div>
        <button class="add-cart-btn" type="button" data-id="${product.id}">Ajouter au panier</button>
      </div>
    `;

    const image = card.querySelector("img");
    image.addEventListener("error", () => {
      image.parentElement.innerHTML = `<div class="image-fallback">${product.name}</div>`;
    });

    productsGrid.appendChild(card);
  });
}

function filterProducts() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  const filteredProducts = products.filter((product) => {
    const matchCategory = activeCategory === "all" || product.category === activeCategory;
    const matchSearch = product.name.toLowerCase().includes(searchTerm);
    return matchCategory && matchSearch;
  });

  renderProducts(filteredProducts);
}

function addToCart(productId) {
  const product = products.find((item) => item.id === productId);
  const existingItem = cart.find((item) => item.id === productId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else if (product) {
    cart.push({ ...product, quantity: 1 });
  }

  renderCart();
  openCart();
}

function updateQuantity(productId, action) {
  const item = cart.find((product) => product.id === productId);
  if (!item) return;

  if (action === "increase") {
    item.quantity += 1;
  }

  if (action === "decrease") {
    item.quantity -= 1;
  }

  if (item.quantity <= 0) {
    removeFromCart(productId);
  } else {
    renderCart();
  }
}

function removeFromCart(productId) {
  cart = cart.filter((item) => item.id !== productId);
  renderCart();
}

function renderCart() {
  cartItems.innerHTML = "";

  if (cart.length === 0) {
    cartItems.innerHTML = `<p class="cart-empty">Votre panier est vide.</p>`;
  }

  cart.forEach((item) => {
    const cartItem = document.createElement("article");
    cartItem.className = "cart-item";
    cartItem.innerHTML = `
      <img src="${item.image}" alt="${item.name}" loading="lazy">
      <div>
        <h3>${item.name}</h3>
        <p>${formatPrice(item.price)}</p>
        <div class="quantity-row">
          <div class="quantity-controls" aria-label="Quantité">
            <button type="button" data-action="decrease" data-id="${item.id}" aria-label="Diminuer la quantité">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-action="increase" data-id="${item.id}" aria-label="Augmenter la quantité">+</button>
          </div>
          <button class="remove-btn" type="button" data-action="remove" data-id="${item.id}">Supprimer</button>
        </div>
      </div>
    `;

    const image = cartItem.querySelector("img");
    image.addEventListener("error", () => {
      image.style.display = "none";
    });

    cartItems.appendChild(cartItem);
  });

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);

  cartTotal.textContent = formatPrice(total);
  cartCount.textContent = quantity;
}

function openCart() {
  cartPanel.classList.add("open");
  overlay.classList.add("show");
}

function closeCart() {
  cartPanel.classList.remove("open");
  overlay.classList.remove("show");
}

productsGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".add-cart-btn");
  if (!button) return;

  addToCart(Number(button.dataset.id));
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeCategory = button.dataset.category;
    filterProducts();
  });
});

searchInput.addEventListener("input", filterProducts);

cartItems.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const productId = Number(button.dataset.id);
  const action = button.dataset.action;

  if (action === "remove") {
    removeFromCart(productId);
  } else {
    updateQuantity(productId, action);
  }
});

cartToggle.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);

mobileMenuBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
});

navLinks.addEventListener("click", (event) => {
  if (event.target.matches("a")) {
    navLinks.classList.remove("open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
  }
});

renderCart();
loadProducts();
