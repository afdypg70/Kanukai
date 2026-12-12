// dashboard admin (admin.html)

jagaHalaman("admin");

var tabAdmin = "verifikasi";

function gantiTabAdmin(tab) {
  tabAdmin = tab;
  var btns = document.querySelectorAll("#tabs-admin .tab-btn");
  btns.forEach(function (b) {
    b.classList.toggle("aktif", b.getAttribute("data-tab") === tab);
  });
  tampilAdmin();
}

function ubahVerifikasi(email, status) {
  var users = ambilUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) {
      users[i].verified = status;
    }
  }
  simpanUsers(users);
  if (status) {
    buatNotif(email, "🎉", "Akunmu sudah diverifikasi admin! Sekarang kamu bisa mengajukan penawaran.", "pengrajin.html");
  } else {
    buatNotif(email, "⚠️", "Verifikasi akunmu dicabut oleh admin. Hubungi admin untuk informasi lebih lanjut.", "pengrajin.html");
  }
  tampilToast(status ? "Pengrajin berhasil diverifikasi!" : "Verifikasi pengrajin dicabut.", status ? "sukses" : "");
  tampilAdmin();
}

function tampilRingkasan(users, pesanan) {
  var jCustomer = 0, jPengrajin = 0, jPending = 0;
  users.forEach(function (u) {
    if (u.role === "customer") jCustomer++;
    if (u.role === "pengrajin") {
      jPengrajin++;
      if (!u.verified) jPending++;
    }
  });

  var totalDeal = 0;
  pesanan.forEach(function (p) {
    if (p.pemenang && p.pemenang.hargaFinal) {
      totalDeal += Number(p.pemenang.hargaFinal);
    }
  });

  document.getElementById("jml-customer").textContent = jCustomer;
  document.getElementById("jml-pengrajin").textContent = jPengrajin;
  document.getElementById("sub-pengrajin").textContent = "Pengrajin (" + jPending + " menunggu verifikasi)";
  document.getElementById("jml-pesanan").textContent = pesanan.length;
  document.getElementById("jml-escrow").textContent = formatRupiah(totalDeal);
}

// verifikasi pengrajin
function renderVerifikasiPengrajin(wadah, users) {
  var pengrajin = users.filter(function (u) { return u.role === "pengrajin"; });
  // yang belum diverifikasi di atas
  pengrajin.sort(function (a, b) {
    return (a.verified === b.verified) ? 0 : (a.verified ? 1 : -1);
  });

  if (pengrajin.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada pengrajin yang mendaftar.", "kosong"));
    return;
  }

  pengrajin.forEach(function (u) {
    var kartu = buatEl("div", "", "item");
    var atas = buatEl("div", "", "item-atas");
    var kiri = buatEl("div");
    kiri.appendChild(buatEl("h3", u.nama + " (" + (u.kota || "Indonesia") + ")"));
    kiri.appendChild(buatEl("div", u.email + " • Pengalaman: " + (u.pengalaman || "-"), "meta"));
    atas.appendChild(kiri);

    var label = u.verified ? "✓ Terverifikasi" : "Menunggu Verifikasi";
    atas.appendChild(buatEl("span", label, "badge " + (u.verified ? "badge-ok" : "badge-nego")));
    kartu.appendChild(atas);

    var det = buatEl("div", "", "detail-grid");
    det.appendChild(buatEl("div", "Keahlian: " + (u.keahlian || "-")));
    det.appendChild(buatEl("div", "Proyek selesai: " + (u.proyekSelesai || 0) + " • Rating: " + (u.rating ? "★ " + u.rating : "Baru")));
    det.appendChild(buatEl("div", "Deskripsi: " + (u.deskripsi || "-")));
    kartu.appendChild(det);

    var aksi = buatEl("div", "", "aksi-nego");
    var tombol;
    if (u.verified) {
      tombol = buatEl("button", "Cabut Verifikasi", "btn btn-bahaya btn-kecil");
      tombol.onclick = function () { ubahVerifikasi(u.email, false); };
    } else {
      tombol = buatEl("button", "✓ Verifikasi Pengrajin", "btn btn-hijau btn-kecil");
      tombol.onclick = function () { ubahVerifikasi(u.email, true); };
    }
    tombol.type = "button";
    aksi.appendChild(tombol);
    kartu.appendChild(aksi);

    wadah.appendChild(kartu);
  });
}

// pantau pesanan
function renderPantauPesanan(wadah, pesanan) {
  if (pesanan.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada pesanan masuk di sistem.", "kosong"));
    return;
  }

  for (var i = pesanan.length - 1; i >= 0; i--) {
    var p = pesanan[i];
    var kartu = buatEl("div", "", "item");
    var atas = buatEl("div", "", "item-atas");
    var kiri = buatEl("div");
    var h3 = buatEl("h3");
    h3.appendChild(buatEl("span", p.kode, "kode-pesanan"));
    h3.appendChild(document.createTextNode(p.layanan + ": " + p.judul));
    kiri.appendChild(h3);
    kiri.appendChild(buatEl("div", "Customer: " + p.customerNama + " (" + p.customerEmail + ") • " + p.tanggal, "meta"));
    atas.appendChild(kiri);

    var kls = (p.status === "deal" || p.status === "dikerjakan" || p.status === "selesai") ? "badge-ok" : (p.status === "negosiasi" ? "badge-nego" : "badge-tunggu");
    atas.appendChild(buatEl("span", p.status.toUpperCase(), "badge " + kls));
    kartu.appendChild(atas);

    var det = buatEl("div", "", "detail-grid");
    det.appendChild(buatEl("div", "Jumlah pengrajin menawar: " + p.penawaran.length));
    det.appendChild(buatEl("div", "Pemenang deal: " + (p.pemenang ? p.pemenang.pengrajinNama + " (" + formatRupiah(p.pemenang.hargaFinal) + ")" : "Belum deal")));
    det.appendChild(buatEl("div", "Pembayaran Escrow: " + (p.pembayaran ? p.pembayaran.metode + " — " + p.pembayaran.status : "Belum dibayar")));
    det.appendChild(buatEl("div", "Tahap pengerjaan: " + (p.status === "dikerjakan" || p.status === "selesai" ? TAHAP_PROGRES[p.progres] : "-")));
    kartu.appendChild(det);

    if (p.penawaran.length > 0) {
      var ringkasTawar = buatEl("div", "", "riwayat-nego");
      p.penawaran.forEach(function (t) {
        var b = buatEl("div", "", "riwayat-baris");
        b.appendChild(buatEl("span", t.pengrajinNama + " (" + t.estimasi + ") — Status: " + t.status.toUpperCase()));
        b.appendChild(buatEl("strong", formatRupiah(t.harga)));
        ringkasTawar.appendChild(b);
      });
      kartu.appendChild(ringkasTawar);
    }

    wadah.appendChild(kartu);
  }
}

// daftar pengguna
function renderDaftarPengguna(wadah, users) {
  users.forEach(function (u) {
    var kartu = buatEl("div", "", "item");
    var atas = buatEl("div", "", "item-atas");
    var kiri = buatEl("div");
    kiri.appendChild(buatEl("h3", u.nama));
    kiri.appendChild(buatEl("div", u.email + " • Kota: " + (u.kota || "-"), "meta"));
    atas.appendChild(kiri);

    var badge = buatEl("span", u.role.toUpperCase() + (u.role === "pengrajin" ? (u.verified ? " ✓" : " (Pending)") : ""), "badge " + (u.role === "admin" ? "badge-ok" : "badge-tunggu"));
    atas.appendChild(badge);
    kartu.appendChild(atas);
    wadah.appendChild(kartu);
  });
}

function tampilAdmin() {
  var users = ambilUsers();
  var pesanan = ambilPesanan();
  tampilRingkasan(users, pesanan);

  var wadah = document.getElementById("konten-admin");
  wadah.innerHTML = "";

  if (tabAdmin === "verifikasi") renderVerifikasiPengrajin(wadah, users);
  else if (tabAdmin === "pesanan") renderPantauPesanan(wadah, pesanan);
  else if (tabAdmin === "pengguna") renderDaftarPengguna(wadah, users);
}

document.addEventListener("DOMContentLoaded", tampilAdmin);