// dashboard customer + negosiasi (customer.html)

jagaHalaman("customer", "customer.html");

var tabCustomer = "semua";
var ratingTerpilih = 5;
var buktiBayarUrl = "";
var buktiSengketaUrl = "";

function gantiTabCustomer(tab) {
  tabCustomer = tab;
  var btns = document.querySelectorAll("#tabs-customer .tab-btn");
  btns.forEach(function (b) {
    b.classList.toggle("aktif", b.getAttribute("data-tab") === tab);
  });
  tampilPesananCustomer();
}

function labelStatusPesanan(status) {
  if (status === "menunggu") return { teks: "Menunggu Penawaran", kelas: "badge-tunggu" };
  if (status === "negosiasi") return { teks: "Sedang Negosiasi", kelas: "badge-nego" };
  if (status === "deal") return { teks: "Deal — Menunggu Bayar", kelas: "badge-ok" };
  if (status === "menunggu_verifikasi") return { teks: "Menunggu Verifikasi Admin", kelas: "badge-nego" };
  if (status === "dikerjakan") return { teks: "Sedang Dikerjakan", kelas: "badge-ok" };
  if (status === "selesai") return { teks: "Selesai", kelas: "badge-ok" };
  if (status === "dibatalkan") return { teks: "Dibatalkan", kelas: "badge-tolak" };
  if (status === "sengketa") return { teks: "Dalam Sengketa / Mediasi", kelas: "badge-tolak" };
  if (status === "refund") return { teks: "Dana Dikembalikan (Refund)", kelas: "badge-tolak" };
  return { teks: status, kelas: "badge-tunggu" };
}

function buatKartuPenawaranCustomer(p, t) {
  var isGiliran = (t.status === "aktif" && t.giliran === "customer" && p.status !== "dibatalkan");
  var kelas = "offer-card";
  if (t.status === "diterima") kelas += " diterima";
  else if (t.status === "ditolak") kelas += " ditolak";
  else if (isGiliran) kelas += " giliran-kamu";

  var card = buatEl("div", "", kelas);

  var head = buatEl("div", "", "offer-head");
  var infoPengrajin = buatEl("div");
  infoPengrajin.appendChild(buatEl("strong", t.pengrajinNama + " (" + (t.pengrajinKota || "Indonesia") + ")"));
  var subInfo = "Estimasi: " + t.estimasi + (t.pengrajinRating ? " • ★ " + t.pengrajinRating : "");
  infoPengrajin.appendChild(buatEl("div", subInfo, "meta"));
  head.appendChild(infoPengrajin);

  var kanan = buatEl("div");
  kanan.style.textAlign = "right";
  kanan.appendChild(buatEl("div", formatRupiah(t.harga), "offer-price"));

  var statusBadge = "Menunggu respon pengrajin";
  var kelasBadge = "badge-tunggu";
  if (t.status === "diterima") { statusBadge = "✓ Disepakati (DEAL)"; kelasBadge = "badge-ok"; }
  else if (t.status === "ditolak") { statusBadge = "Ditolak"; kelasBadge = "badge-tolak"; }
  else if (isGiliran) { statusBadge = "Giliran Kamu Merespon"; kelasBadge = "badge-nego"; }
  kanan.appendChild(buatEl("span", statusBadge, "badge " + kelasBadge));
  head.appendChild(kanan);
  card.appendChild(head);

  var riwayatBox = buatEl("div", "", "riwayat-nego");
  t.riwayat.forEach(function (r) {
    var baris = buatEl("div", "", "riwayat-baris");
    var teksKiri = (r.oleh === "customer" ? "Kamu" : r.nama) + " — " + r.aksi + ": ";
    var spanKiri = buatEl("span", teksKiri);
    spanKiri.appendChild(buatEl("strong", formatRupiah(r.harga)));
    baris.appendChild(spanKiri);
    baris.appendChild(buatEl("span", r.waktu));
    riwayatBox.appendChild(baris);
  });
  card.appendChild(riwayatBox);

  if (t.status === "aktif") {
    card.appendChild(buatEl("div", "Nego terpakai — kamu: " + hitungNego(t, "customer") + "/" + MAKS_NEGO + " • " + t.pengrajinNama + ": " + hitungNego(t, "pengrajin") + "/" + MAKS_NEGO, "meta"));
  }

  if (isGiliran) {
    var sisa = sisaNego(t, "customer");
    var aksi = buatEl("div", "", "aksi-nego");

    var btnTerima = buatEl("button", "✓ Terima Harga", "btn btn-hijau btn-kecil");
    btnTerima.type = "button";
    btnTerima.onclick = function () {
      if (confirm("Setujui penawaran " + formatRupiah(t.harga) + " dari " + t.pengrajinNama + "? Penawaran pengrajin lain akan otomatis ditutup.")) {
        responNegosiasi(p.id, t.id, "terima");
        tampilToast("Deal tercapai! Silakan lanjutkan pembayaran aman via Escrow.", "sukses");
        tampilPesananCustomer();
      }
    };

    var formNego = buatEl("div", "", "form-nego-inline");
    var inputNego = document.createElement("input");
    inputNego.type = "number";
    inputNego.min = "10000";
    inputNego.step = "50000";
    inputNego.placeholder = "Masukkan nominal nego (Rp)";

    var btnKirimNego = buatEl("button", "Kirim Nego", "btn btn-kayu btn-kecil");
    btnKirimNego.type = "button";
    btnKirimNego.onclick = function () {
      var val = Number(inputNego.value);
      if (!val || val < 10000) {
        tampilToast("Masukkan nominal harga nego minimal Rp10.000.", "error");
        return;
      }
      responNegosiasi(p.id, t.id, "nego", val);
      tampilToast("Harga nego " + formatRupiah(val) + " dikirim ke " + t.pengrajinNama + ".", "sukses");
      tampilPesananCustomer();
    };

    var saranBox = buatEl("div", "", "nego-saran");
    saranBox.appendChild(buatEl("span", "Saran cepat:"));
    [5, 10, 15].forEach(function (persen) {
      var hargaSaran = Math.max(10000, Math.round((t.harga * (100 - persen) / 100) / 10000) * 10000);
      var chip = buatEl("button", "-" + persen + "% (" + formatRupiah(hargaSaran) + ")", "saran-chip");
      chip.type = "button";
      chip.onclick = function () { inputNego.value = hargaSaran; };
      saranBox.appendChild(chip);
    });

    formNego.appendChild(inputNego);
    formNego.appendChild(btnKirimNego);
    formNego.appendChild(saranBox);

    var btnNego = buatEl("button", "⇄ Nego Harga Lain (sisa " + sisa + "x)", "btn btn-garis btn-kecil");
    btnNego.type = "button";
    btnNego.onclick = function () {
      formNego.classList.toggle("buka");
      if (formNego.classList.contains("buka")) inputNego.focus();
    };

    var btnTolak = buatEl("button", "✕ Tolak", "btn btn-bahaya btn-kecil");
    btnTolak.type = "button";
    btnTolak.onclick = function () {
      if (confirm("Tolak penawaran dari " + t.pengrajinNama + "?")) {
        responNegosiasi(p.id, t.id, "tolak");
        tampilToast("Penawaran ditolak.");
        tampilPesananCustomer();
      }
    };

    aksi.appendChild(btnTerima);
    if (sisa > 0) aksi.appendChild(btnNego);
    aksi.appendChild(btnTolak);
    card.appendChild(aksi);
    if (sisa > 0) {
      card.appendChild(formNego);
    } else {
      card.appendChild(buatEl("p", "Batas nego kamu sudah habis (" + MAKS_NEGO + " dari " + MAKS_NEGO + "). Pilih Terima atau Tolak penawaran ini.", "hint"));
    }
  } else if (t.status === "aktif" && t.giliran === "pengrajin") {
    card.appendChild(buatEl("p", "Harga nego kamu sudah terkirim. Menunggu " + t.pengrajinNama + " memilih Terima, Tolak, atau Nego Balik.", "hint"));
  }

  return card;
}

function buatBlokProgres(p) {
  var wrap = buatEl("div", "", "progres-wrap");
  var judul = buatEl("div", "", "nego-section-title");
  judul.appendChild(buatEl("span", "Progres Pengerjaan oleh " + p.pemenang.pengrajinNama));
  judul.appendChild(buatEl("span", "Harga Final: " + formatRupiah(p.pemenang.hargaFinal) + " (" + p.pemenang.estimasi + ")", "meta"));
  wrap.appendChild(judul);

  if (p.pembayaran && p.pembayaran.metode) {
    var payInfo = buatEl("div", "", "hint");
    payInfo.appendChild(document.createTextNode("Pembayaran: " + p.pembayaran.metode + " • " + p.pembayaran.status + " (" + p.pembayaran.tanggalBayar + ")"));
    if (p.pembayaran.buktiUrl) {
      var previewRow = buatEl("div", "", "preview-foto");
      previewRow.style.marginTop = "8px";
      var imgB = document.createElement("img");
      imgB.src = p.pembayaran.buktiUrl;
      imgB.alt = "Bukti pembayaran";
      imgB.style.cursor = "pointer";
      imgB.onclick = function () { bukaFotoLightbox(p.pembayaran.buktiUrl, "Bukti Pembayaran Escrow " + p.kode); };
      previewRow.appendChild(imgB);
      payInfo.appendChild(previewRow);
    }
    wrap.appendChild(payInfo);
  }

  var steps = buatEl("div", "", "progres-steps");
  TAHAP_PROGRES.forEach(function (namaTahap, idx) {
    var cls = "p-step";
    if (idx < p.progres || p.status === "selesai") cls += " selesai";
    else if (idx === p.progres) cls += " aktif";
    steps.appendChild(buatEl("div", (idx + 1) + ". " + namaTahap, cls));
  });
  wrap.appendChild(steps);

  if (p.pemenang && Array.isArray(p.pemenang.progresFoto) && p.pemenang.progresFoto.length > 0) {
    var dokBox = buatEl("div", "", "progres-galeri");
    dokBox.appendChild(buatEl("strong", "Dokumentasi Progres dari Pengrajin:"));
    p.pemenang.progresFoto.forEach(function (entry) {
      var cardEntry = buatEl("div", "", "progres-dok-item");
      cardEntry.appendChild(buatEl("div", "Tahap " + (entry.tahapIndex + 1) + ": " + entry.tahapNama + " • " + entry.waktu, "meta"));
      if (entry.catatan) {
        cardEntry.appendChild(buatEl("p", entry.catatan));
      }
      if (Array.isArray(entry.foto) && entry.foto.length > 0) {
        var gal = buatEl("div", "", "preview-foto");
        entry.foto.forEach(function (src) {
          var img = document.createElement("img");
          img.src = src;
          img.alt = "Foto progres " + entry.tahapNama;
          img.style.cursor = "pointer";
          img.onclick = function () { bukaFotoLightbox(src, p.kode + " — " + entry.tahapNama); };
          gal.appendChild(img);
        });
        cardEntry.appendChild(gal);
      }
      dokBox.appendChild(cardEntry);
    });
    wrap.appendChild(dokBox);
  }

  if (p.pemenang && p.pemenang.sengketa) {
    var sg = p.pemenang.sengketa;
    var sgBox = buatEl("div", "", "peringatan");
    sgBox.style.marginBottom = "0";
    sgBox.appendChild(buatEl("strong", "⚖️ Status Sengketa: " + sg.jenis + " (" + sg.status.toUpperCase() + ")"));
    sgBox.appendChild(buatEl("div", "Alasan: " + sg.alasan));
    if (sg.tanggapanPengrajin) {
      sgBox.appendChild(buatEl("div", "Tanggapan Pengrajin: " + sg.tanggapanPengrajin + " (" + sg.waktuTanggapan + ")"));
    }
    if (sg.keputusanAdmin) {
      sgBox.appendChild(buatEl("div", "Keputusan Admin: " + sg.keputusanAdmin + (sg.catatanAdmin ? " — " + sg.catatanAdmin : "")));
    }
    if (sg.buktiUrl) {
      var gSg = buatEl("div", "", "preview-foto");
      gSg.style.marginTop = "8px";
      var iSg = document.createElement("img");
      iSg.src = sg.buktiUrl;
      iSg.alt = "Bukti sengketa";
      iSg.style.cursor = "pointer";
      iSg.onclick = function () { bukaFotoLightbox(sg.buktiUrl, "Bukti Sengketa " + p.kode); };
      gSg.appendChild(iSg);
      sgBox.appendChild(gSg);
    }
    wrap.appendChild(sgBox);
  }

  var aksiRow = buatEl("div", "", "aksi-nego");

  if (p.status === "selesai") {
    if (p.ulasan) {
      var uBox = buatEl("div", "", "hint");
      uBox.textContent = "Ulasan kamu: ★ " + p.ulasan.rating + "/5 — \"" + p.ulasan.komentar + "\"";
      wrap.appendChild(uBox);
    } else {
      var btnUlas = buatEl("button", "★ Beri Rating & Ulasan", "btn btn-kayu btn-kecil");
      btnUlas.type = "button";
      btnUlas.onclick = function () { bukaModalUlasan(p.id); };
      aksiRow.appendChild(btnUlas);
    }
  }

  if (p.status === "dikerjakan" || (p.status === "selesai" && !(p.pemenang && p.pemenang.sengketa))) {
    var btnSengketa = buatEl("button", "⚖️ Ajukan Komplain / Refund", "btn btn-bahaya btn-kecil");
    btnSengketa.type = "button";
    btnSengketa.onclick = function () { bukaModalSengketa(p); };
    aksiRow.appendChild(btnSengketa);
  }

  if (aksiRow.children.length > 0) {
    wrap.appendChild(aksiRow);
  }

  return wrap;
}

function tampilPesananCustomer() {
  var sesi = ambilSesi();
  var semua = ambilPesanan().filter(function (p) {
    return p.customerEmail === sesi.email;
  });

  var jNego = 0, jProses = 0, jSelesai = 0;
  semua.forEach(function (p) {
    if (p.status === "menunggu" || p.status === "negosiasi") jNego++;
    else if (p.status === "deal" || p.status === "menunggu_verifikasi" || p.status === "dikerjakan") jProses++;
    else if (p.status === "selesai") jSelesai++;
  });
  document.getElementById("c-total").textContent = semua.length;
  document.getElementById("c-nego").textContent = jNego;
  document.getElementById("c-proses").textContent = jProses;
  document.getElementById("c-selesai").textContent = jSelesai;

  var tampil = semua.filter(function (p) {
    if (tabCustomer === "nego") return p.status === "menunggu" || p.status === "negosiasi";
    if (tabCustomer === "proses") return p.status === "deal" || p.status === "menunggu_verifikasi" || p.status === "dikerjakan";
    if (tabCustomer === "selesai") return p.status === "selesai";
    if (tabCustomer === "batal") return p.status === "dibatalkan" || p.status === "sengketa" || p.status === "refund";
    return true;
  });

  var wadah = document.getElementById("daftar-pesanan-customer");
  wadah.innerHTML = "";

  if (tampil.length === 0) {
    wadah.appendChild(buatEl("p", "Belum ada pesanan di kategori ini. Klik tombol Pembuatan atau Perawatan untuk mulai memesan.", "kosong"));
    return;
  }

  for (var i = tampil.length - 1; i >= 0; i--) {
    var p = tampil[i];
    var kartu = buatEl("div", "", "item");

    var atas = buatEl("div", "", "item-atas");
    var judulWrap = buatEl("div");
    var h3 = buatEl("h3");
    h3.appendChild(buatEl("span", p.kode, "kode-pesanan"));
    h3.appendChild(document.createTextNode(p.layanan + ": " + p.judul));
    judulWrap.appendChild(h3);
    judulWrap.appendChild(buatEl("div", "Dibuat pada " + p.tanggal + " • " + p.penawaran.length + " pengrajin tertarik", "meta"));
    atas.appendChild(judulWrap);

    var st = labelStatusPesanan(p.status);
    atas.appendChild(buatEl("span", st.teks, "badge " + st.kelas));
    kartu.appendChild(atas);

    var det = buatEl("div", "", "detail-grid");
    p.detail.forEach(function (d) { det.appendChild(buatEl("div", d)); });
    kartu.appendChild(det);

    if (p.foto && p.foto.length > 0) {
      var fotoBox = buatEl("div", "", "preview-foto");
      p.foto.forEach(function (src) {
        var img = document.createElement("img");
        img.src = src;
        img.alt = "Foto pesanan";
        img.style.cursor = "pointer";
        img.onclick = (function (u) { return function () { bukaFotoLightbox(u, p.kode + " — Referensi"); }; })(src);
        fotoBox.appendChild(img);
      });
      kartu.appendChild(fotoBox);
    }

    if (p.status === "dibatalkan" && p.pembayaran && p.pembayaran.pembatalan) {
      var btl = p.pembayaran.pembatalan;
      kartu.appendChild(buatEl("p", "🚫 Pesanan dibatalkan oleh " + btl.oleh + " pada " + btl.waktu + ". Alasan: " + btl.alasan, "peringatan"));
    }

    if (p.status === "deal" && p.pemenang) {
      if (p.pembayaran && p.pembayaran.statusVerifikasi === "ditolak") {
        kartu.appendChild(buatEl("p", "⚠️ Bukti pembayaran sebelumnya ditolak Admin: " + (p.pembayaran.catatanAdmin || "Silakan unggah ulang bukti transfer yang jelas."), "peringatan"));
      }
      var boxDeal = buatEl("div", "", "estimasi-box");
      var kiriDeal = buatEl("div");
      kiriDeal.appendChild(buatEl("small", "Kesepakatan Final dengan " + p.pemenang.pengrajinNama));
      kiriDeal.appendChild(buatEl("strong", formatRupiah(p.pemenang.hargaFinal) + " • Estimasi " + p.pemenang.estimasi));
      boxDeal.appendChild(kiriDeal);

      var btnBayar = buatEl("button", "Unggah Bukti & Bayar Escrow →", "btn btn-hijau");
      btnBayar.type = "button";
      btnBayar.onclick = (function (pes) {
        return function () { bukaModalBayar(pes); };
      })(p);
      boxDeal.appendChild(btnBayar);
      kartu.appendChild(boxDeal);
    }

    if (p.status === "menunggu_verifikasi" && p.pemenang) {
      var verifBox = buatEl("div", "", "progres-wrap");
      verifBox.appendChild(buatEl("strong", "⏳ Menunggu Verifikasi Pembayaran Escrow oleh Admin"));
      if (p.pembayaran) {
        verifBox.appendChild(buatEl("p", "Metode: " + p.pembayaran.metode + " • Nominal: " + formatRupiah(p.pemenang.hargaFinal) + " • Diunggah: " + p.pembayaran.tanggalBayar, "hint"));
        if (p.pembayaran.catatanTransfer) {
          verifBox.appendChild(buatEl("div", "Catatan pengirim: " + p.pembayaran.catatanTransfer, "meta"));
        }
        if (p.pembayaran.buktiUrl) {
          var pv = buatEl("div", "", "preview-foto");
          var im = document.createElement("img");
          im.src = p.pembayaran.buktiUrl;
          im.alt = "Bukti transfer";
          im.style.cursor = "pointer";
          im.onclick = (function (u, kd) { return function () { bukaFotoLightbox(u, "Bukti Transfer " + kd); }; })(p.pembayaran.buktiUrl, p.kode);
          pv.appendChild(im);
          verifBox.appendChild(pv);
        }
      }
      kartu.appendChild(verifBox);
    }

    if ((p.status === "dikerjakan" || p.status === "selesai" || p.status === "sengketa" || p.status === "refund") && p.pemenang) {
      kartu.appendChild(buatBlokProgres(p));
    }

    if (p.status === "menunggu" || p.status === "negosiasi" || p.status === "deal") {
      var cancelBar = buatEl("div", "", "aksi-nego");
      var btnBatal = buatEl("button", "✕ Batalkan Pesanan", "btn btn-bahaya btn-kecil");
      btnBatal.type = "button";
      btnBatal.onclick = (function (pes) { return function () { bukaModalBatal(pes); }; })(p);
      cancelBar.appendChild(btnBatal);
      kartu.appendChild(cancelBar);
    }

    var negoSec = buatEl("div", "", "nego-section");
    var negoHead = buatEl("div", "", "nego-section-title");
    negoHead.appendChild(buatEl("span", "Menu Negosiasi Penawaran (" + p.penawaran.length + " pengrajin)"));
    negoHead.appendChild(buatEl("span", "🔒 Terima / Tolak / Nego Harga", "anti-chat-note"));
    negoSec.appendChild(negoHead);

    if (p.penawaran.length === 0) {
      negoSec.appendChild(buatEl("p", "Pesanan sudah tayang di dashboard semua pengrajin terverifikasi. Penawaran harga akan muncul di sini segera setelah pengrajin mengambil pesananmu.", "hint"));
    } else {
      p.penawaran.forEach(function (t) {
        negoSec.appendChild(buatKartuPenawaranCustomer(p, t));
      });
    }

    kartu.appendChild(negoSec);
    wadah.appendChild(kartu);
  }
}

function perbaruiInfoRekening() {
  var metode = document.getElementById("metode-bayar").value;
  var box = document.getElementById("info-rekening-escrow");
  if (!box) return;
  if (metode.indexOf("Virtual Account") !== -1) {
    box.textContent = "Rekening Escrow KanuKai — BCA VA: 8801-0812-3456-7890 • Mandiri VA: 8902-0812-3456-7890 a.n. PT KanuKai Escrow Indonesia.";
  } else if (metode.indexOf("QRIS") !== -1) {
    box.textContent = "Scan QRIS Resmi KanuKai Escrow (NMID: ID1026000012345) a.n. KanuKai Indonesia, lalu unggah screenshot bukti transaksi berhasil.";
  } else {
    box.textContent = "Kirim ke E-Wallet Resmi KanuKai Escrow (GoPay / OVO / DANA: 0812-0000-8899) a.n. KanuKai Escrow, lalu unggah screenshot bukti transfer.";
  }
}

function bukaModalBayar(p) {
  buktiBayarUrl = "";
  document.getElementById("bayar-pesanan-id").value = p.id;
  document.getElementById("bayar-catatan").value = "";
  document.getElementById("bayar-bukti").value = "";
  document.getElementById("preview-bukti-bayar").innerHTML = "";
  document.getElementById("info-bukti-bayar").textContent = "Wajib unggah bukti transfer agar Admin dapat memverifikasi";
  document.getElementById("info-bayar-ringkas").textContent =
    p.kode + " — " + p.judul + " • Pengrajin: " + p.pemenang.pengrajinNama + " • Total: " + formatRupiah(p.pemenang.hargaFinal);
  perbaruiInfoRekening();
  document.getElementById("modal-bayar").classList.add("terbuka");
}

function tutupModalBayar() {
  document.getElementById("modal-bayar").classList.remove("terbuka");
}

function terimaBuktiBayar(fileList) {
  if (!fileList || fileList.length === 0) return;
  unggahGambarStorage(fileList, "bukti-bayar", 1, function (hasil) {
    if (hasil && hasil.length > 0) {
      buktiBayarUrl = hasil[0];
      var pv = document.getElementById("preview-bukti-bayar");
      pv.innerHTML = "";
      var img = document.createElement("img");
      img.src = buktiBayarUrl;
      img.alt = "Preview bukti bayar";
      pv.appendChild(img);
      document.getElementById("info-bukti-bayar").textContent = "✓ Bukti pembayaran siap dikirim";
    }
  });
}

function konfirmasiBayar(event) {
  event.preventDefault();
  if (!buktiBayarUrl) {
    tampilToast("Unggah foto bukti transfer terlebih dahulu.", "error");
    return;
  }
  var id = Number(document.getElementById("bayar-pesanan-id").value);
  var metode = document.getElementById("metode-bayar").value;
  var catatan = document.getElementById("bayar-catatan").value;
  if (bayarPesananEscrow(id, metode, buktiBayarUrl, catatan)) {
    tutupModalBayar();
    tampilToast("Bukti pembayaran terkirim! Menunggu verifikasi Admin.", "sukses");
    tampilPesananCustomer();
  }
}

function bukaModalBatal(p) {
  document.getElementById("batal-pesanan-id").value = p.id;
  document.getElementById("batal-alasan").value = "";
  document.getElementById("info-batal-ringkas").textContent = p.kode + " — " + p.layanan + ": " + p.judul;
  document.getElementById("modal-batal").classList.add("terbuka");
}

function tutupModalBatal() {
  document.getElementById("modal-batal").classList.remove("terbuka");
}

function konfirmasiBatalPesanan(event) {
  event.preventDefault();
  var id = Number(document.getElementById("batal-pesanan-id").value);
  var alasan = document.getElementById("batal-alasan").value.trim();
  if (!alasan) {
    tampilToast("Tuliskan alasan pembatalan.", "error");
    return;
  }
  if (batalkanPesanan(id, alasan)) {
    tutupModalBatal();
    tampilToast("Pesanan berhasil dibatalkan.", "");
    tampilPesananCustomer();
  }
}

function bukaModalSengketa(p) {
  buktiSengketaUrl = "";
  document.getElementById("sengketa-pesanan-id").value = p.id;
  document.getElementById("sengketa-alasan").value = "";
  document.getElementById("sengketa-bukti").value = "";
  document.getElementById("preview-bukti-sengketa").innerHTML = "";
  document.getElementById("info-bukti-sengketa").textContent = "Opsional, membantu Admin memproses lebih cepat";
  document.getElementById("info-sengketa-ringkas").textContent =
    p.kode + " — " + p.judul + " • Pengrajin: " + (p.pemenang ? p.pemenang.pengrajinNama : "-") + " • Escrow: " + formatRupiah(p.pemenang ? p.pemenang.hargaFinal : 0);
  document.getElementById("modal-sengketa").classList.add("terbuka");
}

function tutupModalSengketa() {
  document.getElementById("modal-sengketa").classList.remove("terbuka");
}

function terimaBuktiSengketa(fileList) {
  if (!fileList || fileList.length === 0) return;
  unggahGambarStorage(fileList, "sengketa", 1, function (hasil) {
    if (hasil && hasil.length > 0) {
      buktiSengketaUrl = hasil[0];
      var pv = document.getElementById("preview-bukti-sengketa");
      pv.innerHTML = "";
      var img = document.createElement("img");
      img.src = buktiSengketaUrl;
      img.alt = "Bukti sengketa";
      pv.appendChild(img);
      document.getElementById("info-bukti-sengketa").textContent = "✓ Foto bukti terunggah";
    }
  });
}

function konfirmasiSengketa(event) {
  event.preventDefault();
  var id = Number(document.getElementById("sengketa-pesanan-id").value);
  var jenis = document.getElementById("sengketa-jenis").value;
  var alasan = document.getElementById("sengketa-alasan").value.trim();
  if (!alasan) {
    tampilToast("Jelaskan kronologi atau alasan komplain.", "error");
    return;
  }
  if (ajukanSengketaPesanan(id, jenis, alasan, buktiSengketaUrl)) {
    tutupModalSengketa();
    tampilToast("Pengajuan sengketa dikirim ke Admin untuk mediasi.", "sukses");
    tampilPesananCustomer();
  }
}

function setRating(nilai) {
  ratingTerpilih = nilai;
  var bintang = document.querySelectorAll("#pilih-bintang span");
  bintang.forEach(function (s) {
    var v = Number(s.getAttribute("data-val"));
    s.classList.toggle("aktif", v <= nilai);
  });
}

function bukaModalUlasan(pesananId) {
  document.getElementById("ulasan-pesanan-id").value = pesananId;
  document.getElementById("ulasan-komentar").value = "";
  setRating(5);
  document.getElementById("modal-ulasan").classList.add("terbuka");
}

function tutupModalUlasan() {
  document.getElementById("modal-ulasan").classList.remove("terbuka");
}

function simpanUlasanForm(event) {
  event.preventDefault();
  var id = Number(document.getElementById("ulasan-pesanan-id").value);
  var komen = document.getElementById("ulasan-komentar").value.trim();
  if (kirimUlasanPesanan(id, ratingTerpilih, komen)) {
    tutupModalUlasan();
    tampilToast("Terima kasih! Ulasan dan ratingmu sudah tersimpan.", "sukses");
    tampilPesananCustomer();
  }
}

function cekPesananBaru() {
  var params = new URLSearchParams(location.search);
  if (params.get("baru")) {
    var banner = document.getElementById("banner-baru");
    banner.textContent = "✓ Kebutuhan furniture kamu berhasil masuk ke Ruang Negosiasi! Semua pengrajin terverifikasi kini dapat melihat orderanmu dan mengirimkan penawaran harga.";
    banner.style.display = "block";
    tampilToast("Pesanan masuk ke Ruang Negosiasi!", "sukses");
  }
}

document.addEventListener("DOMContentLoaded", function () {
  cekPesananBaru();
  tampilPesananCustomer();
});
