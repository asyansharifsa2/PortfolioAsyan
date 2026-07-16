export async function loadComponent(container, url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    container.innerHTML = await res.text();
  } catch (error) {
    console.error(`Gagal memuat komponen dari ${url}:`, error);
  }
}
