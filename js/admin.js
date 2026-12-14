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
  var jButuhAksi = 0;
  pesanan.forEach(function (p) {
    if (p.pemenang && p.pemenang.hargaFinal && p.status !== "dibatalkan" && p.status !== "refund") {
      totalDeal += Number(p.pemenang.hargaFinal);
    }
    if (p.status === "menunggu_verifikasi" || p.status === "sengketa") {
      jButuhAksi++;
    }
  });

  document.getElementById("jml-customer").textContent = jCustomer;
  document.getElementById("jml-pengrajin").textContent = jPengrajin;
  document.getElementById("sub-pengrajin").textContent = "Pengrajin (" + jPending + " menunggu verifikasi)";
  document.getElementById("jml-pesanan").textContent = pesanan.length;
  document.getElementById("jml-escrow").textContent = formatRupiah(totalDeal);

  var badgeEscrow = document.getElementById("badge-escrow-count");
  if (badgeEscrow) badgeEscrow.textContent = jButuhAksi;
}

// verifikasi pengrajin
function renderVerifikasiPengrajin(wadah, users) {
  var pengrajin = users.filter(function (u) { return u.role === "pengrajin"; });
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
    kiri.appendChild(buatEl("div", u.email + (u.telepon ? " • WA: " + u.telepon : "") + " • Pengalaman: " + (u.pengalaman || "-"), "meta"));
    atas.appendChild(kiri);

    var label = u.verified ? "✓ Terverifikasi" : "Menunggu Verifikasi";
    atas.appendChild(buatEl("span", label, "badge " + (u.verified ? "badge-ok" : "badge-nego")));
    kartu.appendChild(atas);

    var det = buatEl("div", "", "detail-grid");
    det.appendChild(buatEl("div", "Keahlian: " + (u.keahlian || "-")));
    det.appendChild(buatEl("div", "Proyek selesai: " + (u.proyekSelesai || 0) + " • Rating: " + (u.rating ? "★ " + u.rating : "Baru")));
    det.appendChild(buatEl("div", "Jenis kayu: " + (Array.isArray(u.spesialisasiKayu) && u.spesialisasiKayu.length ? u.spesialisasiKayu.join(", ") : "-")));
    det.appendChild(buatEl("div", "Portofolio: " + (Array.isArray(u.portofolio) ? u.portofolio.length : 0) + " karya"));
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

// verifikasi bukti bayar escrow & mediasi sengketa
function renderEscrowDanSengketa(wadah, pesanan) {
  var perluVerif = pesanan.filter(function (p) { return p.status === "menunggu_verifikasi"; });
  var sengketaList = pesanan.filter(function (p) {
    return p.status === "sengketa" || p.status === "refund" || (p.pemenang && p.pemenang.sengketa);
  });

  var headVerif = buatEl("h3", "1. Verifikasi Bukti Pembayaran Escrow (" + perluVerif.length + ")");
  headVerif.style.marginTop = "4px";
  wadah.appendChild(headVerif);

  if (perluVerif.length === 0) {
    wadah.appendChild(buatEl("p", "Tidak ada bukti pembayaran Escrow yang menunggu konfirmasi.", "hint"));
  } else {
    for (var i = perluVerif.length - 1; i >= 0; i--) {
      var p = perluVerif[i];
      var kartu = buatEl("div", "", "item");
      var atas = buatEl("div", "", "item-atas");
      var kiri = buatEl("div");
      var h3 = buatEl("h3");
      h3.appendChild(buatEl("span", p.kode, "kode-pesanan"));
      h3.appendChild(document.createTextNode(p.layanan + ": " + p.judul));
      kiri.appendChild(h3);
      kiri.appendChild(buatEl("div", "Customer: " + p.customerNama + " • Pengrajin: " + (p.pemenang ? p.pemenang.pengrajinNama : "-"), "meta"));
      atas.appendChild(kiri);
      atas.appendChild(buatEl("span", "Menunggu Verifikasi Bayar", "badge badge-nego"));
      kartu.appendChild(atas);

      var det = buatEl("div", "", "detail-grid");
      det.appendChild(buatEl("div", "Nominal Escrow: " + formatRupiah(p.pemenang ? p.pemenang.hargaFinal : 0)));
      det.appendChild(buatEl("div", "Metode: " + (p.pembayaran ? p.pembayaran.metode : "-")));
      det.appendChild(buatEl("div", "Waktu Upload: " + (p.pembayaran ? p.pembayaran.tanggalBayar : "-")));
      det.appendChild(buatEl("div", "Catatan Pengirim: " + ((p.pembayaran && p.pembayaran.catatanTransfer) || "-")));
      kartu.appendChild(det);

      if (p.pembayaran && p.pembayaran.buktiUrl) {
        var pv = buatEl("div", "", "preview-foto");
        var img = document.createElement("img");
        img.src = p.pembayaran.buktiUrl;
        img.alt = "Bukti transfer";
        img.style.cursor = "pointer";
        img.onclick = (function (u, kd) { return function () { bukaFotoLightbox(u, "Bukti Transfer " + kd); }; })(p.pembayaran.buktiUrl, p.kode);
        pv.appendChild(img);
        kartu.appendChild(pv);
      }

      var boxAksi = buatEl("div", "", "form-nego-inline buka");
      var inpCat = document.createElement("input");
      inpCat.type = "text";
      inpCat.placeholder = "Catatan Admin (wajib jika menolak bukti bayar)...";

      var btnTerima = buatEl("button", "✓ Konfirmasi Pembayaran Escrow", "btn btn-hijau btn-kecil");
      btnTerima.type = "button";
      btnTerima.onclick = (function (pesId, elC) {
        return function () {
          if (verifikasiPembayaranEscrow(pesId, true, elC.value)) {
            tampilToast("Pembayaran Escrow terverifikasi! Pesanan dimulai.", "sukses");
            tampilAdmin();
          }
        };
      })(p.id, inpCat);

      var btnTolak = buatEl("button", "✕ Tolak Bukti", "btn btn-bahaya btn-kecil");
      btnTolak.type = "button";
      btnTolak.onclick = (function (pesId, elC) {
        return function () {
          var alasan = elC.value.trim();
          if (!alasan) {
            tampilToast("Isi alasan penolakan di kolom catatan terlebih dahulu.", "error");
            elC.focus();
            return;
          }
          if (verifikasiPembayaranEscrow(pesId, false, alasan)) {
            tampilToast("Bukti pembayaran ditolak, customer diminta unggah ulang.");
            tampilAdmin();
          }
        };
      })(p.id, inpCat);

      boxAksi.appendChild(inpCat);
      boxAksi.appendChild(btnTerima);
      boxAksi.appendChild(btnTolak);
      kartu.appendChild(boxAksi);
      wadah.appendChild(kartu);
    }
  }

  var headSengketa = buatEl("h3", "2. Mediasi Sengketa & Pengajuan Refund (" + sengketaList.length + ")");
  headSengketa.style.marginTop = "14px";
  wadah.appendChild(headSengketa);

  if (sengketaList.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada pengajuan sengketa atau refund dari customer.", "hint"));
  } else {
    for (var j = sengketaList.length - 1; j >= 0; j--) {
      var ps = sengketaList[j];
      var sg = ps.pemenang && ps.pemenang.sengketa ? ps.pemenang.sengketa : null;
      var kS = buatEl("div", "", "item");
      var atasS = buatEl("div", "", "item-atas");
      var kiriS = buatEl("div");
      var h3S = buatEl("h3");
      h3S.appendChild(buatEl("span", ps.kode, "kode-pesanan"));
      h3S.appendChild(document.createTextNode(ps.judul));
      kiriS.appendChild(h3S);
      kiriS.appendChild(buatEl("div", "Customer: " + ps.customerNama + " • Pengrajin: " + (ps.pemenang ? ps.pemenang.pengrajinNama : "-") + " • Escrow: " + formatRupiah(ps.pemenang ? ps.pemenang.hargaFinal : 0), "meta"));
      atasS.appendChild(kiriS);
      atasS.appendChild(buatEl("span", ps.status === "sengketa" ? "Sengketa Aktif" : ps.status.toUpperCase(), "badge " + (ps.status === "sengketa" ? "badge-tolak" : "badge-ok")));
      kS.appendChild(atasS);

      if (sg) {
        var detS = buatEl("div", "", "detail-grid");
        detS.appendChild(buatEl("div", "Jenis: " + sg.jenis));
        detS.appendChild(buatEl("div", "Diajukan: " + sg.dibuatPada));
        detS.appendChild(buatEl("div", "Alasan Customer: " + sg.alasan));
        detS.appendChild(buatEl("div", "Tanggapan Pengrajin: " + (sg.tanggapanPengrajin || "Belum ada tanggapan")));
        kS.appendChild(detS);

        if (sg.buktiUrl) {
          var pvS = buatEl("div", "", "preview-foto");
          var imS = document.createElement("img");
          imS.src = sg.buktiUrl;
          imS.alt = "Bukti sengketa";
          imS.style.cursor = "pointer";
          imS.onclick = (function (u, kd) { return function () { bukaFotoLightbox(u, "Bukti Sengketa " + kd); }; })(sg.buktiUrl, ps.kode);
          pvS.appendChild(imS);
          kS.appendChild(pvS);
        }

        if (ps.status === "sengketa") {
          var boxMediasi = buatEl("div", "", "form-nego-inline buka");
          var inpMed = document.createElement("input");
          inpMed.type = "text";
          inpMed.placeholder = "Catatan keputusan mediasi Admin...";

          var btnRefund = buatEl("button", "↩ Setujui Refund", "btn btn-bahaya btn-kecil");
          btnRefund.type = "button";
          btnRefund.onclick = (function (pid, elM) {
            return function () {
              if (confirm("Setujui pengembalian dana (Refund) Escrow ke Customer?")) {
                selesaikanSengketaAdmin(pid, "refund", elM.value);
                tampilToast("Refund disetujui.", "sukses");
                tampilAdmin();
              }
            };
          })(ps.id, inpMed);

          var btnLanjut = buatEl("button", "🔨 Lanjutkan Pengerjaan", "btn btn-kayu btn-kecil");
          btnLanjut.type = "button";
          btnLanjut.onclick = (function (pid, elM) {
            return function () {
              selesaikanSengketaAdmin(pid, "lanjut", elM.value);
              tampilToast("Pengerjaan dilanjutkan.", "sukses");
              tampilAdmin();
            };
          })(ps.id, inpMed);

          var btnTutup = buatEl("button", "🤝 Selesai (Lepas Escrow)", "btn btn-hijau btn-kecil");
          btnTutup.type = "button";
          btnTutup.onclick = (function (pid, elM) {
            return function () {
              selesaikanSengketaAdmin(pid, "selesai", elM.value);
              tampilToast("Sengketa ditutup sebagai selesai.", "sukses");
              tampilAdmin();
            };
          })(ps.id, inpMed);

          boxMediasi.appendChild(inpMed);
          boxMediasi.appendChild(btnRefund);
          boxMediasi.appendChild(btnLanjut);
          boxMediasi.appendChild(btnTutup);
          kS.appendChild(boxMediasi);
        } else if (sg.keputusanAdmin) {
          kS.appendChild(buatEl("p", "Keputusan Admin (" + sg.diputuskanPada + "): " + sg.keputusanAdmin + (sg.catatanAdmin ? " — " + sg.catatanAdmin : ""), "hint"));
        }
      }

      wadah.appendChild(kS);
    }
  }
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

    var kls = "badge-tunggu";
    if (p.status === "deal" || p.status === "dikerjakan" || p.status === "selesai") kls = "badge-ok";
    else if (p.status === "negosiasi" || p.status === "menunggu_verifikasi") kls = "badge-nego";
    else if (p.status === "dibatalkan" || p.status === "sengketa" || p.status === "refund") kls = "badge-tolak";
    atas.appendChild(buatEl("span", p.status.toUpperCase(), "badge " + kls));
    kartu.appendChild(atas);

    var infoBayar = "Belum dibayar";
    if (p.pembayaran && p.pembayaran.pembatalan) {
      infoBayar = "Dibatalkan (" + p.pembayaran.pembatalan.alasan + ")";
    } else if (p.pembayaran && p.pembayaran.metode) {
      infoBayar = p.pembayaran.metode + " — " + p.pembayaran.status;
    }

    var det = buatEl("div", "", "detail-grid");
    det.appendChild(buatEl("div", "Jumlah pengrajin menawar: " + p.penawaran.length));
    det.appendChild(buatEl("div", "Pemenang deal: " + (p.pemenang ? p.pemenang.pengrajinNama + " (" + formatRupiah(p.pemenang.hargaFinal) + ")" : "Belum deal")));
    det.appendChild(buatEl("div", "Pembayaran Escrow: " + infoBayar));
    det.appendChild(buatEl("div", "Tahap pengerjaan: " + (p.status === "dikerjakan" || p.status === "selesai" ? TAHAP_PROGRES[p.progres] : "-")));
    kartu.appendChild(det);

    if (p.pembayaran && p.pembayaran.buktiUrl) {
      var pvB = buatEl("div", "", "preview-foto");
      var imB = document.createElement("img");
      imB.src = p.pembayaran.buktiUrl;
      imB.alt = "Bukti transfer";
      imB.style.cursor = "pointer";
      imB.onclick = (function (u, kd) { return function () { bukaFotoLightbox(u, "Bukti Transfer " + kd); }; })(p.pembayaran.buktiUrl, p.kode);
      pvB.appendChild(imB);
      kartu.appendChild(pvB);
    }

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
    kiri.appendChild(buatEl("div", u.email + " • Kota: " + (u.kota || "-") + (u.telepon ? " • WA: " + u.telepon : ""), "meta"));
    if (u.alamat) kiri.appendChild(buatEl("div", "Alamat: " + u.alamat, "meta"));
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
  else if (tabAdmin === "escrow") renderEscrowDanSengketa(wadah, pesanan);
  else if (tabAdmin === "pesanan") renderPantauPesanan(wadah, pesanan);
  else if (tabAdmin === "pengguna") renderDaftarPengguna(wadah, users);
}

document.addEventListener("DOMContentLoaded", tampilAdmin);
