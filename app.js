(() => {
  "use strict";

  const API = "https://sangatta-mart-api.nokoiproject.workers.dev/api";

  const $ = (id) => document.getElementById(id);

  let categories = [];
  let products = [];
  let activeCategory = "Semua";
  let cart = [];

  // Penyimpanan lokal yang aman
  try {
    const savedCart = JSON.parse(
      localStorage.getItem("sm-cart") || "[]"
    );

    cart = Array.isArray(savedCart) ? savedCart : [];
  } catch (error) {
    cart = [];
    localStorage.removeItem("sm-cart");
  }

  const money = (value) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);

  const safe = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  function toast(message) {
    const element = $("toast");
    if (!element) return;

    element.textContent = message;
    element.classList.remove("hidden");

    setTimeout(() => {
      element.classList.add("hidden");
    }, 2800);
  }

  function show(id) {
    $(id)?.classList.remove("hidden");
  }

  function hide(id) {
    $(id)?.classList.add("hidden");
  }

  // Permintaan API publik: GET saja
  async function request(path) {
    let response;

    try {
      response = await fetch(API + path, {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store"
      });
    } catch (error) {
      throw new Error(
        "Tidak dapat terhubung ke API. Periksa koneksi internet."
      );
    }

    let result;

    try {
      result = await response.json();
    } catch (error) {
      throw new Error("Respons API bukan JSON yang valid.");
    }

    if (!response.ok || result.success === false) {
      throw new Error(
        result.message || "Permintaan gagal: " + response.status
      );
    }

    return result;
  }

  // Memuat kategori
  async function loadCategories() {
    const container = $("categories");

    container.innerHTML =
      '<p class="muted">Memuat kategori...</p>';

    try {
      const result = await request("/categories");

      categories = Array.isArray(result.data)
        ? result.data
        : [];

      renderCategories();

    } catch (error) {
      container.innerHTML =
        '<p class="message">Gagal memuat kategori: ' +
        safe(error.message) +
        "</p>";
    }
  }

  // Memuat produk
  async function loadProducts() {
    const container = $("productGrid");

    container.innerHTML =
      '<p class="muted">Memuat produk...</p>';

    try {
      const result = await request("/products");

      products = Array.isArray(result.data)
        ? result.data
        : [];

      renderProducts();

    } catch (error) {
      container.innerHTML =
        '<p class="message">Gagal memuat produk: ' +
        safe(error.message) +
        "</p>";

      $("emptyProducts")?.classList.add("hidden");
    }
  }

  // Memuat katalog secara terpisah
  async function loadCatalog() {
    await Promise.all([
      loadCategories(),
      loadProducts()
    ]);
  }

  // Menampilkan kategori
  function renderCategories() {
    const container = $("categories");

    const names = [
      "Semua",
      ...categories
        .map((item) => item.name)
        .filter(Boolean)
    ];

    container.innerHTML = names.map((name) => `
      <button
        class="category-chip ${
          name === activeCategory ? "active" : ""
        }"
        data-category="${safe(name)}"
        type="button">
        ${safe(name)}
      </button>
    `).join("");

    container.querySelectorAll("[data-category]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          activeCategory = button.dataset.category;

          renderCategories();
          renderProducts();
        });
      });
  }

  // Menampilkan produk
  function renderProducts() {
    const container = $("productGrid");
    const search = $("searchInput").value
      .trim()
      .toLowerCase();

    const sort = $("sortSelect").value;

    let list = products.filter((product) => {
      const categoryMatch =
        activeCategory === "Semua" ||
        product.category_name === activeCategory ||
        product.category === activeCategory;

      const searchText = [
        product.name,
        product.shop_name,
        product.description
      ].join(" ").toLowerCase();

      return categoryMatch &&
        searchText.includes(search);
    });

    if (sort === "low") {
      list.sort((a, b) =>
        Number(a.price) - Number(b.price)
      );
    }

    if (sort === "high") {
      list.sort((a, b) =>
        Number(b.price) - Number(a.price)
      );
    }

    container.innerHTML = list.map((product) => {
      const image = product.image_url
        ? `<img
             src="${safe(product.image_url)}"
             alt="${safe(product.name)}"
             loading="lazy"
             onerror="this.remove()">`
        : "🛍️";

      return `
        <article class="product-card">
          <div class="product-image">
            ${image}
          </div>

          <div class="product-info">
            <h3>${safe(product.name)}</h3>

            <p>${safe(
              product.shop_name || "UMKM Sangatta"
            )}</p>

            <p>${safe(
              product.area || "Sangatta"
            )}</p>

            <div class="price">
              ${money(product.price)}
            </div>

            <p>Stok: ${Number(product.stock) || 0}</p>

            <button
              class="small-btn"
              data-add="${safe(product.id)}"
              type="button"
              ${Number(product.stock) <= 0 ? "disabled" : ""}>
              Tambah ke keranjang
            </button>
          </div>
        </article>
      `;
    }).join("");

    $("emptyProducts").classList.toggle(
      "hidden",
      list.length > 0
    );

    container.querySelectorAll("[data-add]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          addCart(button.dataset.add);
        });
      });
  }

  // Keranjang
  function saveCart() {
    localStorage.setItem(
      "sm-cart",
      JSON.stringify(cart)
    );

    $("cartCount").textContent = cart.reduce(
      (total, item) => total + item.qty,
      0
    );
  }

  function addCart(id) {
    const product = products.find(
      (item) => String(item.id) === String(id)
    );

    if (!product) return;

    const existing = cart.find(
      (item) => String(item.id) === String(id)
    );

    if (existing) {
      existing.qty++;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: Number(product.price) || 0,
        qty: 1,
        whatsapp: product.whatsapp || "",
        shop_name: product.shop_name || ""
      });
    }

    saveCart();
    toast("Produk ditambahkan ke keranjang.");
  }

  function renderCart() {
    $("cartItems").innerHTML = cart.length
      ? cart.map((item, index) => `
          <div class="cart-line">
            <span>
              ${safe(item.name)} × ${item.qty}
              <br>
              <b>${money(item.price * item.qty)}</b>
            </span>

            <button
              type="button"
              data-remove="${index}">
              Hapus
            </button>
          </div>
        `).join("")
      : '<p class="muted">Keranjang masih kosong.</p>';

    const total = cart.reduce(
      (sum, item) =>
        sum + item.price * item.qty,
      0
    );

    $("cartTotal").textContent = money(total);

    $("cartItems").querySelectorAll("[data-remove]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          cart.splice(Number(button.dataset.remove), 1);

          saveCart();
          renderCart();
        });
      });
  }

  // Checkout WhatsApp
  function checkout() {
    if (!cart.length) {
      toast("Keranjang masih kosong.");
      return;
    }

    const numbers = [
      ...new Set(
        cart.map((item) =>
          String(item.whatsapp || "")
            .replace(/\D/g, "")
        ).filter(Boolean)
      )
    ];

    if (numbers.length !== 1) {
      toast(
        "Pesanan harus berasal dari satu toko dengan nomor WhatsApp tersedia."
      );
      return;
    }

    const lines = cart.map((item) =>
      `- ${item.name} x${item.qty}: ${
        money(item.price * item.qty)
      }`
    ).join("\n");

    const total = cart.reduce(
      (sum, item) =>
        sum + item.price * item.qty,
      0
    );

    const message = encodeURIComponent(
      `Halo, saya ingin memesan:\n${lines}\n\nTotal: ${money(total)}`
    );

    window.open(
      "https://wa.me/" + numbers[0] +
      "?text=" + message,
      "_blank",
      "noopener"
    );
  }

  // Tab login dan pendaftaran
  let authMode = "login";

  function updateAuthMode() {
    const register = authMode === "register";

    $("authTitle").textContent = register
      ? "Buat akun Sangatta Mart"
      : "Masuk ke akun";

    $("nameLabel").classList.toggle(
      "hidden",
      !register
    );

    $("authName").required = register;

    $("authSubmit").textContent = register
      ? "Daftar"
      : "Masuk";

    $("loginTab").classList.toggle(
      "active",
      !register
    );

    $("registerTab").classList.toggle(
      "active",
      register
    );
  }

  $("loginTab").onclick = () => {
    authMode = "login";
    updateAuthMode();
  };

  $("registerTab").onclick = () => {
    authMode = "register";
    updateAuthMode();
  };

  // API akun belum tersedia di Worker aktif
  $("accountBtn").onclick = () => {
    show("authModal");

    $("authMessage").textContent =
      "Fitur akun belum aktif pada server. Login dan pendaftaran memerlukan pembaruan API.";
  };

  $("authForm").addEventListener("submit", (event) => {
    event.preventDefault();

    $("authMessage").textContent =
      "Login dan pendaftaran belum tersedia pada API yang sedang aktif.";
  });

  // API penjual belum tersedia di Worker aktif
  $("sellerBtn").onclick = () => {
    show("sellerModal");

    $("sellerMessage").textContent =
      "Pengajuan toko belum tersedia pada API yang sedang aktif.";
  };

  $("sellerForm").addEventListener("submit", (event) => {
    event.preventDefault();

    $("sellerMessage").textContent =
      "Pengajuan toko belum dapat dikirim karena endpoint server belum tersedia.";
  });

  // Tombol keranjang
  $("cartBtn").onclick = () => {
    renderCart();
    show("cartModal");
  };

  $("checkoutBtn").onclick = checkout;

  // Pencarian dan pengurutan
  $("searchBtn").onclick = renderProducts;

  $("searchInput").addEventListener(
    "input",
    renderProducts
  );

  $("sortSelect").onchange = renderProducts;

  // Tombol tutup modal
  document.querySelectorAll("[data-close]")
    .forEach((button) => {
      button.onclick = () => {
        hide(button.dataset.close);
      };
    });

  document.querySelectorAll(".overlay")
    .forEach((overlay) => {
      overlay.addEventListener("click", (event) => {
        if (event.target === overlay) {
          hide(overlay.id);
        }
      });
    });

  // Jalankan aplikasi
  saveCart();

  loadCatalog();

  // Service Worker
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .catch((error) => {
          console.warn(
            "Service Worker gagal didaftarkan:",
            error
          );
        });
    });
  }

})();
        
