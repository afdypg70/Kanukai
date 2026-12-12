// dashboard pengrajin (pengrajin.html)

jagaHalaman("pengrajin");

var tabPengrajin = "masuk";

function gantiTabPengrajin(tab) {
  tabPengrajin = tab;
  var btns = document.querySelectorAll("#tabs-pengrajin .tab-btn");
  btns.forEach(function (b) {
    b.classList.toggle("aktif", b.getAttribute("data-tab") === tab);
  });
  tampilDashboardPengrajin();
}

function cariTawaranSaya(pesanan, email) {
  for (var i = 0; i < pesanan.penawaran.length; i++) {
    if (pesanan.penawaran[i].pengrajinEmail === email) {
      return pesanan.penawaran[i];
    }
  }
  return null;
}

function buatHeaderDanDetailOrder(p, badgeTeks, badgeKelas) {
  var kartu = buatEl("div", "", "item");
  var atas = buatEl("div", "", "item-atas");
  var kiri = buatEl("div");
  var h3 = buatEl("h3");
  h3.appendChild(buatEl("span", p.kode, "kode-pesanan"));
  h3.appendChild(document.createTextNode(p.layanan + ": " + p.judul));
  kiri.appendChild(h3);
  kiri.appendChild(buatEl("div", "Customer: " + p.customerNama + " • " + p.tanggal + " • " + p.penawaran.length + " pengrajin menawar", "meta"));
  atas.appendChild(kiri);
  atas.appendChild(buatEl("span", badgeTeks, "badge " + badgeKelas));
  kartu.appendChild(atas);

  var det = buatEl("div", "", "detail-grid");
  p.detail.forEach(function (d) { det.appendChild(buatEl("div", d)); });
  kartu.appendChild(det);

  if (p.foto && p.foto.length > 0) {
    var fotoBox = buatEl("div", "", "preview-foto");
    p.foto.forEach(function (src) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = "Foto referensi customer";
      fotoBox.appendChild(img);
    });
    kartu.appendChild(fotoBox);
  }

  return kartu;
}

function renderOrderanMasuk(wadah, daftar, saya) {
  var terbuka = daftar.filter(function (p) {
    var masihBuka = (p.status === "menunggu" || p.status === "negosiasi");
    var belumDitawar = (cariTawaranSaya(p, saya.email) === null);
    return masihBuka && belumDitawar;
  });

  if (terbuka.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada orderan baru yang tersedia. Pesanan yang sudah kamu tawar berpindah ke tab \"Negosiasi Saya\".", "kosong"));
    return;
  }

  for (var i = terbuka.length - 1; i >= 0; i--) {
    var p = terbuka[i];
    var kartu = buatHeaderDanDetailOrder(p, "Orderan Terbuka", "badge-tunggu");

    if (saya.verified) {
      var baris = buatEl("div", "", "baris-tawar");
      var inpHarga = document.createElement("input");
      inpHarga.type = "number";
      inpHarga.min = "10000";
      inpHarga.step = "50000";
      inpHarga.placeholder = "Penawaran harga (Rp), contoh: 1850000";

      var inpEst = document.createElement("input");
      inpEst.type = "text";
      inpEst.placeholder = "Estimasi pengerjaan, contoh: 14 hari";

      var btnAmbil = buatEl("button", "Ambil & Kirim Penawaran", "btn");
      btnAmbil.type = "button";
      btnAmbil.onclick = (function (pesId, elH, elE) {
        return function () {
          var h = Number(elH.value);
          var e = elE.value.trim();
          if (!h || h < 10000) {
            tampilToast("Isi nominal harga penawaran minimal Rp10.000.", "error");
            return;
          }
          if (!e) {
            tampilToast("Isi estimasi waktu pengerjaan dulu.", "error");
            return;
          }
          if (ajukanPenawaranAwal(pesId, h, e)) {
            tampilToast("Penawaran berhasil dikirim ke customer!", "sukses");
            gantiTabPengrajin("nego");
          }
        };
      })(p.id, inpHarga, inpEst);

      baris.appendChild(inpHarga);
      baris.appendChild(inpEst);
      baris.appendChild(btnAmbil);
      kartu.appendChild(baris);
    } else {
      kartu.appendChild(buatEl("p", "Menunggu verifikasi Admin sebelum kamu bisa mengambil orderan ini.", "hint"));
    }

    wadah.appendChild(kartu);
  }
}

function renderNegosiasiSaya(wadah, daftar, saya) {
  var listNego = daftar.filter(function (p) {
    var t = cariTawaranSaya(p, saya.email);
    return t !== null && (p.status === "negosiasi" || p.status === "menunggu" || t.status === "ditolak");
  });

  if (listNego.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada negosiasi aktif. Ambil pesanan di tab \"Orderan Masuk\" untuk mulai menawar.", "kosong"));
    return;
  }

  for (var i = listNego.length - 1; i >= 0; i--) {
    var p = listNego[i];
    var t = cariTawaranSaya(p, saya.email);
    var isGiliran = (t.status === "aktif" && t.giliran === "pengrajin");

    var badgeTeks = "Menunggu Customer";
    var badgeKls = "badge-tunggu";
    if (isGiliran) { badgeTeks = "Customer Mengajukan Nego!"; badgeKls = "badge-nego"; }
    else if (t.status === "ditolak") { badgeTeks = "Penawaran Ditolak"; badgeKls = "badge-tolak"; }

    var kartu = buatHeaderDanDetailOrder(p, badgeTeks, badgeKls);

    var offerBox = buatEl("div", "", "offer-card" + (isGiliran ? " giliran-kamu" : (t.status === "ditolak" ? " ditolak" : "")));
    var head = buatEl("div", "", "offer-head");
    head.appendChild(buatEl("div", "Estimasi kamu: " + t.estimasi, "meta"));
    head.appendChild(buatEl("div", "Harga Terakhir: " + formatRupiah(t.harga), "offer-price"));
    offerBox.appendChild(head);

    var riwayatBox = buatEl("div", "", "riwayat-nego");
    t.riwayat.forEach(function (r) {
      var baris = buatEl("div", "", "riwayat-baris");
      var kiri = buatEl("span", (r.oleh === "pengrajin" ? "Kamu" : r.nama) + " — " + r.aksi + ": ");
      kiri.appendChild(buatEl("strong", formatRupiah(r.harga)));
      baris.appendChild(kiri);
      baris.appendChild(buatEl("span", r.waktu));
      riwayatBox.appendChild(baris);
    });
    offerBox.appendChild(riwayatBox);

    if (t.status === "aktif") {
      offerBox.appendChild(buatEl("div", "Nego terpakai — kamu: " + hitungNego(t, "pengrajin") + "/" + MAKS_NEGO + " • customer: " + hitungNego(t, "customer") + "/" + MAKS_NEGO, "meta"));
    }

    if (isGiliran) {
      var sisa = sisaNego(t, "pengrajin");
      var aksi = buatEl("div", "", "aksi-nego");

      var btnTerima = buatEl("button", "✓ Terima Harga Customer", "btn btn-hijau btn-kecil");
      btnTerima.type = "button";
      btnTerima.onclick = (function (pesId, tawId, hrg) {
        return function () {
          if (confirm("Setujui harga nego customer sebesar " + formatRupiah(hrg) + "?")) {
            responNegosiasi(pesId, tawId, "terima");
            tampilToast("Deal tercapai! Menunggu pembayaran Escrow customer.", "sukses");
            gantiTabPengrajin("proyek");
          }
        };
      })(p.id, t.id, t.harga);

      var formNego = buatEl("div", "", "form-nego-inline");
      var inputNego = document.createElement("input");
      inputNego.type = "number";
      inputNego.min = "10000";
      inputNego.step = "50000";
      inputNego.placeholder = "Masukkan harga nego balik (Rp)";

      var btnKirim = buatEl("button", "Kirim Nego Balik", "btn btn-kayu btn-kecil");
      btnKirim.type = "button";
      btnKirim.onclick = (function (pesId, tawId, inp) {
        return function () {
          var val = Number(inp.value);
          if (!val || val < 10000) {
            tampilToast("Masukkan nominal harga minimal Rp10.000.", "error");
            return;
          }
          responNegosiasi(pesId, tawId, "nego", val);
          tampilToast("Harga nego balik " + formatRupiah(val) + " dikirim ke customer.", "sukses");
          tampilDashboardPengrajin();
        };
      })(p.id, t.id, inputNego);

      var saranBox = buatEl("div", "", "nego-saran");
      saranBox.appendChild(buatEl("span", "Saran cepat:"));
      [5, 10].forEach(function (persen) {
        var hargaSaran = Math.round((t.harga * (100 + persen) / 100) / 10000) * 10000;
        var chip = buatEl("button", "+" + persen + "% (" + formatRupiah(hargaSaran) + ")", "saran-chip");
        chip.type = "button";
        chip.onclick = (function (inp, h) { return function () { inp.value = h; }; })(inputNego, hargaSaran);
        saranBox.appendChild(chip);
      });

      formNego.appendChild(inputNego);
      formNego.appendChild(btnKirim);
      formNego.appendChild(saranBox);

      var btnNego = buatEl("button", "⇄ Nego Balik (sisa " + sisa + "x)", "btn btn-garis btn-kecil");
      btnNego.type = "button";
      btnNego.onclick = (function (fn, inp) {
        return function () {
          fn.classList.toggle("buka");
          if (fn.classList.contains("buka")) inp.focus();
        };
      })(formNego, inputNego);

      var btnTolak = buatEl("button", "✕ Tolak", "btn btn-bahaya btn-kecil");
      btnTolak.type = "button";
      btnTolak.onclick = (function (pesId, tawId) {
        return function () {
          if (confirm("Tolak dan akhiri negosiasi untuk pesanan ini?")) {
            responNegosiasi(pesId, tawId, "tolak");
            tampilToast("Negosiasi diakhiri.");
            tampilDashboardPengrajin();
          }
        };
      })(p.id, t.id);

      aksi.appendChild(btnTerima);
      if (sisa > 0) aksi.appendChild(btnNego);
      aksi.appendChild(btnTolak);
      offerBox.appendChild(aksi);
      if (sisa > 0) {
        offerBox.appendChild(formNego);
      } else {
        offerBox.appendChild(buatEl("p", "Batas nego kamu sudah habis (" + MAKS_NEGO + " dari " + MAKS_NEGO + "). Pilih Terima atau Tolak harga customer.", "hint"));
      }
    } else if (t.status === "aktif") {
      offerBox.appendChild(buatEl("p", "Penawaranmu sedang ditinjau oleh customer. Tunggu customer memilih Terima, Tolak, atau Nego.", "hint"));
    }

    kartu.appendChild(offerBox);
    wadah.appendChild(kartu);
  }
}

function renderProyekAktif(wadah, daftar, saya) {
  var proyek = daftar.filter(function (p) {
    return p.pemenang && p.pemenang.pengrajinEmail === saya.email;
  });

  if (proyek.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada proyek yang deal. Setelah customer menyetujui penawaranmu, proyek akan muncul di sini.", "kosong"));
    return;
  }

  for (var i = proyek.length - 1; i >= 0; i--) {
    var p = proyek[i];
    var label = p.status === "deal" ? "Deal — Menunggu Bayar" : (p.status === "selesai" ? "Selesai" : "Sedang Dikerjakan");
    var kartu = buatHeaderDanDetailOrder(p, label, p.status === "deal" ? "badge-nego" : "badge-ok");

    var wrap = buatEl("div", "", "progres-wrap");
    wrap.appendChild(buatEl("strong", "Harga Deal: " + formatRupiah(p.pemenang.hargaFinal) + " • Estimasi: " + p.pemenang.estimasi));

    if (p.status === "deal") {
      wrap.appendChild(buatEl("p", "Menunggu customer melakukan pembayaran aman ke Escrow KanuKai sebelum pengerjaan dimulai.", "hint"));
    } else {
      var steps = buatEl("div", "", "progres-steps");
      TAHAP_PROGRES.forEach(function (namaTahap, idx) {
        var cls = "p-step";
        if (idx < p.progres || p.status === "selesai") cls += " selesai";
        else if (idx === p.progres) cls += " aktif";
        steps.appendChild(buatEl("div", (idx + 1) + ". " + namaTahap, cls));
      });
      wrap.appendChild(steps);

      if (p.status === "dikerjakan" && p.progres < TAHAP_PROGRES.length - 1) {
        var tahapBerikut = p.progres + 1;
        var btnNext = buatEl("button", "Update ke Tahap: " + TAHAP_PROGRES[tahapBerikut] + " →", "btn btn-hijau btn-kecil");
        btnNext.type = "button";
        btnNext.onclick = (function (pesId, tBaru) {
          return function () {
            updateProgresPesanan(pesId, tBaru);
            tampilToast("Progres diperbarui ke: " + TAHAP_PROGRES[tBaru], "sukses");
            tampilDashboardPengrajin();
          };
        })(p.id, tahapBerikut);
        wrap.appendChild(btnNext);
      }

      if (p.ulasan) {
        wrap.appendChild(buatEl("p", "Ulasan Customer: ★ " + p.ulasan.rating + "/5 — \"" + p.ulasan.komentar + "\"", "hint"));
      }
    }

    kartu.appendChild(wrap);
    wadah.appendChild(kartu);
  }
}

function renderProfilPengrajin(wadah, saya) {
  var form = buatEl("form", "", "form");
  form.onsubmit = function (e) {
    e.preventDefault();
    var users = ambilUsers();
    for (var i = 0; i < users.length; i++) {
      if (users[i].email === saya.email) {
        users[i].kota = document.getElementById("prof-kota").value.trim();
        users[i].keahlian = document.getElementById("prof-keahlian").value.trim();
        users[i].pengalaman = document.getElementById("prof-pengalaman").value.trim();
        users[i].deskripsi = document.getElementById("prof-deskripsi").value.trim();
      }
    }
    simpanUsers(users);
    tampilToast("Profil pengrajin berhasil diperbarui!", "sukses");
    tampilDashboardPengrajin();
  };

  form.innerHTML =
    '<h3>Edit Profil Publik Pengrajin</h3>' +
    '<p style="font-size:13px; color:var(--muted);">Informasi ini tampil di halaman Beranda setelah akunmu diverifikasi Admin.</p>' +
    '<div class="row">' +
      '<div class="field"><label>Kota / Domisili</label><input id="prof-kota" required></div>' +
      '<div class="field"><label>Keahlian Utama</label><input id="prof-keahlian" required></div>' +
      '<div class="field"><label>Pengalaman</label><input id="prof-pengalaman" required></div>' +
    '</div>' +
    '<div class="field"><label>Deskripsi Singkat</label><textarea id="prof-deskripsi" rows="3"></textarea></div>' +
    '<button type="submit" class="btn">Simpan Perubahan Profil</button>';

  wadah.appendChild(form);
  document.getElementById("prof-kota").value = saya.kota || "";
  document.getElementById("prof-keahlian").value = saya.keahlian || "";
  document.getElementById("prof-pengalaman").value = saya.pengalaman || "";
  document.getElementById("prof-deskripsi").value = saya.deskripsi || "";
}

function tampilDashboardPengrajin() {
  var sesi = ambilSesi();
  var saya = cariUserByEmail(sesi.email);
  var daftar = ambilPesanan();

  var info = document.getElementById("info-status");
  if (saya && !saya.verified) {
    info.textContent = "Akun pengrajin kamu belum diverifikasi oleh Admin KanuKai. Kamu bisa melengkapi profil dulu, namun belum bisa mengambil orderan.";
    info.style.display = "block";
  } else {
    info.style.display = "none";
  }

  var jTersedia = 0, jNego = 0, jProyek = 0;
  daftar.forEach(function (p) {
    var t = cariTawaranSaya(p, saya.email);
    if ((p.status === "menunggu" || p.status === "negosiasi") && !t) jTersedia++;
    if (t && t.status === "aktif") jNego++;
    if (p.pemenang && p.pemenang.pengrajinEmail === saya.email) jProyek++;
  });

  document.getElementById("p-tersedia").textContent = jTersedia;
  document.getElementById("p-nego").textContent = jNego;
  document.getElementById("p-proyek").textContent = jProyek;
  document.getElementById("p-rating").textContent = saya.rating ? ("★ " + saya.rating) : "Baru";

  var wadah = document.getElementById("konten-pengrajin");
  wadah.innerHTML = "";

  if (tabPengrajin === "masuk") renderOrderanMasuk(wadah, daftar, saya);
  else if (tabPengrajin === "nego") renderNegosiasiSaya(wadah, daftar, saya);
  else if (tabPengrajin === "proyek") renderProyekAktif(wadah, daftar, saya);
  else if (tabPengrajin === "profil") renderProfilPengrajin(wadah, saya);
}

document.addEventListener("DOMContentLoaded", tampilDashboardPengrajin);