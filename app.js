async function loadCatalog() {
  $("categories").innerHTML = '<p class="muted">Memuat kategori...</p>';
  $("productGrid").innerHTML = '<p class="muted">Memuat produk...</p>';

  try {
    const c = await request("/categories");
    categories = c.data || [];
    renderCategories();
  } catch (e) {
    $("categories").innerHTML =
      '<p class="message">Gagal memuat kategori: ' +
      String(e.message) + '</p>';
  }

  try {
    const p = await request("/products");
    products = p.data || [];
    renderProducts();
  } catch (e) {
    $("productGrid").innerHTML =
      '<p class="message">Gagal memuat produk: ' +
      String(e.message) + '</p>';
    $("emptyProducts").classList.add("hidden");
  }
}
