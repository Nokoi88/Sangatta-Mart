
const API = "https://sangatta-mart-api.nokoiproject.workers.dev";

let products = [];
let cats = [["Semua", "✨"]];
let active = "Semua";
let cart = JSON.parse(localStorage.getItem("sm-cart") || "{}");

const rupiah = n => "Rp" + Number(n).toLocaleString("id-ID");
const $ = id => document.getElementById(id);

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Mengambil kategori dan produk dari database D1
async function loadData() {
  try {
    const [catRes, productRes] = await Promise.all([
      fetch(API + "/api/categories"),
      fetch(API + "/api/products")
    ]);

    if (!catRes.ok || !productRes.ok) {
      throw new Error("Server API tidak merespons dengan benar");
    }

    const catData = await catRes.json();
    const productData = await productRes.json();

    if (!catData.success || !productData.success) {
      throw new Error("Data API tidak valid");
    }

    cats = [
      ["Semua", "✨"],
      ...catData.data.map(c => [c.name, c.icon || "📦"])
    ];

    products = productData.data.map(p => ({
      id: Number(p.id),
      name: p.name,
      shop: p.shop_name || "Toko Sangatta",
      category: p.category || "Lainnya",
      price: Number(p.price),
      emoji: "📦",
      area: "Sangatta",
      desc: p.description || "Produk UMKM Sangatta",
      wa: ""
    }));

    // Hapus produk lama dari keranjang jika sudah tidak tersedia
    cart = Object.fromEntries(
      Object.entries(cart).filter(([id]) =>
        products.some(p => p.id === Number(id))
      )
    );

    save();
    return true;

  } catch (error) {
    console.error("Gagal mengambil data:", error);
    alert("Gagal terhubung ke server Sangatta Mart. Periksa koneksi internet.");
    return false;
  }
}

function renderCats() {
  $("categories").innerHTML = cats.map(([c, e]) =>
    `<button class="cat ${active === c ? "active" : ""}" data-cat="${escapeHTML(c)}">
      <span class="emoji">${escapeHTML(e)}</span>
      <b>${escapeHTML(c)}</b>
    </button>`
  ).join("");

  document.querySelectorAll("[data-cat]").forEach(b => {
    b.onclick = () => {
      active = b.dataset.cat;
      renderCats();
      renderProducts();
    };
  });
}

function renderProducts() {
  const q = $("search").value.toLowerCase();

  let list = products.filter(p =>
    (active === "Semua" || p.category === active) &&
    [p.name, p.shop, p.category, p.area]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );

  const sort = $("sort").value;

  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));

  $("resultInfo").textContent = list.length + " produk ditemukan";
  $("empty").classList.toggle("hidden", list.length > 0);

  $("productGrid").innerHTML = list.map(p => `
    <article class="product">
      <div class="photo">
        <small>${escapeHTML(p.category)}</small>
        ${p.emoji}
      </div>
      <div class="pbody">
        <span class="shop">${escapeHTML(p.shop)}</span>
        <h3>${escapeHTML(p.name)}</h3>
        <div class="price">${rupiah(p.price)}</div>
        <div class="meta">
          <span>📍 ${escapeHTML(p.area)}</span>
          <span>★ Baru</span>
        </div>
        <button class="add" data-add="${p.id}">+ Keranjang</button>
        <button class="add" style="margin-top:6px;background:white"
          data-detail="${p.id}">Lihat detail</button>
      </div>
    </article>
  `).join("");

  document.querySelectorAll("[data-add]").forEach(b => {
    b.onclick = () => add(Number(b.dataset.add));
  });

  document.querySelectorAll("[data-detail]").forEach(b => {
    b.onclick = () => detail(Number(b.dataset.detail));
  });
}

function save() {
  localStorage.setItem("sm-cart", JSON.stringify(cart));

  $("cartCount").textContent = Object.values(cart)
    .reduce((a, b) => a + b, 0);
}

function add(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  cart[id] = (cart[id] || 0) + 1;
  save();
  renderCart();

  $("cartOpen").animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.12)" },
      { transform: "scale(1)" }
    ],
    { duration: 250 }
  );
}

function renderCart() {
  const entries = Object.entries(cart).filter(([id, n]) =>
    Number(n) > 0 && products.some(p => p.id === Number(id))
  );

  $("cartItems").innerHTML = entries.length
    ? entries.map(([id, n]) => {
        const p = products.find(x => x.id === Number(id));

        return `
          <div class="cartrow">
            <div class="cartemoji">${p.emoji}</div>
            <div>
              <b>${escapeHTML(p.name)}</b>
              <small>${rupiah(p.price)} · ${escapeHTML(p.shop)}</small>
            </div>
            <div class="qty">
              <button data-dec="${id}">−</button>
              ${n}
              <button data-inc="${id}">+</button>
            </div>
          </div>
        `;
      }).join("")
    : "<p style='color:#888;text-align:center;padding:35px 0'>Keranjang masih kosong.</p>";

  const total = entries.reduce((sum, [id, n]) => {
    const p = products.find(x => x.id === Number(id));
    return sum + p.price * Number(n);
  }, 0);

  $("cartTotal").textContent = rupiah(total);

  document.querySelectorAll("[data-dec]").forEach(b => {
    b.onclick = () => {
      const id = b.dataset.dec;
      cart[id]--;

      if (cart[id] <= 0) delete cart[id];

      save();
      renderCart();
    };
  });

  document.querySelectorAll("[data-inc]").forEach(b => {
    b.onclick = () => {
      const id = b.dataset.inc;
      cart[id]++;
      save();
      renderCart();
    };
  });
}

function drawer(open) {
  $("overlay").classList.toggle("hidden", !open);
  $("cartDrawer").classList.toggle("hidden", !open);

  if (open) renderCart();
}

function detail(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;

  $("productDetail").innerHTML = `
    <div class="detailemoji">${p.emoji}</div>
    <p class="eyebrow">${escapeHTML(p.category)} · ${escapeHTML(p.area)}</p>
    <h2>${escapeHTML(p.name)}</h2>
    <p class="detailprice">${rupiah(p.price)}</p>
    <p><b>${escapeHTML(p.shop)}</b></p>
    <p class="detaildesc">${escapeHTML(p.desc)}</p>
    <button class="primary full" id="detailAdd">
      Tambah ke keranjang
    </button>
  `;

  $("productDialog").showModal();

  $("detailAdd").onclick = () => {
    add(id);
    $("productDialog").close();
  };
}

// Pencarian dan pengurutan
$("search").oninput = renderProducts;
$("sort").onchange = renderProducts;

$("clearSearch").onclick = () => {
  $("search").value = "";
  active = "Semua";
  renderCats();
  renderProducts();
};

// Keranjang
$("cartOpen").onclick = () => drawer(true);
$("overlay").onclick = () => drawer(false);

document.querySelectorAll("[data-close]").forEach(b => {
  b.onclick = () => drawer(false);
});

document.querySelectorAll("[data-dialog-close]").forEach(b => {
  b.onclick = () => b.closest("dialog").close();
});

// Checkout sementara
$("checkout").onclick = () => {
  const rows = Object.entries(cart).filter(([id, n]) =>
    Number(n) > 0 && products.some(p => p.id === Number(id))
  );

  if (!rows.length) {
    alert("Keranjang masih kosong.");
    return;
  }

  const shops = [
    ...new Set(rows.map(([id]) =>
      products.find(p => p.id === Number(id)).shop
    ))
  ];

  alert(
    "Checkout online belum diaktifkan. " +
    "Produk dari toko: " + shops.join(", ") +
    ". Fitur transaksi akan disambungkan pada tahap berikutnya."
  );
};

// Pendaftaran penjual sementara
$("sellerOpen").onclick = () =>
  $("sellerDialog").showModal();

$("sellerForm").onsubmit = e => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(e.target));

  const arr = JSON.parse(
    localStorage.getItem("sm-sellers") || "[]"
  );

  arr.push({
    ...data,
    createdAt: new Date().toISOString()
  });

  localStorage.setItem("sm-sellers", JSON.stringify(arr));

  $("sellerMsg").textContent =
    "Pendaftaran demo tersimpan di perangkat ini. " +
    "Pendaftaran online akan diaktifkan setelah backend penjual selesai.";

  e.target.reset();
};

// Jalankan website setelah mengambil data dari API
async function startApp() {
  const success = await loadData();

  renderCats();
  renderProducts();
  save();
  renderCart();

  if (!success) {
    $("resultInfo").textContent = "Gagal memuat produk";
  }
}

startApp();

// Service worker untuk PWA
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.error("Service worker gagal:", error);
    });
  });
}
