/* ==========================================
   SANGATTA MART - FRONTEND APP
   Marketplace UMKM Sangatta
========================================== */

const API = "https://sangatta-mart-api.nokoiproject.workers.dev/api";

const $ = (id) => document.getElementById(id);

let categories = [];
let products = [];
let activeCategory = "Semua";
let searchText = "";
let sortMode = "newest";
let cart = [];

try {
  cart = JSON.parse(localStorage.getItem("sm-cart") || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch {
  cart = [];
}

/* ==========================================
   IKON / LOGO KATEGORI
========================================== */

const categoryIcons = {
  "Semua": "🛍️",
  "Makanan": "🍱",
  "Minuman": "🧋",
  "Fashion": "👕",
  "Elektronik": "📱",
  "Sembako": "🛒",
  "Furniture": "🪑",
  "Jasa": "🧰",
  "Kecantikan": "💄",
  "Otomotif": "🏍️",
  "Pertanian": "🌱",
  "Lainnya": "📦"
};

function getCategoryIcon(category) {
  if (category && category.icon) return category.icon;

  const name = typeof category === "string"
    ? category
    : category?.name || "";

  return categoryIcons[name] || "📦";
}

/* ==========================================
   UTILITAS
========================================== */

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

async function request(path) {
  const response = await fetch(API + path, {
    method: "GET",
    headers: {
      "Accept": "application/json"
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("Server memberikan respons " + response.status);
  }

  return response.json();
}

function showToast(message) {
  const toast = $("toast");

  if (toast) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
      toast.classList.remove("show");
    }, 2500);
  } else {
    alert(message);
  }
}

/* ==========================================
   MEMUAT KATEGORI DAN PRODUK
========================================== */

async function loadCategories() {
  const container = $("categories");
  if (!container) return;

  container.innerHTML = '<p>Memuat kategori...</p>';

  try {
    const result = await request("/categories");
    categories = result.data || [];
    renderCategories();
  } catch (error) {
    container.innerHTML =
      '<p class="muted">Kategori gagal dimuat. Muat ulang halaman.</p>';
    console.error("Kategori:", error);
  }
}

async function loadProducts() {
  const container = $("productGrid");
  if (!container) return;

  container.innerHTML = '<p>Memuat produk...</p>';

  try {
    const result = await request("/products");
    products = result.data || [];
    renderProducts();
  } catch (error) {
    container.innerHTML =
      '<p class="muted">Produk gagal dimuat. Muat ulang halaman.</p>';
    console.error("Produk:", error);
  }
}

async function loadCatalog() {
  await Promise.all([
    loadCategories(),
    loadProducts()
  ]);
}

/* ==========================================
   TAMPILAN KATEGORI
========================================== */

function renderCategories() {
  const container = $("categories");
  if (!container) return;

  const categoryList = [
    { name: "Semua", icon: "🛍️" },
    ...categories
  ];

  container.innerHTML = categoryList.map((category) => {
    const name = typeof category === "string"
      ? category
      : category.name;

    const icon = getCategoryIcon(category);

    return `
      <button
        class="category-chip ${name === activeCategory ? "active" : ""}"
        data-category="${safe(name)}"
        type="button">

        <span class="category-icon">${safe(icon)}</span>
        <span>${safe(name)}</span>

      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderCategories();
      renderProducts();
    });
  });
}

/* ==========================================
   TAMPILAN PRODUK
========================================== */

function renderProducts() {
  const container = $("productGrid");
  if (!container) return;

  let filtered = [...products];

  if (activeCategory !== "Semua") {
    filtered = filtered.filter((product) =>
      product.category === activeCategory
    );
  }

  if (searchText) {
    filtered = filtered.filter((product) => {
      const text = [
        product.name,
        product.shop_name,
        product.category,
        product.description
      ].join(" ").toLowerCase();

      return text.includes(searchText);
    });
  }

  if (sortMode === "cheapest") {
    filtered.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (sortMode === "expensive") {
    filtered.sort((a, b) => Number(b.price) - Number(a.price));
  }

  const resultInfo = $("resultInfo");
  if (resultInfo) {
    resultInfo.textContent = filtered.length + " produk ditemukan";
  }

  const empty = $("emptyProducts");
  if (empty) {
    empty.style.display = filtered.length ? "none" : "block";
  }

  if (!filtered.length) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = filtered.map((product) => {
    const image = product.image_url || product.image || "";

    return `
      <article class="product-card">

        <div class="product-image">
          ${
            image
              ? `<img src="${safe(image)}" alt="${safe(product.name)}" loading="lazy">`
              : `<div class="product-placeholder">📦</div>`
          }
        </div>

        <div class="product-info">
          <p class="product-category">${safe(product.category || "Produk UMKM")}</p>

          <h3>${safe(product.name)}</h3>

          <p class="product-shop">${safe(product.shop_name || "UMKM Sangatta")}</p>

          <strong class="product-price">${rupiah(product.price)}</strong>

          <button
            class="add-cart-btn"
            type="button"
            data-add="${safe(product.id)}">
            + Keranjang
          </button>
        </div>

      </article>
    `;
  }).join("");

  container.querySelectorAll("[data-add]").forEach((button) => {
    button.addEventListener("click", () => {
      addToCart(button.dataset.add);
    });
  });
}

/* ==========================================
   PENCARIAN DAN PENGURUTAN
========================================== */

if ($("searchInput")) {
  $("searchInput").addEventListener("input", (event) => {
    searchText = event.target.value.trim().toLowerCase();
    renderProducts();
  });
}

if ($("searchBtn")) {
  $("searchBtn").addEventListener("click", () => {
    searchText = ($("searchInput")?.value || "").trim().toLowerCase();
    renderProducts();
  });
}

if ($("sortSelect")) {
  $("sortSelect").addEventListener("change", (event) => {
    sortMode = event.target.value;
    renderProducts();
  });
}

/* ==========================================
   KERANJANG BELANJA
========================================== */

function saveCart() {
  localStorage.setItem("sm-cart", JSON.stringify(cart));
  updateCart();
}

function addToCart(id) {
  const product = products.find((item) => String(item.id) === String(id));

  if (!product) return;

  const existing = cart.find((item) => String(item.id) === String(id));

  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price) || 0,
      shop_name: product.shop_name || "",
      qty: 1
    });
  }

  saveCart();
  showToast("Produk ditambahkan ke keranjang");
}

function updateCart() {
  const count = cart.reduce((total, item) => total + item.qty, 0);

  if ($("cartCount")) {
    $("cartCount").textContent = count;
  }

  renderCart();
}

function renderCart() {
  const container = $("cartItems");
  if (!container) return;

  if (!cart.length) {
    container.innerHTML = '<p>Keranjang masih kosong.</p>';
    if ($("cartTotal")) $("cartTotal").textContent = rupiah(0);
    return;
  }

  container.innerHTML = cart.map((item) => `
    <div class="cart-item">
      <div>
        <strong>${safe(item.name)}</strong>
        <p>${rupiah(item.price)} × ${item.qty}</p>
      </div>

      <div class="cart-actions">
        <button type="button" data-minus="${safe(item.id)}">−</button>
        <span>${item.qty}</span>
        <button type="button" data-plus="${safe(item.id)}">+</button>
        <button type="button" data-remove="${safe(item.id)}">Hapus</button>
      </div>
    </div>
  `).join("");

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  if ($("cartTotal")) {
    $("cartTotal").textContent = rupiah(total);
  }

  container.querySelectorAll("[data-minus]").forEach((button) => {
    button.addEventListener("click", () => changeQuantity(button.dataset.minus, -1));
  });

  container.querySelectorAll("[data-plus]").forEach((button) => {
    button.addEventListener("click", () => changeQuantity(button.dataset.plus, 1));
  });

  container.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      cart = cart.filter((item) => String(item.id) !== button.dataset.remove);
      saveCart();
    });
  });
}

function changeQuantity(id, amount) {
  const item = cart.find((product) => String(product.id) === String(id));
  if (!item) return;

  item.qty += amount;

  if (item.qty <= 0) {
    cart = cart.filter((product) => String(product.id) !== String(id));
  }

  saveCart();
}

/* ==========================================
   BUKA DAN TUTUP MODAL
========================================== */

function openModal(id) {
  const modal = $(id);
  if (modal) modal.classList.add("active");
}

function closeModal(id) {
  const modal = $(id);
  if (modal) modal.classList.remove("active");
}

if ($("cartBtn")) {
  $("cartBtn").addEventListener("click", () => openModal("cartModal"));
}

if ($("accountBtn")) {
  $("accountBtn").addEventListener("click", () => openModal("authModal"));
}

if ($("sellerBtn")) {
  $("sellerBtn").addEventListener("click", () => openModal("sellerModal"));
}

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => {
    closeModal(button.dataset.close);
  });
});

/* ==========================================
   LOGIN DAN PENDAFTARAN
========================================== */

if ($("authForm")) {
  $("authForm").addEventListener("submit", (event) => {
    event.preventDefault();

    if ($("authMessage")) {
      $("authMessage").textContent =
        "Fitur akun belum diaktifkan pada API saat ini.";
    }
  });
}

/* ==========================================
   PENDAFTARAN PENJUAL
========================================== */

if ($("sellerForm")) {
  $("sellerForm").addEventListener("submit", (event) => {
    event.preventDefault();

    if ($("sellerMessage")) {
      $("sellerMessage").textContent =
        "Pendaftaran penjual belum diaktifkan pada API saat ini.";
    }
  });
}

/* ==========================================
   CHECKOUT WHATSAPP
========================================== */

if ($("checkoutBtn")) {
  $("checkoutBtn").addEventListener("click", () => {
    if (!cart.length) {
      showToast("Keranjang masih kosong");
      return;
    }

    const total = cart.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    let message = "Halo Sangatta Mart, saya ingin memesan:%0A%0A";

    cart.forEach((item, index) => {
      message += `${index + 1}. ${encodeURIComponent(item.name)} x${item.qty}%0A`;
      message += `   ${encodeURIComponent(rupiah(item.price * item.qty))}%0A`;
    });

    message += `%0ATotal: ${encodeURIComponent(rupiah(total))}`;
    message += "%0A%0AMohon informasi cara pemesanannya.";

    window.open(
      "https://wa.me/?text=" + message,
      "_blank"
    );
  });
}

/* ==========================================
   SERVICE WORKER
========================================== */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch((error) => console.log("Service Worker:", error));
  });
}

/* ==========================================
   MULAI APLIKASI
========================================== */

updateCart();
loadCatalog();
                               
