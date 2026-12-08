/* ODI Toko Online — script.js */

// ====== Akun login ======
const AKUN = { username: "ODI KASE", password: "248111056" };
const KEY = "odiTokoData_v2";
const STOK_MENIPIS = 10;

// ====== Data awal ======
// Foto asli: simpan di folder "foto/" dengan nama produk-1.jpg ... produk-15.jpg
const SEED_PRODUK = [
  { id: 1,  nama: "Laptop Gaming 15.6 inch", kategori: "Komputer",    harga: 12500000, stok: 8 },
  { id: 2,  nama: "Laptop Kerja 14 inch",    kategori: "Komputer",    harga: 7900000,  stok: 12 },
  { id: 3,  nama: "PC Rakitan Office",       kategori: "Komputer",    harga: 5200000,  stok: 9 },
  { id: 4,  nama: "Monitor LED 24 inch",     kategori: "Perangkat",   harga: 1450000,  stok: 20 },
  { id: 5,  nama: "Keyboard Mechanical",     kategori: "Aksesori",    harga: 450000,   stok: 25 },
  { id: 6,  nama: "Mouse Gaming RGB",        kategori: "Aksesori",    harga: 185000,   stok: 40 },
  { id: 7,  nama: "Headset Gaming",          kategori: "Aksesori",    harga: 320000,   stok: 30 },
  { id: 8,  nama: "Webcam Full HD",          kategori: "Aksesori",    harga: 380000,   stok: 7 },
  { id: 9,  nama: "SSD 512GB NVMe",          kategori: "Komponen",    harga: 650000,   stok: 15 },
  { id: 10, nama: "RAM 8GB DDR4",            kategori: "Komponen",    harga: 360000,   stok: 22 },
  { id: 11, nama: "Flashdisk 64GB",          kategori: "Penyimpanan", harga: 85000,    stok: 5 },
  { id: 12, nama: "Printer Multifungsi",     kategori: "Perangkat",   harga: 1750000,  stok: 10 },
  { id: 13, nama: "Router WiFi Dual Band",   kategori: "Jaringan",    harga: 420000,   stok: 18 },
  { id: 14, nama: "Harddisk Eksternal 1TB",  kategori: "Penyimpanan", harga: 850000,   stok: 14 },
  { id: 15, nama: "Power Supply 650W",       kategori: "Komponen",    harga: 720000,   stok: 16 }
];

let db = null;
let keranjang = {};
let halaman = "dashboard";

// ====== Helper ======
const $ = (id) => document.getElementById(id);
const rupiah = (n) => "Rp " + Math.round(n).toLocaleString("id-ID");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tgl = (iso) => new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
const getP = (id) => db.produk.find((p) => p.id == id);
const hariLalu = (n) => new Date(Date.now() - n * 864e5).toISOString();

function fotoFallback(nama) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
    <rect width="100%" height="100%" fill="#ede4ff"/>
    <text x="50%" y="46%" text-anchor="middle" font-family="Arial" font-size="18" fill="#5b21b6">${esc(nama)}</text>
    <text x="50%" y="58%" text-anchor="middle" font-family="Arial" font-size="13" fill="#6b5f85">Letakkan foto asli di folder foto/</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
const imgTag = (p, cls = "") =>
  `<img class="${cls}" src="foto/produk-${p.id}.jpg" alt="${esc(p.nama)}" data-nama="${esc(p.nama)}" loading="lazy">`;

// Foto yang belum ada diganti gambar penanda
document.addEventListener("error", (e) => {
  const t = e.target;
  if (t.tagName === "IMG" && t.dataset.nama && !t.dataset.fb) {
    t.dataset.fb = "1";
    t.src = fotoFallback(t.dataset.nama);
  }
}, true);

// ====== Penyimpanan data ======
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {}
}

function seed() {
  db = {
    produk: SEED_PRODUK.map((p) => ({ ...p })),
    transaksi: [],
    seq: { masuk: 0, keluar: 0 },
    nextProduk: 16
  };
  addTrx("keluar", [{ id: 6, qty: 3, harga: 185000 }, { id: 5, qty: 2, harga: 450000 }], "Penjualan awal", hariLalu(3));
  addTrx("keluar", [{ id: 10, qty: 5, harga: 360000 }], "Penjualan awal", hariLalu(2));
  addTrx("keluar", [{ id: 2, qty: 1, harga: 7900000 }], "Penjualan awal", hariLalu(1));
  addTrx("masuk", [{ id: 9, qty: 20, harga: 520000 }], "Supplier contoh", hariLalu(4));
  addTrx("masuk", [{ id: 11, qty: 30, harga: 60000 }], "Supplier contoh", hariLalu(2));
  save();
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { db = JSON.parse(raw); return; }
  } catch (_) {}
  seed();
}

// ====== Transaksi ======
function addTrx(tipe, items, ket, tanggal) {
  items.forEach((it) => { getP(it.id).stok += tipe === "masuk" ? it.qty : -it.qty; });
  db.seq[tipe]++;
  const t = {
    kode: (tipe === "masuk" ? "IN-" : "OUT-") + String(db.seq[tipe]).padStart(4, "0"),
    tipe,
    tanggal: tanggal || new Date().toISOString(),
    items: items.map((i) => ({ ...i, nama: getP(i.id).nama })),
    total: items.reduce((s, i) => s + i.qty * i.harga, 0),
    ket: ket || ""
  };
  db.transaksi.unshift(t);
  save();
  return t;
}

function batalkanTrx(kode) {
  const i = db.transaksi.findIndex((t) => t.kode === kode);
  if (i < 0) return;
  const t = db.transaksi[i];
  t.items.forEach((it) => {
    const p = getP(it.id);
    if (p) p.stok += t.tipe === "masuk" ? -it.qty : it.qty;
  });
  db.transaksi.splice(i, 1);
  save();
}

const sum = (list) => list.reduce((s, t) => s + t.total, 0);
const trxIni = (tipe) => db.transaksi.filter((t) => t.tipe === tipe);

// ====== Login / Logout ======
function masuk() {
  $("loginPage").classList.add("hidden");
  $("appPage").classList.remove("hidden");
  showPage(halaman);
}

$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if ($("username").value.trim() === AKUN.username && $("password").value === AKUN.password) {
    $("loginError").textContent = "";
    try { sessionStorage.setItem("odiLogin", "1"); } catch (_) {}
    masuk();
  } else {
    $("loginError").textContent = "Username atau password salah. Periksa lagi, lalu coba masuk kembali.";
  }
});

$("logoutBtn").addEventListener("click", () => {
  try { sessionStorage.removeItem("odiLogin"); } catch (_) {}
  keranjang = {};
  updateKeranjang();
  $("appPage").classList.add("hidden");
  $("cartPanel").classList.add("hidden");
  $("loginPage").classList.remove("hidden");
  $("loginForm").reset();
});

// ====== Navigasi ======
const JUDUL = {
  dashboard: "Dashboard", toko: "Toko", produk: "Tabel Produk",
  masuk: "Transaksi Masuk", keluar: "Transaksi Keluar", laporan: "Laporan"
};

function showPage(name) {
  halaman = name;
  document.querySelectorAll(".page").forEach((s) => s.classList.add("hidden"));
  $("page-" + name).classList.remove("hidden");
  document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.page === name));
  $("pageTitle").textContent = JUDUL[name];
  $("sidebar").classList.remove("open");
  window.scrollTo(0, 0);
  ({ dashboard: renderDashboard, toko: renderToko, produk: renderProduk,
     masuk: () => renderTrxPage("masuk"), keluar: () => renderTrxPage("keluar"),
     laporan: renderLaporan })[name]();
}
$("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));

// ====== Tabel transaksi (dipakai beberapa halaman) ======
function trxTable(list, aksi = true) {
  if (!list.length) return `<p class="empty-row">Belum ada transaksi.</p>`;
  return `<table>
    <thead><tr><th>Kode</th><th>Tanggal</th><th>Jenis</th><th>Item</th><th class="num">Total</th><th>Keterangan</th>${aksi ? '<th class="aksi">Aksi</th>' : ""}</tr></thead>
    <tbody>${list.map((t) => `<tr>
      <td><strong>${t.kode}</strong></td>
      <td>${tgl(t.tanggal)}</td>
      <td><span class="tag ${t.tipe === "masuk" ? "in" : "out"}">${t.tipe === "masuk" ? "Masuk" : "Keluar"}</span></td>
      <td>${t.items.map((i) => `${esc(i.nama)} ×${i.qty}`).join(", ")}</td>
      <td class="num">${rupiah(t.total)}</td>
      <td>${esc(t.ket) || "-"}</td>
      ${aksi ? `<td class="aksi">
        <button class="btn-print btn-sm" data-struk="${t.kode}">🖨 Struk</button>
        <button class="btn btn-light btn-sm" data-batal="${t.kode}">Batalkan</button></td>` : ""}
    </tr>`).join("")}</tbody></table>`;
}

// ====== Dashboard ======
function bars(rows, maxVal, satuan = "") {
  if (!rows.length) return `<p class="muted">Belum ada data.</p>`;
  return rows.map(([label, val, cls]) => `
    <div class="bar-row">
      <span class="label" title="${esc(label)}">${esc(label)}</span>
      <span class="bar-track"><span class="bar-fill ${cls || ""}" style="width:${maxVal ? Math.max(3, (val / maxVal) * 100) : 0}%"></span></span>
      <span class="val">${val}${satuan}</span>
    </div>`).join("");
}

function renderDashboard() {
  const jual = sum(trxIni("keluar")), beli = sum(trxIni("masuk"));
  const nilaiStok = db.produk.reduce((s, p) => s + p.stok * p.harga, 0);
  const menipis = db.produk.filter((p) => p.stok <= STOK_MENIPIS).length;

  $("statGrid").innerHTML = `
    <div class="stat"><span>Jumlah produk</span><strong>${db.produk.length}</strong></div>
    <div class="stat"><span>Total stok</span><strong>${db.produk.reduce((s, p) => s + p.stok, 0)} unit</strong></div>
    <div class="stat"><span>Nilai stok</span><strong>${rupiah(nilaiStok)}</strong></div>
    <div class="stat"><span>Total penjualan</span><strong>${rupiah(jual)}</strong></div>
    <div class="stat"><span>Total pembelian</span><strong>${rupiah(beli)}</strong></div>
    <div class="stat ${menipis ? "bad" : "good"}"><span>Stok menipis (≤ ${STOK_MENIPIS})</span><strong>${menipis} produk</strong></div>`;

  const maxStok = Math.max(...db.produk.map((p) => p.stok), 1);
  $("stokBars").innerHTML = bars(
    db.produk.map((p) => [p.nama, p.stok, p.stok === 0 ? "empty" : p.stok <= STOK_MENIPIS ? "low" : ""]), maxStok);

  const terjual = {};
  trxIni("keluar").forEach((t) => t.items.forEach((i) => { terjual[i.nama] = (terjual[i.nama] || 0) + i.qty; }));
  const top = Object.entries(terjual).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $("jualBars").innerHTML = bars(top, top.length ? top[0][1] : 0);

  $("recentTable").innerHTML = trxTable(db.transaksi.slice(0, 6), false);
}

// ====== Toko (katalog + keranjang) ======
function isiKategori() {
  const sel = $("categoryFilter");
  const pilih = sel.value;
  const kats = [...new Set(db.produk.map((p) => p.kategori))];
  sel.innerHTML = `<option value="">Semua kategori</option>` + kats.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join("");
  sel.value = kats.includes(pilih) ? pilih : "";
  $("kategoriList").innerHTML = kats.map((k) => `<option value="${esc(k)}">`).join("");
}

function renderToko() {
  isiKategori();
  const q = $("searchInput").value.toLowerCase().trim();
  const kat = $("categoryFilter").value;
  const hasil = db.produk.filter((p) => p.nama.toLowerCase().includes(q) && (!kat || p.kategori === kat));

  $("productGrid").innerHTML = hasil.map((p) => `
    <article class="card print-area" id="card-${p.id}">
      ${imgTag(p)}
      <div class="card-body">
        <span class="card-id">produk-${p.id} · ${esc(p.kategori)}</span>
        <h4>${esc(p.nama)}</h4>
        <span class="price">${rupiah(p.harga)}</span>
        <span class="muted">Stok: ${p.stok}</span>
        <div class="card-actions">
          <button class="btn btn-primary" data-add="${p.id}" ${p.stok <= 0 ? "disabled" : ""}>${p.stok <= 0 ? "Habis" : "+ Keranjang"}</button>
          <button class="btn-print" data-print="card-${p.id}">🖨 Cetak</button>
        </div>
      </div>
    </article>`).join("");
  $("emptyMsg").classList.toggle("hidden", hasil.length > 0);
}
$("searchInput").addEventListener("input", renderToko);
$("categoryFilter").addEventListener("change", renderToko);

function tambahKeranjang(id) {
  const p = getP(id);
  if ((keranjang[id] || 0) >= p.stok) { alert("Jumlah di keranjang sudah mencapai stok yang tersedia."); return; }
  keranjang[id] = (keranjang[id] || 0) + 1;
  updateKeranjang();
}

function ubahJumlah(id, delta) {
  const p = getP(id);
  const baru = (keranjang[id] || 0) + delta;
  if (baru > p.stok) { alert("Stok tidak mencukupi."); return; }
  if (baru <= 0) delete keranjang[id]; else keranjang[id] = baru;
  updateKeranjang();
}

function updateKeranjang() {
  const ids = Object.keys(keranjang);
  const total = ids.reduce((s, id) => s + keranjang[id] * getP(id).harga, 0);
  $("cartCount").textContent = ids.reduce((s, id) => s + keranjang[id], 0);
  $("cartTotal").textContent = rupiah(total);
  $("cartItems").innerHTML = ids.length
    ? ids.map((id) => {
        const p = getP(id);
        return `<div class="cart-row">
          <strong>${esc(p.nama)}</strong><span>${rupiah(p.harga * keranjang[id])}</span>
          <span class="muted">${rupiah(p.harga)} / unit</span>
          <span class="qty"><button data-minus="${p.id}" aria-label="Kurangi">−</button><span>${keranjang[id]}</span><button data-plus="${p.id}" aria-label="Tambah">+</button></span>
        </div>`;
      }).join("")
    : `<p class="muted">Keranjang masih kosong. Tekan "+ Keranjang" pada produk di halaman Toko.</p>`;
}

$("openCart").addEventListener("click", () => $("cartPanel").classList.remove("hidden"));
$("closeCart").addEventListener("click", () => $("cartPanel").classList.add("hidden"));
$("clearCart").addEventListener("click", () => { keranjang = {}; updateKeranjang(); });

$("checkoutBtn").addEventListener("click", () => {
  const ids = Object.keys(keranjang);
  if (!ids.length) { alert("Keranjang masih kosong."); return; }
  const t = addTrx("keluar", ids.map((id) => ({ id: +id, qty: keranjang[id], harga: getP(id).harga })), "Penjualan dari Toko");
  keranjang = {};
  updateKeranjang();
  $("cartPanel").classList.add("hidden");
  if (halaman === "toko") renderToko(); else showPage(halaman);
  bukaLembar(sheetTrx(t));
});

// ====== Tabel Produk (tambah / ubah / hapus) ======
function renderProduk() {
  isiKategori();
  const q = $("produkSearch").value.toLowerCase().trim();
  const list = db.produk.filter((p) => p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q));
  $("produkTable").innerHTML = list.length ? `<table>
    <thead><tr><th>ID</th><th>Foto</th><th>Nama produk</th><th>Kategori</th><th class="num">Harga</th><th class="num">Stok</th><th>Status</th><th class="aksi">Aksi</th></tr></thead>
    <tbody>${list.map((p) => `<tr>
      <td>produk-${p.id}</td>
      <td>${imgTag(p, "thumb")}</td>
      <td><strong>${esc(p.nama)}</strong></td>
      <td>${esc(p.kategori)}</td>
      <td class="num">${rupiah(p.harga)}</td>
      <td class="num">${p.stok}</td>
      <td>${p.stok === 0 ? '<span class="tag zero">Habis</span>' : p.stok <= STOK_MENIPIS ? '<span class="tag low">Menipis</span>' : '<span class="tag in">Aman</span>'}</td>
      <td class="aksi">
        <button class="btn-print btn-sm" data-detail="${p.id}">🖨 Cetak</button>
        <button class="btn btn-light btn-sm" data-edit="${p.id}">Ubah</button>
        <button class="btn btn-light btn-sm" data-del="${p.id}">Hapus</button>
      </td></tr>`).join("")}</tbody></table>`
    : `<p class="empty-row">Produk tidak ditemukan.</p>`;
}
$("produkSearch").addEventListener("input", renderProduk);

function bukaFormProduk(id) {
  const f = $("produkForm");
  f.reset();
  const p = id ? getP(id) : null;
  $("produkFormTitle").textContent = p ? "Ubah produk" : "Tambah produk";
  f.pid.value = p ? p.id : "";
  if (p) { f.nama.value = p.nama; f.kategori.value = p.kategori; f.harga.value = p.harga; f.stok.value = p.stok; }
  $("produkModal").classList.remove("hidden");
  f.nama.focus();
}
$("addProduk").addEventListener("click", () => bukaFormProduk());
$("cancelProduk").addEventListener("click", () => $("produkModal").classList.add("hidden"));

$("produkForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target;
  const data = { nama: f.nama.value.trim(), kategori: f.kategori.value.trim(), harga: +f.harga.value, stok: +f.stok.value };
  if (f.pid.value) Object.assign(getP(f.pid.value), data);
  else db.produk.push({ id: db.nextProduk++, ...data });
  save();
  $("produkModal").classList.add("hidden");
  renderProduk();
});

// ====== Transaksi masuk & keluar ======
function renderTrxPage(tipe) {
  const form = $(tipe === "masuk" ? "formMasuk" : "formKeluar");
  const sel = form.produk;
  const dipilih = sel.value;
  sel.innerHTML = db.produk.map((p) => `<option value="${p.id}">${esc(p.nama)} (stok ${p.stok})</option>`).join("");
  if (dipilih && getP(dipilih)) sel.value = dipilih;
  isiHargaDefault(form);
  $(tipe === "masuk" ? "tblMasuk" : "tblKeluar").innerHTML = trxTable(trxIni(tipe));
}

function isiHargaDefault(form) {
  const p = getP(form.produk.value);
  if (!p) return;
  form.harga.value = form.dataset.tipe === "masuk" ? Math.round(p.harga * 0.7) : p.harga;
}

document.querySelectorAll(".trx-form").forEach((form) => {
  form.produk.addEventListener("change", () => isiHargaDefault(form));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const tipe = form.dataset.tipe;
    const id = +form.produk.value, qty = +form.qty.value, harga = +form.harga.value;
    if (tipe === "keluar" && qty > getP(id).stok) {
      alert(`Stok ${getP(id).nama} hanya ${getP(id).stok} unit. Kurangi jumlah penjualan.`);
      return;
    }
    const t = addTrx(tipe, [{ id, qty, harga }], form.ket.value.trim());
    form.qty.value = 1;
    form.ket.value = "";
    renderTrxPage(tipe);
    bukaLembar(sheetTrx(t));
  });
});

// ====== Laporan ======
function renderLaporan() {
  const jual = sum(trxIni("keluar")), beli = sum(trxIni("masuk"));
  const laba = jual - beli;
  $("laporanStats").innerHTML = `
    <div class="stat"><span>Total penjualan</span><strong>${rupiah(jual)}</strong></div>
    <div class="stat"><span>Total pembelian</span><strong>${rupiah(beli)}</strong></div>
    <div class="stat ${laba >= 0 ? "good" : "bad"}"><span>Selisih (penjualan − pembelian)</span><strong>${rupiah(laba)}</strong></div>
    <div class="stat"><span>Transaksi keluar</span><strong>${trxIni("keluar").length}</strong></div>
    <div class="stat"><span>Transaksi masuk</span><strong>${trxIni("masuk").length}</strong></div>`;
  const f = $("laporanFilter").value;
  $("laporanTable").innerHTML = trxTable(f ? trxIni(f) : db.transaksi);
}
$("laporanFilter").addEventListener("change", renderLaporan);

$("exportCsv").addEventListener("click", () => {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const baris = [["Kode", "Tanggal", "Jenis", "Item", "Total", "Keterangan"].map(q).join(",")];
  db.transaksi.forEach((t) => baris.push([
    t.kode, tgl(t.tanggal), t.tipe, t.items.map((i) => `${i.nama} x${i.qty}`).join("; "), t.total, t.ket
  ].map(q).join(",")));
  const blob = new Blob(["\ufeff" + baris.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "laporan-odi-toko.csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("resetData").addEventListener("click", () => {
  if (!confirm("Kembalikan semua data ke awal? Produk, stok, dan transaksi akan diganti.")) return;
  try { localStorage.removeItem(KEY); } catch (_) {}
  seed();
  keranjang = {};
  updateKeranjang();
  showPage("laporan");
});

// ====== Lembar cetak (struk / detail produk) ======
function sheetTrx(t) {
  return `<h3>ODI Toko Online</h3>
    <p class="muted">${t.tipe === "masuk" ? "Bukti Barang Masuk" : "Struk Penjualan"} · ${t.kode}<br>${tgl(t.tanggal)}</p>
    ${t.items.map((i) => `<div class="sheet-row"><span>${esc(i.nama)} × ${i.qty} @ ${rupiah(i.harga)}</span><span>${rupiah(i.qty * i.harga)}</span></div>`).join("")}
    <div class="cart-total"><span>Total</span><strong>${rupiah(t.total)}</strong></div>
    ${t.ket ? `<p class="muted">Keterangan: ${esc(t.ket)}</p>` : ""}
    <p class="muted">Terima kasih.</p>`;
}

function sheetProduk(p) {
  return `<h3>${esc(p.nama)}</h3>
    <p class="muted">produk-${p.id} · ${esc(p.kategori)}</p>
    ${imgTag(p)}
    <div class="sheet-row"><span>Harga</span><strong>${rupiah(p.harga)}</strong></div>
    <div class="sheet-row"><span>Stok</span><strong>${p.stok} unit</strong></div>
    <div class="sheet-row"><span>Nilai stok</span><strong>${rupiah(p.harga * p.stok)}</strong></div>`;
}

function bukaLembar(html) {
  $("sheetContent").innerHTML = html;
  $("sheetModal").classList.remove("hidden");
}
$("closeSheet").addEventListener("click", () => $("sheetModal").classList.add("hidden"));

// ====== Fitur cetak: setiap elemen ======
function cetakElemen(id) {
  const el = $(id);
  if (!el) return;
  document.querySelectorAll(".print-target").forEach((x) => x.classList.remove("print-target"));
  el.classList.add("print-target");
  window.print();
  setTimeout(() => el.classList.remove("print-target"), 300);
}

// ====== Satu pendengar klik untuk semua tombol dinamis ======
document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (d.print) cetakElemen(d.print);
  else if (d.page) showPage(d.page);
  else if (d.add) tambahKeranjang(+d.add);
  else if (d.plus) ubahJumlah(+d.plus, 1);
  else if (d.minus) ubahJumlah(+d.minus, -1);
  else if (d.edit) bukaFormProduk(+d.edit);
  else if (d.detail) bukaLembar(sheetProduk(getP(d.detail)));
  else if (d.del) {
    const p = getP(d.del);
    if (confirm(`Hapus produk "${p.nama}"? Riwayat transaksi tetap tersimpan.`)) {
      db.produk = db.produk.filter((x) => x.id !== p.id);
      delete keranjang[p.id];
      save(); updateKeranjang(); renderProduk();
    }
  }
  else if (d.struk) bukaLembar(sheetTrx(db.transaksi.find((x) => x.kode === d.struk)));
  else if (d.batal) {
    if (confirm(`Batalkan transaksi ${d.batal}? Stok akan dikembalikan seperti sebelum transaksi.`)) {
      batalkanTrx(d.batal);
      showPage(halaman);
    }
  }
});

// ====== Mulai ======
load();
updateKeranjang();
try { if (sessionStorage.getItem("odiLogin") === "1") masuk(); } catch (_) {}
