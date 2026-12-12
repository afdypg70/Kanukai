// beranda: statistik, filter kota, kartu pengrajin, modal profil

var kotaAktif = "Semua";

function ambilPengrajinTerverifikasi() {
  var users = ambilUsers();
  return users.filter(function (u) {
    return u.role === "pengrajin" && u.verified;
  });
}

function tampilStatistikBeranda() {
  var pengrajin = ambilPengrajinTerverifikasi();
  var totalProyek = 0;
  pengrajin.forEach(function (p) {
    totalProyek += (p.proyekSelesai || 0);
  });

  var elPengrajin = document.getElementById("stat-pengrajin");
  var elProyek = document.getElementById("stat-proyek");
  if (elPengrajin) elPengrajin.textContent = pengrajin.length;
  if (elProyek) elProyek.textContent = totalProyek + "+";
}

function tampilFilterKota() {
  var wadah = document.getElementById("filter-kota");
  if (!wadah) return;
  wadah.innerHTML = "";

  var pengrajin = ambilPengrajinTerverifikasi();
  var daftarKota = ["Semua"];
  pengrajin.forEach(function (p) {
    var k = p.kota || "Indonesia";
    if (daftarKota.indexOf(k) === -1) daftarKota.push(k);
  });

  daftarKota.forEach(function (kota) {
    var btn = buatEl("button", kota, "chip" + (kota === kotaAktif ? " aktif" : ""));
    btn.type = "button";
    btn.onclick = function () {
      kotaAktif = kota;
      tampilFilterKota();
      tampilDaftarPengrajin();
    };
    wadah.appendChild(btn);
  });
}

function inisialNama(nama) {
  var bagian = (nama || "K").trim().split(" ");
  if (bagian.length >= 2) {
    return (bagian[0][0] + bagian[1][0]).toUpperCase();
  }
  return bagian[0].slice(0, 2).toUpperCase();
}

function tampilDaftarPengrajin() {
  var grid = document.getElementById("grid-pengrajin");
  if (!grid) return;
  grid.innerHTML = "";

  var pengrajin = ambilPengrajinTerverifikasi().filter(function (p) {
    if (kotaAktif === "Semua") return true;
    return (p.kota || "Indonesia") === kotaAktif;
  });

  if (pengrajin.length === 0) {
    grid.appendChild(buatEl("p", "Belum ada pengrajin terverifikasi di kota ini.", "kosong"));
    return;
  }

  pengrajin.forEach(function (p) {
    var kartu = buatEl("div", "", "craft");
    kartu.onclick = function () { bukaProfilPengrajin(p.email); };

    var top = buatEl("div", "", "craft-top");
    top.appendChild(buatEl("div", inisialNama(p.nama), "craft-avatar"));
    var metaTop = buatEl("div", "", "craft-top-meta");
    metaTop.appendChild(buatEl("h3", p.nama));
    metaTop.appendChild(buatEl("span", "✓ Terverifikasi", "craft-verified"));
    top.appendChild(metaTop);
    kartu.appendChild(top);

    var info = buatEl("div", "", "craft-info");

    var tags = buatEl("div", "", "craft-tags");
    tags.appendChild(buatEl("span", "📍 " + (p.kota || "Indonesia"), "craft-tag"));
    tags.appendChild(buatEl("span", "🛠️ " + (p.pengalaman || "Berpengalaman"), "craft-tag"));
    info.appendChild(tags);

    info.appendChild(buatEl("p", p.keahlian || "Furniture Kayu Custom", "craft-desc"));

    var foot = buatEl("div", "", "craft-foot");
    var ratingTeks = p.rating ? ("★ " + p.rating + " (" + (p.jumlahUlasan || 0) + ")") : "★ Baru";
    foot.appendChild(buatEl("span", ratingTeks, "rating-pill"));
    foot.appendChild(buatEl("span", (p.proyekSelesai || 0) + " proyek selesai"));
    info.appendChild(foot);

    kartu.appendChild(info);
    grid.appendChild(kartu);
  });
}

function bukaProfilPengrajin(email) {
  var p = cariUserByEmail(email);
  if (!p) return;

  var isi = document.getElementById("isi-profil-pengrajin");
  isi.innerHTML = "";

  isi.appendChild(buatEl("span", "✓ Pengrajin Terverifikasi KanuKai", "badge badge-ok"));
  var judul = buatEl("h2", p.nama);
  judul.style.marginTop = "10px";
  isi.appendChild(judul);
  isi.appendChild(buatEl("p", "📍 " + (p.kota || "Indonesia") + " • Pengalaman " + (p.pengalaman || "-"), "meta"));

  var desk = buatEl("p", p.deskripsi || "Pengrajin furniture terpercaya di KanuKai.");
  desk.style.margin = "12px 0";
  desk.style.fontSize = "13.5px";
  isi.appendChild(desk);

  var box = buatEl("div", "", "detail-grid");
  box.appendChild(buatEl("div", "Keahlian: " + (p.keahlian || "-")));
  box.appendChild(buatEl("div", "Proyek selesai: " + (p.proyekSelesai || 0) + " pesanan"));
  box.appendChild(buatEl("div", "Rating rata-rata: " + (p.rating ? "★ " + p.rating + " / 5" : "Belum ada ulasan")));
  box.appendChild(buatEl("div", "Status: Aktif menerima negosiasi"));
  isi.appendChild(box);

  var aksi = buatEl("div", "", "hero-actions");
  aksi.style.marginTop = "16px";
  var btnBuat = buatEl("button", "Pesan Pembuatan", "btn");
  btnBuat.type = "button";
  btnBuat.onclick = function () { tutupProfilPengrajin(); bukaLayananLangsung("pembuatan.html"); };
  var btnRawat = buatEl("button", "Pesan Perawatan", "btn btn-garis");
  btnRawat.type = "button";
  btnRawat.onclick = function () { tutupProfilPengrajin(); bukaLayananLangsung("perawatan.html"); };
  aksi.appendChild(btnBuat);
  aksi.appendChild(btnRawat);
  isi.appendChild(aksi);

  document.getElementById("modal-profil").classList.add("terbuka");
}

function tutupProfilPengrajin() {
  var m = document.getElementById("modal-profil");
  if (m) m.classList.remove("terbuka");
}

document.addEventListener("DOMContentLoaded", function () {
  tampilStatistikBeranda();
  tampilFilterKota();
  tampilDaftarPengrajin();
});
