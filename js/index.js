// beranda: statistik, filter kota/kayu/sort, kartu pengrajin, modal profil + portofolio

var kotaAktif = "Semua";
var _pengrajinUrlDibuka = false;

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

  var kayuFilter = (document.getElementById("home-filter-kayu") && document.getElementById("home-filter-kayu").value) || "";
  var sortMode = (document.getElementById("home-sort") && document.getElementById("home-sort").value) || "rating_desc";

  var pengrajin = ambilPengrajinTerverifikasi().filter(function (p) {
    if (kotaAktif !== "Semua" && (p.kota || "Indonesia") !== kotaAktif) return false;
    if (kayuFilter && typeof pengrajinPunyaKayu === "function" && !pengrajinPunyaKayu(p, kayuFilter)) return false;
    return true;
  });

  if (sortMode === "rating_desc") {
    pengrajin.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
  } else if (sortMode === "proyek_desc") {
    pengrajin.sort(function (a, b) { return (b.proyekSelesai || 0) - (a.proyekSelesai || 0); });
  } else if (sortMode === "harga_asc") {
    pengrajin.sort(function (a, b) {
      var ha = (typeof estimasiHargaMinPengrajin === "function" ? estimasiHargaMinPengrajin(a) : 0) || 999999999;
      var hb = (typeof estimasiHargaMinPengrajin === "function" ? estimasiHargaMinPengrajin(b) : 0) || 999999999;
      return ha - hb;
    });
  }

  if (pengrajin.length === 0) {
    grid.appendChild(buatEl("p", "Belum ada pengrajin terverifikasi yang cocok dengan filter ini.", "kosong"));
    return;
  }

  pengrajin.forEach(function (p) {
    var kartu = buatEl("div", "", "craft");
    kartu.onclick = function () { bukaProfilPengrajin(p.email); };

    var top = buatEl("div", "", "craft-top");
    var avatar = buatEl("div", "", "craft-avatar");
    if (p.fotoProfil) {
      var imgAv = document.createElement("img");
      imgAv.src = p.fotoProfil;
      imgAv.alt = p.nama;
      avatar.appendChild(imgAv);
    } else {
      avatar.textContent = inisialNama(p.nama);
    }
    top.appendChild(avatar);

    var metaTop = buatEl("div", "", "craft-top-meta");
    metaTop.appendChild(buatEl("h3", p.nama));
    metaTop.appendChild(buatEl("span", "✓ Terverifikasi", "craft-verified"));
    top.appendChild(metaTop);
    kartu.appendChild(top);

    var info = buatEl("div", "", "craft-info");

    var tags = buatEl("div", "", "craft-tags");
    tags.appendChild(buatEl("span", "📍 " + (p.kota || "Indonesia"), "craft-tag"));
    tags.appendChild(buatEl("span", "🛠️ " + (p.pengalaman || "Berpengalaman"), "craft-tag"));
    if (Array.isArray(p.spesialisasiKayu) && p.spesialisasiKayu.length > 0) {
      tags.appendChild(buatEl("span", "🪵 " + p.spesialisasiKayu.slice(0, 2).join(", "), "craft-tag"));
    }
    if (Array.isArray(p.portofolio) && p.portofolio.length > 0) {
      tags.appendChild(buatEl("span", "🖼️ " + p.portofolio.length + " Karya", "craft-tag"));
    }
    info.appendChild(tags);

    info.appendChild(buatEl("p", p.keahlian || "Furniture Kayu Custom", "craft-desc"));

    var foot = buatEl("div", "", "craft-foot");
    var ratingTeks = p.rating ? ("★ " + p.rating + " (" + (p.jumlahUlasan || 0) + ")") : "★ Baru";
    foot.appendChild(buatEl("span", ratingTeks, "rating-pill"));
    var minH = typeof estimasiHargaMinPengrajin === "function" ? estimasiHargaMinPengrajin(p) : 0;
    foot.appendChild(buatEl("span", minH > 0 ? ("Mulai " + formatRupiah(minH)) : ((p.proyekSelesai || 0) + " proyek selesai")));
    info.appendChild(foot);

    kartu.appendChild(info);
    grid.appendChild(kartu);
  });

  if (!_pengrajinUrlDibuka) {
    var params = new URLSearchParams(location.search);
    var targetEmail = params.get("pengrajin");
    if (targetEmail && cariUserByEmail(targetEmail)) {
      _pengrajinUrlDibuka = true;
      bukaProfilPengrajin(targetEmail);
    }
  }
}

function bukaProfilPengrajin(email) {
  var p = cariUserByEmail(email);
  if (!p) return;

  var isi = document.getElementById("isi-profil-pengrajin");
  isi.innerHTML = "";

  var header = buatEl("div", "", "profil-foto-bar");
  var av = buatEl("div", "", "profil-avatar-besar");
  if (p.fotoProfil) {
    var im = document.createElement("img");
    im.src = p.fotoProfil;
    im.alt = p.nama;
    av.appendChild(im);
  } else {
    av.textContent = inisialNama(p.nama);
  }
  header.appendChild(av);

  var infoHead = buatEl("div");
  infoHead.appendChild(buatEl("span", "✓ Pengrajin Terverifikasi KanuKai", "badge badge-ok"));
  var judul = buatEl("h2", p.nama);
  judul.style.marginTop = "8px";
  judul.style.marginBottom = "4px";
  infoHead.appendChild(judul);
  infoHead.appendChild(buatEl("p", "📍 " + (p.kota || "Indonesia") + " • Pengalaman " + (p.pengalaman || "-"), "meta"));
  header.appendChild(infoHead);
  isi.appendChild(header);

  var desk = buatEl("p", p.deskripsi || "Pengrajin furniture terpercaya di KanuKai.");
  desk.style.margin = "12px 0";
  desk.style.fontSize = "13.5px";
  isi.appendChild(desk);

  var box = buatEl("div", "", "detail-grid");
  box.appendChild(buatEl("div", "Keahlian: " + (p.keahlian || "-")));
  box.appendChild(buatEl("div", "Proyek selesai: " + (p.proyekSelesai || 0) + " pesanan"));
  box.appendChild(buatEl("div", "Rating rata-rata: " + (p.rating ? "★ " + p.rating + " / 5" : "Belum ada ulasan")));
  box.appendChild(buatEl("div", "Spesialisasi kayu: " + (Array.isArray(p.spesialisasiKayu) && p.spesialisasiKayu.length ? p.spesialisasiKayu.join(", ") : "Umum")));
  var minH = typeof estimasiHargaMinPengrajin === "function" ? estimasiHargaMinPengrajin(p) : 0;
  var maxH = typeof estimasiHargaMaxPengrajin === "function" ? estimasiHargaMaxPengrajin(p) : 0;
  if (minH > 0) {
    box.appendChild(buatEl("div", "Kisaran harga: " + formatRupiah(minH) + (maxH > minH ? " – " + formatRupiah(maxH) : "+")));
  }
  if (p.alamat) {
    box.appendChild(buatEl("div", "Bengkel: " + p.alamat));
  }
  isi.appendChild(box);

  if (Array.isArray(p.portofolio) && p.portofolio.length > 0) {
    var portoJudul = buatEl("h3", "Katalog Portofolio Karya & Layanan (" + p.portofolio.length + ")");
    portoJudul.style.marginTop = "18px";
    portoJudul.style.marginBottom = "10px";
    isi.appendChild(portoJudul);

    var gridP = buatEl("div", "", "porto-grid");
    p.portofolio.forEach(function (pt) {
      var card = buatEl("div", "", "porto-card");
      if (Array.isArray(pt.foto) && pt.foto.length > 0) {
        var imgP = document.createElement("img");
        imgP.src = pt.foto[0];
        imgP.alt = pt.judul;
        imgP.className = "porto-thumb";
        imgP.style.cursor = "pointer";
        imgP.onclick = (function (u, t) { return function () { bukaFotoLightbox(u, t); }; })(pt.foto[0], pt.judul);
        card.appendChild(imgP);
      }
      var body = buatEl("div", "", "porto-body");
      body.appendChild(buatEl("span", (pt.kategori || "Pembuatan") + " • Kayu " + (pt.kayu || "-"), "badge badge-tunggu"));
      body.appendChild(buatEl("h4", pt.judul));
      var kisaran = formatRupiah(pt.hargaMin) + (pt.hargaMax > pt.hargaMin ? (" – " + formatRupiah(pt.hargaMax)) : "");
      body.appendChild(buatEl("div", kisaran + " • " + (pt.estimasi || "-"), "porto-harga"));
      if (pt.deskripsi) body.appendChild(buatEl("p", pt.deskripsi, "meta"));
      card.appendChild(body);
      gridP.appendChild(card);
    });
    isi.appendChild(gridP);
  }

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
