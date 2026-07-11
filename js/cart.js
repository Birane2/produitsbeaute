/* ==========================================================================
   CART — panier et favoris, persistés en LocalStorage
   ========================================================================== */

const CART_KEY = "beautylux_cart";
const WISHLIST_KEY = "beautylux_wishlist";

function loadFromStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
}

function saveToStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

const Cart = {
  items: loadFromStorage(CART_KEY),

  persist() {
    saveToStorage(CART_KEY, this.items);
    document.dispatchEvent(new CustomEvent("cart:updated", { detail: this.items }));
  },

  add(product) {
    const existing = this.items.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      this.items.push({
        id: product.id,
        title: product.title,
        price: product.price,
        discountPercentage: product.discountPercentage,
        thumbnail: product.thumbnail,
        quantity: 1,
      });
    }
    this.persist();
  },

  remove(productId) {
    this.items = this.items.filter((item) => item.id !== productId);
    this.persist();
  },

  setQuantity(productId, quantity) {
    const item = this.items.find((entry) => entry.id === productId);
    if (!item) return;

    if (quantity <= 0) {
      this.remove(productId);
      return;
    }

    item.quantity = quantity;
    this.persist();
  },

  clear() {
    this.items = [];
    this.persist();
  },

  getItemPrice(item) {
    const discount = item.discountPercentage || 0;
    return item.price * (1 - discount / 100);
  },

  getTotal() {
    return this.items.reduce((sum, item) => sum + this.getItemPrice(item) * item.quantity, 0);
  },

  getCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },
};

const Wishlist = {
  items: loadFromStorage(WISHLIST_KEY),

  persist() {
    saveToStorage(WISHLIST_KEY, this.items);
    document.dispatchEvent(new CustomEvent("wishlist:updated", { detail: this.items }));
  },

  has(productId) {
    return this.items.includes(productId);
  },

  toggle(productId) {
    if (this.has(productId)) {
      this.items = this.items.filter((id) => id !== productId);
    } else {
      this.items.push(productId);
    }
    this.persist();
    return this.has(productId);
  },
};
