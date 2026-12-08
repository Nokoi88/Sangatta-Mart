function renderCategories() {
  const icons = {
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

  const names = [
    "Semua",
    ...categories.map(item => item.name).filter(Boolean)
  ];

  $("categories").innerHTML = names.map(name => `
    <button
      class="category-chip ${
        name === activeCategory ? "active" : ""
      }"
      data-category="${safe(name)}"
      type="button">
      <span class="category-icon">${icons[name] || "📦"}</span>
      <span>${safe(name)}</span>
    </button>
  `).join("");

  $("categories").querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category;
      renderCategories();
      renderProducts();
    });
  });
}
