// dashboard pengrajin (pengrajin.html)

jagaHalaman("pengrajin");

var tabPengrajin = "masuk";
var _fotoProgresSementara = [];
var _fotoPortoSementara = [];
var _kayuProfilTerpilih = [];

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
      img.style.cursor = "pointer";
      img.onclick = (function (u) { return function () { bukaFotoLightbox(u, p.kode + " — Referensi Customer"); }; })(src);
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
    return t !== null && (p.status === "negosiasi" || p.status === "menunggu" || p.status === "dibatalkan" || t.status === "ditolak");
  });

  if (listNego.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada negosiasi aktif. Ambil pesanan di tab \"Orderan Masuk\" untuk mulai menawar.", "kosong"));
    return;
  }

  for (var i = listNego.length - 1; i >= 0; i--) {
    var p = listNego[i];
    var t = cariTawaranSaya(p, saya.email);
    var isGiliran = (t.status === "aktif" && t.giliran === "pengrajin" && p.status !== "dibatalkan");

    var badgeTeks = "Menunggu Customer";
    var badgeKls = "badge-tunggu";
    if (p.status === "dibatalkan") { badgeTeks = "Dibatalkan Customer"; badgeKls = "badge-tolak"; }
    else if (isGiliran) { badgeTeks = "Customer Mengajukan Nego!"; badgeKls = "badge-nego"; }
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
    } else if (t.status === "aktif" && p.status !== "dibatalkan") {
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
    var label = "Sedang Dikerjakan";
    var badgeCls = "badge-ok";
    if (p.status === "deal") { label = "Deal — Menunggu Bayar"; badgeCls = "badge-nego"; }
    else if (p.status === "menunggu_verifikasi") { label = "Menunggu Verifikasi Escrow"; badgeCls = "badge-nego"; }
    else if (p.status === "selesai") { label = "Selesai"; badgeCls = "badge-ok"; }
    else if (p.status === "sengketa") { label = "Dalam Sengketa"; badgeCls = "badge-tolak"; }
    else if (p.status === "refund") { label = "Refund Disetujui"; badgeCls = "badge-tolak"; }
    else if (p.status === "dibatalkan") { label = "Dibatalkan"; badgeCls = "badge-tolak"; }

    var kartu = buatHeaderDanDetailOrder(p, label, badgeCls);

    var wrap = buatEl("div", "", "progres-wrap");
    wrap.appendChild(buatEl("strong", "Harga Deal: " + formatRupiah(p.pemenang.hargaFinal) + " • Estimasi: " + p.pemenang.estimasi));

    if (p.status === "deal") {
      wrap.appendChild(buatEl("p", "Menunggu customer mengunggah bukti pembayaran Escrow sebelum pengerjaan dimulai.", "hint"));
    } else if (p.status === "menunggu_verifikasi") {
      wrap.appendChild(buatEl("p", "Customer sudah mengunggah bukti transfer. Menunggu Admin KanuKai memverifikasi dana Escrow sebelum kamu mulai bekerja.", "hint"));
    } else if (p.status === "dibatalkan") {
      wrap.appendChild(buatEl("p", "Pesanan ini telah dibatalkan.", "hint"));
    } else {
      var steps = buatEl("div", "", "progres-steps");
      TAHAP_PROGRES.forEach(function (namaTahap, idx) {
        var cls = "p-step";
        if (idx < p.progres || p.status === "selesai") cls += " selesai";
        else if (idx === p.progres) cls += " aktif";
        steps.appendChild(buatEl("div", (idx + 1) + ". " + namaTahap, cls));
      });
      wrap.appendChild(steps);

      if (Array.isArray(p.pemenang.progresFoto) && p.pemenang.progresFoto.length > 0) {
        var dokBox = buatEl("div", "", "progres-galeri");
        dokBox.appendChild(buatEl("strong", "Dokumentasi Progres Terunggah:"));
        p.pemenang.progresFoto.forEach(function (entry) {
          var itemDok = buatEl("div", "", "progres-dok-item");
          itemDok.appendChild(buatEl("div", "Tahap " + (entry.tahapIndex + 1) + ": " + entry.tahapNama + " • " + entry.waktu, "meta"));
          if (entry.catatan) itemDok.appendChild(buatEl("p", entry.catatan));
          if (Array.isArray(entry.foto) && entry.foto.length > 0) {
            var gal = buatEl("div", "", "preview-foto");
            entry.foto.forEach(function (src) {
              var im = document.createElement("img");
              im.src = src;
              im.alt = "Foto progres";
              im.style.cursor = "pointer";
              im.onclick = (function (u, tn) { return function () { bukaFotoLightbox(u, p.kode + " — " + tn); }; })(src, entry.tahapNama);
              gal.appendChild(im);
            });
            itemDok.appendChild(gal);
          }
          dokBox.appendChild(itemDok);
        });
        wrap.appendChild(dokBox);
      }

      if (p.status === "dikerjakan") {
        var aksiProg = buatEl("div", "", "aksi-nego");
        var btnDokSaatIni = buatEl("button", "📸 Unggah Foto Tahap: " + TAHAP_PROGRES[p.progres], "btn btn-garis btn-kecil");
        btnDokSaatIni.type = "button";
        btnDokSaatIni.onclick = (function (pes) {
          return function () { bukaModalProgres(pes, pes.progres, false); };
        })(p);
        aksiProg.appendChild(btnDokSaatIni);

        if (p.progres < TAHAP_PROGRES.length - 1) {
          var tahapBerikut = p.progres + 1;
          var btnNext = buatEl("button", "Lanjut ke Tahap: " + TAHAP_PROGRES[tahapBerikut] + " (+ Foto) →", "btn btn-hijau btn-kecil");
          btnNext.type = "button";
          btnNext.onclick = (function (pes, tBaru) {
            return function () { bukaModalProgres(pes, tBaru, true); };
          })(p, tahapBerikut);
          aksiProg.appendChild(btnNext);
        }
        wrap.appendChild(aksiProg);
      }

      if (p.pemenang.sengketa) {
        var sg = p.pemenang.sengketa;
        var sgBox = buatEl("div", "", "peringatan");
        sgBox.style.marginBottom = "0";
        sgBox.appendChild(buatEl("strong", "⚖️ Sengketa Customer: " + sg.jenis + " (" + sg.status.toUpperCase() + ")"));
        sgBox.appendChild(buatEl("div", "Alasan Customer: " + sg.alasan));
        if (sg.buktiUrl) {
          var gSg = buatEl("div", "", "preview-foto");
          gSg.style.marginTop = "8px";
          var iSg = document.createElement("img");
          iSg.src = sg.buktiUrl;
          iSg.alt = "Bukti sengketa";
          iSg.style.cursor = "pointer";
          iSg.onclick = (function (u) { return function () { bukaFotoLightbox(u, "Bukti Sengketa " + p.kode); }; })(sg.buktiUrl);
          gSg.appendChild(iSg);
          sgBox.appendChild(gSg);
        }

        if (sg.tanggapanPengrajin) {
          sgBox.appendChild(buatEl("div", "Tanggapan Kamu: " + sg.tanggapanPengrajin + " (" + sg.waktuTanggapan + ")"));
        } else if (p.status === "sengketa") {
          var boxTanggapan = buatEl("div", "", "form-nego-inline buka");
          boxTanggapan.style.marginTop = "10px";
          var inpT = document.createElement("input");
          inpT.type = "text";
          inpT.placeholder = "Tulis klarifikasi / tanggapan untuk Admin & Customer...";
          var btnKirimT = buatEl("button", "Kirim Tanggapan", "btn btn-kayu btn-kecil");
          btnKirimT.type = "button";
          btnKirimT.onclick = (function (pesId, inpEl) {
            return function () {
              var teks = inpEl.value.trim();
              if (!teks) {
                tampilToast("Tulis tanggapan terlebih dahulu.", "error");
                return;
              }
              if (tanggapiSengketaPengrajin(pesId, teks)) {
                tampilToast("Tanggapan sengketa terkirim ke Admin & Customer.", "sukses");
                tampilDashboardPengrajin();
              }
            };
          })(p.id, inpT);
          boxTanggapan.appendChild(inpT);
          boxTanggapan.appendChild(btnKirimT);
          sgBox.appendChild(boxTanggapan);
        }

        if (sg.keputusanAdmin) {
          sgBox.appendChild(buatEl("div", "Keputusan Admin: " + sg.keputusanAdmin + (sg.catatanAdmin ? " — " + sg.catatanAdmin : "")));
        }
        wrap.appendChild(sgBox);
      }

      if (p.ulasan) {
        wrap.appendChild(buatEl("p", "Ulasan Customer: ★ " + p.ulasan.rating + "/5 — \"" + p.ulasan.komentar + "\"", "hint"));
      }
    }

    kartu.appendChild(wrap);
    wadah.appendChild(kartu);
  }
}

// modal foto progres pengerjaan

function bukaModalProgres(p, tahapTarget, naikTahap) {
  _fotoProgresSementara = [];
  document.getElementById("progres-pesanan-id").value = p.id;
  document.getElementById("progres-tahap-target").value = tahapTarget;
  document.getElementById("progres-catatan").value = "";
  document.getElementById("progres-foto-input").value = "";
  document.getElementById("preview-foto-progres").innerHTML = "";
  document.getElementById("info-foto-progres").textContent = "Customer akan melihat foto ini di halaman Progres Pesanan";
  document.getElementById("progres-modal-judul").textContent = naikTahap
    ? ("Update ke Tahap: " + TAHAP_PROGRES[tahapTarget])
    : ("Dokumentasi Tahap: " + TAHAP_PROGRES[tahapTarget]);
  document.getElementById("progres-modal-info").textContent =
    p.kode + " — " + p.judul + " • Customer: " + p.customerNama;
  document.getElementById("modal-progres").classList.add("terbuka");
}

function tutupModalProgres() {
  document.getElementById("modal-progres").classList.remove("terbuka");
}

function terimaFotoProgres(fileList) {
  unggahGambarStorage(fileList, "progres", 3, function (hasil) {
    _fotoProgresSementara = _fotoProgresSementara.concat(hasil).slice(0, 3);
    renderPreviewFotoArray("preview-foto-progres", _fotoProgresSementara, function (idx) {
      _fotoProgresSementara.splice(idx, 1);
      renderPreviewFotoArray("preview-foto-progres", _fotoProgresSementara, arguments.callee);
    });
    document.getElementById("info-foto-progres").textContent =
      _fotoProgresSementara.length > 0 ? (_fotoProgresSementara.length + " foto siap diunggah") : "Maksimal 3 foto";
  });
}

function renderPreviewFotoArray(containerId, list, onRemove) {
  var wadah = document.getElementById(containerId);
  if (!wadah) return;
  wadah.innerHTML = "";
  list.forEach(function (src, idx) {
    var item = buatEl("div", "", "foto-item");
    var img = document.createElement("img");
    img.src = src;
    img.alt = "Preview " + (idx + 1);
    item.appendChild(img);

    var btnH = buatEl("button", "✕", "foto-hapus");
    btnH.type = "button";
    btnH.onclick = function () {
      list.splice(idx, 1);
      renderPreviewFotoArray(containerId, list, onRemove);
    };
    item.appendChild(btnH);
    wadah.appendChild(item);
  });
}

function simpanUpdateProgresForm(event) {
  event.preventDefault();
  var id = Number(document.getElementById("progres-pesanan-id").value);
  var tahapTarget = Number(document.getElementById("progres-tahap-target").value);
  var catatan = document.getElementById("progres-catatan").value.trim();

  if (updateProgresPesanan(id, tahapTarget, _fotoProgresSementara, catatan)) {
    tutupModalProgres();
    tampilToast("Progres & dokumentasi berhasil diperbarui ke tahap: " + TAHAP_PROGRES[tahapTarget], "sukses");
    tampilDashboardPengrajin();
  }
}

// profil & manajemen portofolio layanan pengrajin

function toggleKayuProfil(nama) {
  var idx = _kayuProfilTerpilih.indexOf(nama);
  if (idx === -1) _kayuProfilTerpilih.push(nama);
  else _kayuProfilTerpilih.splice(idx, 1);
  renderChipKayuProfil();
}

function renderChipKayuProfil() {
  var wadah = document.getElementById("prof-kayu-chips");
  if (!wadah) return;
  wadah.innerHTML = "";
  DAFTAR_JENIS_KAYU_UMUM.forEach(function (k) {
    var aktif = _kayuProfilTerpilih.indexOf(k) !== -1;
    var chip = buatEl("button", k, "chip" + (aktif ? " aktif" : ""));
    chip.type = "button";
    chip.onclick = function () { toggleKayuProfil(k); };
    wadah.appendChild(chip);
  });
}

function bukaModalPortofolio(item) {
  _fotoPortoSementara = item && Array.isArray(item.foto) ? item.foto.slice() : [];
  document.getElementById("porto-id").value = item ? item.id : "";
  document.getElementById("porto-judul").value = item ? item.judul : "";
  document.getElementById("porto-kategori").value = item ? (item.kategori || "Pembuatan") : "Pembuatan";
  document.getElementById("porto-kayu").value = item ? (item.kayu || "Jati") : "Jati";
  document.getElementById("porto-harga-min").value = item ? (item.hargaMin || "") : "";
  document.getElementById("porto-harga-max").value = item ? (item.hargaMax || "") : "";
  document.getElementById("porto-estimasi").value = item ? (item.estimasi || "") : "";
  document.getElementById("porto-deskripsi").value = item ? (item.deskripsi || "") : "";
  document.getElementById("porto-foto-input").value = "";
  document.getElementById("porto-modal-judul").textContent = item ? "Sunting Karya Portofolio" : "Tambah Karya / Layanan Portofolio";
  renderPreviewFotoArray("preview-foto-porto", _fotoPortoSementara);
  document.getElementById("modal-portofolio").classList.add("terbuka");
}

function tutupModalPortofolio() {
  document.getElementById("modal-portofolio").classList.remove("terbuka");
}

function terimaFotoPorto(fileList) {
  unggahGambarStorage(fileList, "portofolio", 3, function (hasil) {
    _fotoPortoSementara = _fotoPortoSementara.concat(hasil).slice(0, 3);
    renderPreviewFotoArray("preview-foto-porto", _fotoPortoSementara);
  });
}

async function simpanPortofolioForm(event) {
  event.preventDefault();
  var sesi = ambilSesi();
  if (!sesi) return;
  var saya = cariUserByEmail(sesi.email);
  if (!saya) return;

  var id = document.getElementById("porto-id").value;
  var judul = document.getElementById("porto-judul").value.trim();
  var kategori = document.getElementById("porto-kategori").value;
  var kayu = document.getElementById("porto-kayu").value;
  var hargaMin = Number(document.getElementById("porto-harga-min").value) || 0;
  var hargaMax = Number(document.getElementById("porto-harga-max").value) || hargaMin;
  var estimasi = document.getElementById("porto-estimasi").value.trim();
  var deskripsi = document.getElementById("porto-deskripsi").value.trim();

  if (hargaMax < hargaMin) hargaMax = hargaMin;

  if (!Array.isArray(saya.portofolio)) saya.portofolio = [];
  var itemBaru = {
    id: id || ("prt-" + Date.now()),
    judul: judul,
    kategori: kategori,
    kayu: kayu,
    hargaMin: hargaMin,
    hargaMax: hargaMax,
    estimasi: estimasi,
    deskripsi: deskripsi,
    foto: _fotoPortoSementara.slice()
  };

  if (id) {
    for (var i = 0; i < saya.portofolio.length; i++) {
      if (saya.portofolio[i].id === id) {
        saya.portofolio[i] = itemBaru;
        break;
      }
    }
  } else {
    saya.portofolio.push(itemBaru);
  }

  var res = await simpanSatuUser(saya);
  if (!res.ok) {
    tampilToast("Gagal menyimpan portofolio: " + res.error, "error");
    return;
  }

  tutupModalPortofolio();
  tampilToast("Portofolio layanan berhasil disimpan!", "sukses");
  tampilDashboardPengrajin();
}

async function hapusPortofolioItem(portoId) {
  if (!confirm("Hapus karya ini dari portofolio?")) return;
  var sesi = ambilSesi();
  var saya = cariUserByEmail(sesi.email);
  if (!saya || !Array.isArray(saya.portofolio)) return;

  saya.portofolio = saya.portofolio.filter(function (x) { return x.id !== portoId; });
  var res = await simpanSatuUser(saya);
  if (res.ok) {
    tampilToast("Item portofolio dihapus.");
    tampilDashboardPengrajin();
  }
}

function renderProfilPengrajin(wadah, saya) {
  _kayuProfilTerpilih = Array.isArray(saya.spesialisasiKayu) ? saya.spesialisasiKayu.slice() : [];

  var form = buatEl("form", "", "form");
  form.onsubmit = async function (e) {
    e.preventDefault();
    saya.kota = document.getElementById("prof-kota").value.trim();
    saya.keahlian = document.getElementById("prof-keahlian").value.trim();
    saya.pengalaman = document.getElementById("prof-pengalaman").value.trim();
    saya.deskripsi = document.getElementById("prof-deskripsi").value.trim();
    saya.hargaMin = Number(document.getElementById("prof-harga-min").value) || 0;
    saya.hargaMax = Number(document.getElementById("prof-harga-max").value) || saya.hargaMin;
    saya.spesialisasiKayu = _kayuProfilTerpilih.slice();

    var res = await simpanSatuUser(saya);
    if (res.ok) {
      tampilToast("Profil & spesialisasi pengrajin berhasil diperbarui!", "sukses");
      tampilDashboardPengrajin();
    } else {
      tampilToast("Gagal menyimpan: " + res.error, "error");
    }
  };

  form.innerHTML =
    '<div class="item-atas">' +
      '<div><h3>Edit Profil Publik &amp; Keahlian</h3>' +
      '<p style="font-size:13px; color:var(--muted);">Informasi ini tampil di Beranda &amp; hasil pencarian setelah akun diverifikasi Admin.</p></div>' +
      '<button type="button" class="btn btn-garis btn-kecil" onclick="bukaPengaturanProfil(\'profil\')">Foto, Nama, WA &amp; Alamat</button>' +
    '</div>' +
    '<div class="row">' +
      '<div class="field"><label>Kota / Domisili</label><input id="prof-kota" required></div>' +
      '<div class="field"><label>Keahlian Utama</label><input id="prof-keahlian" required></div>' +
      '<div class="field"><label>Pengalaman</label><input id="prof-pengalaman" required></div>' +
    '</div>' +
    '<div class="row-2">' +
      '<div class="field"><label>Kisaran Harga Mulai (Rp)</label><input id="prof-harga-min" type="number" min="0" step="50000" placeholder="Contoh: 750000"></div>' +
      '<div class="field"><label>Kisaran Harga Maksimal (Rp)</label><input id="prof-harga-max" type="number" min="0" step="50000" placeholder="Contoh: 10000000"></div>' +
    '</div>' +
    '<div class="field"><label>Spesialisasi Jenis Kayu</label><div class="filter-bar" id="prof-kayu-chips"></div></div>' +
    '<div class="field"><label>Deskripsi Singkat</label><textarea id="prof-deskripsi" rows="3"></textarea></div>' +
    '<button type="submit" class="btn">Simpan Perubahan Profil</button>';

  wadah.appendChild(form);
  document.getElementById("prof-kota").value = saya.kota || "";
  document.getElementById("prof-keahlian").value = saya.keahlian || "";
  document.getElementById("prof-pengalaman").value = saya.pengalaman || "";
  document.getElementById("prof-harga-min").value = saya.hargaMin || "";
  document.getElementById("prof-harga-max").value = saya.hargaMax || "";
  document.getElementById("prof-deskripsi").value = saya.deskripsi || "";
  renderChipKayuProfil();

  // Bagian Portofolio Karya & Layanan
  var portoWrap = buatEl("div", "", "item");
  var portoHead = buatEl("div", "", "item-atas");
  var kiriPorto = buatEl("div");
  kiriPorto.appendChild(buatEl("h3", "Katalog Portofolio Karya & Layanan (" + (saya.portofolio ? saya.portofolio.length : 0) + ")"));
  kiriPorto.appendChild(buatEl("div", "Tampilkan contoh hasil karyamu beserta kisaran harga dan jenis kayu di profil publik.", "meta"));
  portoHead.appendChild(kiriPorto);

  var btnTambahPorto = buatEl("button", "+ Tambah Karya / Layanan", "btn btn-hijau btn-kecil");
  btnTambahPorto.type = "button";
  btnTambahPorto.onclick = function () { bukaModalPortofolio(null); };
  portoHead.appendChild(btnTambahPorto);
  portoWrap.appendChild(portoHead);

  if (!Array.isArray(saya.portofolio) || saya.portofolio.length === 0) {
    portoWrap.appendChild(buatEl("p", "Belum ada karya di portofolio. Klik \"+ Tambah Karya / Layanan\" untuk mulai memamerkan katalog bengkelmu.", "hint"));
  } else {
    var gridPorto = buatEl("div", "", "porto-grid");
    saya.portofolio.forEach(function (pt) {
      var card = buatEl("div", "", "porto-card");
      if (Array.isArray(pt.foto) && pt.foto.length > 0) {
        var img = document.createElement("img");
        img.src = pt.foto[0];
        img.alt = pt.judul;
        img.className = "porto-thumb";
        img.style.cursor = "pointer";
        img.onclick = (function (u, t) { return function () { bukaFotoLightbox(u, t); }; })(pt.foto[0], pt.judul);
        card.appendChild(img);
      }
      var body = buatEl("div", "", "porto-body");
      body.appendChild(buatEl("span", (pt.kategori || "Pembuatan") + " • Kayu " + (pt.kayu || "-"), "badge badge-tunggu"));
      body.appendChild(buatEl("h4", pt.judul));
      var kisaran = formatRupiah(pt.hargaMin) + (pt.hargaMax > pt.hargaMin ? (" – " + formatRupiah(pt.hargaMax)) : "");
      body.appendChild(buatEl("div", kisaran + " • Estimasi " + (pt.estimasi || "-"), "porto-harga"));
      if (pt.deskripsi) body.appendChild(buatEl("p", pt.deskripsi, "meta"));

      var aksiP = buatEl("div", "", "aksi-nego");
      aksiP.style.marginTop = "8px";
      var btnEdit = buatEl("button", "✎ Edit", "btn btn-garis btn-kecil");
      btnEdit.type = "button";
      btnEdit.onclick = (function (item) { return function () { bukaModalPortofolio(item); }; })(pt);
      var btnHapus = buatEl("button", "✕ Hapus", "btn btn-bahaya btn-kecil");
      btnHapus.type = "button";
      btnHapus.onclick = (function (pid) { return function () { hapusPortofolioItem(pid); }; })(pt.id);
      aksiP.appendChild(btnEdit);
      aksiP.appendChild(btnHapus);
      body.appendChild(aksiP);

      card.appendChild(body);
      gridPorto.appendChild(card);
    });
    portoWrap.appendChild(gridPorto);
  }

  wadah.appendChild(portoWrap);
}

function tampilDashboardPengrajin() {
  var sesi = ambilSesi();
  var saya = cariUserByEmail(sesi.email);
  if (!saya) return;
  var daftar = ambilPesanan();

  var info = document.getElementById("info-status");
  if (saya && !saya.verified) {
    info.textContent = "Akun pengrajin kamu belum diverifikasi oleh Admin KanuKai. Kamu bisa melengkapi profil & portofolio dulu, namun belum bisa mengambil orderan.";
    info.style.display = "block";
  } else {
    info.style.display = "none";
  }

  var jTersedia = 0, jNego = 0, jProyek = 0;
  daftar.forEach(function (p) {
    var t = cariTawaranSaya(p, saya.email);
    if ((p.status === "menunggu" || p.status === "negosiasi") && !t) jTersedia++;
    if (t && t.status === "aktif" && p.status !== "dibatalkan") jNego++;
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
