async function loadCategories() {
  const container = document.getElementById("categories");
  if (!container) return;

  // Kategori cadangan agar langsung tampil
  categories = [
    { name: "Makanan", icon: "🍱" },
    { name: "Minuman", icon: "🧋" },
    { name: "Fashion", icon: "👕" },
    { name: "Elektronik", icon: "📱" },
    { name: "Sembako", icon: "🛒" },
    { name: "Furniture", icon: "🪑" },
    { name: "Jasa", icon: "🧰" },
    { name: "Kecantikan", icon: "💄" },
    { name: "Otomotif", icon: "🏍️" },
    { name: "Pertanian", icon: "🌱" },
    { name: "Lainnya", icon: "📦" }
  ];

  renderCategories();

  // Coba ambil kategori terbaru dari server
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(
      API + "/categories",
      {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      }
    );

    clearTimeout(timeout);

    if (!response.ok) throw new Error("API gagal");

    const result = await response.json();

    if (result.success && Array.isArray(result.data)) {
      categories = result.data;
      renderCategories();
    }
  } catch (error) {
    console.log("Menggunakan kategori cadangan:", error);
  }
}
