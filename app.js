(() => {
  "use strict";

  const API = "https://sangatta-mart-api.nokoiproject.workers.dev/api";
  const $ = (id) => document.getElementById(id);

  let token = localStorage.getItem("sm-token") || "";
  let currentUser = null;
  let categories = [];
  let products = [];
  let activeCategory = "Semua";
  let cart = JSON.parse(localStorage.getItem("sm-cart") || "[]");
  let authMode = "login";

  const money = n => new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(n) || 0);

  const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    setTimeout(() => el.classList.add("hidden"), 2800);
  }

  function show(id) {
    $(id).classList.remove("hidden");
  }

  function hide(id) {
    $(id).classList.add("hidden");
  }

  async function request(path, options = {}) {
    const headers = { ...(options.headers || {}) };

    if (options.body !== undefined && options.body !== null) {
      headers["Content-Type"] = "application/json";
    }

    // Token hanya dikirim ke endpoint yang memerlukan autentikasi.
    const publicEndpoints = ["/categories", "/products"];

    if (token && !publicEndpoints.includes(path)) {
      headers.Authorization = "Bearer " + token;
    }

    let response;

    try {
      response = await fetch(API + path, {
        ...options,
        headers
      });
    } catch (e) {
      throw new Error(
        "Tidak dapat terhubung ke server. Periksa koneksi internet."
      );
    }

    let data = {};

    try {
      data = await response.json();
    } catch {}

    if (!response.ok || data.success === false) {
      throw new Error(
        data.message || "Permintaan gagal (" + response.status + ")."
      );
    }

    return data;
  }

  function setToken(value) {
    token = value || "";

    if (token) {
      localStorage.setItem("sm-token", token);
    } else {
      localStorage.removeItem("sm-token");
    }
  }

  async function loadAccount() {
    if (!token) {
      currentUser = null;
      updateAccountButton();
      return;
    }

    try {
      const d = await request("/me");
      currentUser = d.user || d.data || null;
    } catch (e) {
      setToken("");
      currentUser = null;
    }

    updateAccountButton();
  }

  function updateAccountButton() {
    $("accountBtn").textContent = currentUser
      ? (currentUser.name || "Akun") + " · Keluar"
      : "Masuk / Daftar";
  }

  async function loadCatalog() {
    $("categories").innerHTML =
      '<p class="muted">Memuat kategori...</p>';

    $("productGrid").innerHTML =
      '<p class="muted">Memuat produk...</p>';

    try {
      const c = await request("/categories");
      categories = c.data || [];
      renderCategories();
    } catch (e) {
      $("categories").innerHTML =
        '<p class="message">Gagal memuat kategori: ' +
        safe(e.message) + '</p>';
    }

    try {
      const p = await request("/products");
      products = p.data || [];
      renderProducts();
    } catch (e) {
      $("productGrid").innerHTML =
        '<p class="message">Gagal memuat produk: ' +
        safe(e.message) + '</p>';

      $("emptyProducts").classList.add("hidden");
    }
  }

  function renderCategories() {
    const names = [
      "Semua",
      ...categories.map(x => x.name).filter(Boolean)
    ];

    $("categories").innerHTML = names.map(n =>
      `<button class="category-chip ${
        n === activeCategory ? "active" : ""
      }" data-category="${safe(n)}">${safe(n)}</button>`
    ).join("");

    $("categories").querySelectorAll("button").forEach(b => {
      b.addEventListener("click", () => {
        activeCategory = b.dataset.category;
        renderCategories();
        renderProducts();
      });
    });
  }

  function renderProducts() {
    const q = $("searchInput").value.trim().toLowerCase();
    const sort = $("sortSelect").value;

    let list = products.filter(p =>
      (
        activeCategory === "Semua" ||
        p.category_name === activeCategory ||
        p.category === activeCategory
      ) &&
      (
        `${p.name || ""} ${p.shop_name || ""} ${p.description || ""}`
      ).toLowerCase().includes(q)
    );

    if (sort === "low") {
      list.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      list.sort((a, b) => b.price - a.price);
    }

    $("productGrid").innerHTML = list.map(p => `
      <article class="product-card">
        <div class="product-image">
          ${
            p.image_url
              ? `<img src="${safe(p.image_url)}"
                  alt="${safe(p.name)}"
                  loading="lazy"
                  onerror="this.remove()">`
              : "🛍️"
          }
        </div>
        <div class="product-info">
          <h3>${safe(p.name)}</h3>
          <p>${safe(p.shop_name || "UMKM Sangatta")}</p>
          <p>${safe(p.area || "Sangatta")}</p>
          <div class="price">${money(p.price)}</div>
          <p>Stok: ${Number(p.stock) || 0}</p>
          <button class="small-btn"
            data-add="${safe(p.id)}"
            ${Number(p.stock) <= 0 ? "disabled" : ""}>
            Tambah ke keranjang
          </button>
        </div>
      </article>
    `).join("");

    $("emptyProducts").classList.toggle("hidden", list.length > 0);

    $("productGrid").querySelectorAll("[data-add]").forEach(b => {
      b.addEventListener("click", () => addCart(b.dataset.add));
    });
  }

  function saveCart() {
    localStorage.setItem("sm-cart", JSON.stringify(cart));

    $("cartCount").textContent = cart.reduce(
      (n, x) => n + x.qty, 0
    );
  }

  function addCart(id) {
    const p = products.find(x => String(x.id) === String(id));
    if (!p) return;

    const row = cart.find(x => String(x.id) === String(id));

    if (row) {
      row.qty++;
    } else {
      cart.push({
        id: p.id,
        name: p.name,
        price: p.price,
        qty: 1,
        whatsapp: p.whatsapp || "",
        shop_name: p.shop_name || ""
      });
    }

    saveCart();
    toast("Produk ditambahkan ke keranjang.");
  }

  function renderCart() {
    $("cartItems").innerHTML = cart.length
      ? cart.map((x, i) => `
          <div class="cart-line">
            <span>${safe(x.name)} × ${x.qty}<br>
              <b>${money(x.price * x.qty)}</b>
            </span>
            <button data-remove="${i}">Hapus</button>
          </div>
        `).join("")
      : '<p class="muted">Keranjang masih kosong.</p>';

    $("cartTotal").textContent = money(
      cart.reduce((n, x) => n + x.price * x.qty, 0)
    );

    $("cartItems").querySelectorAll("[data-remove]").forEach(b => {
      b.addEventListener("click", () => {
        cart.splice(Number(b.dataset.remove), 1);
        saveCart();
        renderCart();
      });
    });
  }

  function openAuth(mode = "login") {
    authMode = mode;
    updateAuthMode();
    show("authModal");
    $("authMessage").textContent = "";
  }

  function updateAuthMode() {
    const reg = authMode === "register";

    $("authTitle").textContent = reg
      ? "Buat akun Sangatta Mart"
      : "Masuk ke akun";

    $("nameLabel").classList.toggle("hidden", !reg);
    $("authName").required = reg;

    $("authPassword").autocomplete = reg
      ? "new-password"
      : "current-password";

    $("authSubmit").textContent = reg ? "Daftar" : "Masuk";

    $("loginTab").classList.toggle("active", !reg);
    $("registerTab").classList.toggle("active", reg);
  }

  $("loginTab").onclick = () => {
    authMode = "login";
    updateAuthMode();
  };

  $("registerTab").onclick = () => {
    authMode = "register";
    updateAuthMode();
  };

  $("authForm").addEventListener("submit", async e => {
    e.preventDefault();

    const msg = $("authMessage");
    msg.textContent = "Memproses…";

    const body = authMode === "register"
      ? {
          name: $("authName").value.trim(),
          phone: $("authPhone").value.trim(),
          password: $("authPassword").value
        }
      : {
          phone: $("authPhone").value.trim(),
          password: $("authPassword").value
        };

    try {
      const d = await request(
        authMode === "register" ? "/register" : "/login",
        {
          method: "POST",
          body: JSON.stringify(body)
        }
      );

      setToken(d.token);
      currentUser = d.user || null;

      await loadAccount();

      hide("authModal");
      $("authForm").reset();

      toast(
        authMode === "register"
          ? "Pendaftaran berhasil."
          : "Berhasil masuk."
      );
    } catch (err) {
      msg.textContent = err.message;
    }
  });

  $("accountBtn").onclick = async () => {
    if (currentUser) {
      try {
        await request("/logout", {
          method: "POST",
          body: "{}"
        });
      } catch {}

      setToken("");
      currentUser = null;
      updateAccountButton();
      toast("Kamu sudah keluar.");
    } else {
      openAuth("login");
    }
  };

  $("sellerBtn").onclick = () => {
    if (!currentUser) {
      openAuth("login");
      toast("Masuk atau daftar akun terlebih dahulu.");
      return;
    }

    show("sellerModal");
  };

  $("sellerForm").addEventListener("submit", async e => {
    e.preventDefault();

    $("sellerMessage").textContent = "Mengirim pengajuan…";

    const body = {
      name: $("shopName").value.trim(),
      description: $("shopDescription").value.trim(),
      address: $("shopAddress").value.trim(),
      area: $("shopArea").value.trim(),
      whatsapp: $("shopWhatsapp").value.trim()
    };

    try {
      await request("/shops/apply", {
        method: "POST",
        body: JSON.stringify(body)
      });

      $("sellerMessage").textContent =
        "Pengajuan toko berhasil dikirim dan menunggu persetujuan admin.";

      $("sellerForm").reset();
    } catch (err) {
      $("sellerMessage").textContent = err.message;
    }
  });

  $("cartBtn").onclick = () => {
    renderCart();
    show("cartModal");
  };

  $("checkoutBtn").onclick = () => {
    if (!cart.length) {
      toast("Keranjang masih kosong.");
      return;
    }

    const numbers = [
      ...new Set(
        cart.map(x =>
          String(x.whatsapp || "").replace(/\D/g, "")
        ).filter(Boolean)
      )
    ];

    if (numbers.length !== 1) {
      toast(
        "Produk harus berasal dari satu toko dengan nomor WhatsApp yang tersedia."
      );
      return;
    }

    const lines = cart.map(x =>
      `- ${x.name} x${x.qty}: ${money(x.price * x.qty)}`
    ).join("\n");

    const total = cart.reduce(
      (n, x) => n + x.price * x.qty, 0
    );

    const text = encodeURIComponent(
      `Halo, saya ingin memesan:\n${lines}\n\nTotal: ${money(total)}`
    );

    window.open(
      "https://wa.me/" + numbers[0] + "?text=" + text,
      "_blank",
      "noopener"
    );
  };

  $("searchBtn").onclick = renderProducts;
  $("searchInput").addEventListener("input", renderProducts);
  $("sortSelect").onchange = renderProducts;

  document.querySelectorAll("[data-close]").forEach(b => {
    b.onclick = () => hide(b.dataset.close);
  });

  document.querySelectorAll(".overlay").forEach(o => {
    o.addEventListener("click", e => {
      if (e.target === o) hide(o.id);
    });
  });

  // Muat katalog dan akun secara terpisah.
  saveCart();
  loadCatalog();
  loadAccount();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
               
