/* ==========================================================================
   API — couche d'accès aux données (DummyJSON)
   Toutes les données produits proviennent exclusivement de cette API.
   ========================================================================== */

const API_BASE = "https://dummyjson.com";

/**
 * Catégories réelles DummyJSON utilisées pour composer le catalogue beauté.
 * "beauty" regroupe le maquillage, "skin-care" les soins et "fragrances" les parfums.
 */
const SOURCE_CATEGORIES = ["beauty", "fragrances", "skin-care"];

/**
 * Mots-clés (tags/titre) permettant de ranger un produit DummyJSON dans une
 * catégorie boutique. Un même produit peut matcher "Beauty" (catégorie mère).
 */
const SHOP_CATEGORY_RULES = {
  makeup: ["mascara", "eyeshadow", "lipstick", "nail polish", "face powder", "beauty"],
  "skin-care": ["skin", "lotion", "body wash", "soap", "cream"],
  fragrances: ["fragrances", "perfume", "cologne"],
  "hair-care": ["hair", "shampoo", "conditioner"],
};

let productsCache = null;

/**
 * Détermine la ou les catégories boutique d'un produit à partir de ses tags.
 * Chaque produit "beauty" reste aussi accessible depuis le filtre "Beauty" (all).
 */
function resolveShopCategories(product) {
  const haystack = [product.category, ...(product.tags || []), product.title]
    .join(" ")
    .toLowerCase();

  const matches = Object.entries(SHOP_CATEGORY_RULES)
    .filter(([, keywords]) => keywords.some((word) => haystack.includes(word)))
    .map(([shopCategory]) => shopCategory);

  return matches.length ? matches : [product.category];
}

/**
 * Charge et normalise le catalogue complet (beauty + fragrances + skin-care).
 * Résultat mis en cache pour éviter des appels réseau redondants.
 */
async function fetchBeautyCatalog() {
  if (productsCache) return productsCache;

  const responses = await Promise.all(
    SOURCE_CATEGORIES.map((category) =>
      fetch(`${API_BASE}/products/category/${category}?limit=0`).then((res) => {
        if (!res.ok) throw new Error(`Échec de chargement de la catégorie ${category}`);
        return res.json();
      })
    )
  );

  const rawProducts = responses.flatMap((response) => response.products);

  productsCache = rawProducts.map((product) => ({
    id: product.id,
    title: product.title,
    description: product.description,
    price: product.price,
    discountPercentage: product.discountPercentage,
    rating: product.rating,
    stock: product.stock,
    brand: product.brand || product.category,
    apiCategory: product.category,
    shopCategories: resolveShopCategories(product),
    thumbnail: product.thumbnail,
    images: product.images && product.images.length ? product.images : [product.thumbnail],
    createdAt: product.meta ? product.meta.createdAt : null,
  }));

  return productsCache;
}

/** Recherche live côté client sur le catalogue déjà chargé. */
function searchCatalog(products, term) {
  const query = term.trim().toLowerCase();
  if (!query) return products;

  return products.filter((product) =>
    [product.title, product.brand, product.apiCategory].join(" ").toLowerCase().includes(query)
  );
}
