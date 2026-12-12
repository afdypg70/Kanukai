// form pembuatan furniture

var DAFTAR_JENIS = [
  { nilai: "Meja", ikon: "🍽️", label: "Meja" },
  { nilai: "Rak", ikon: "📚", label: "Rak" },
  { nilai: "Lemari", ikon: "🚪", label: "Lemari" },
  { nilai: "Kursi", ikon: "🪑", label: "Kursi / Bangku" },
  { nilai: "Dipan", ikon: "🛏️", label: "Dipan / Ranjang" }
];

var DAFTAR_KAYU = [
  { nama: "Jati", ket: "Premium • sangat awet", faktor: 1.45, habis: false },
  { nama: "Mahoni", ket: "Menengah • elegan", faktor: 1.2, habis: false },
  { nama: "Pinus", ket: "Hemat • ringan", faktor: 0.95, habis: false },
  { nama: "Plywood", ket: "Paling hemat • modern", faktor: 0.85, habis: false },
  { nama: "Blockboard", ket: "Stok habis", faktor: 1, habis: true }
];

var DAFTAR_WARNA = [
  { nama: "Natural Matte", kode: "#c9a27a" },
  { nama: "Hitam Doff", kode: "#2b2b2b" },
  { nama: "Putih Duco", kode: "#f5f2ec" },
  { nama: "Walnut", kode: "#5b3a24" },
  { nama: "Lainnya", kode: "" }
];

var DAFTAR_CARA = [
  { nilai: "Pengrajin Mengantar", ikon: "🚚", ket: "Diantar ke rumah" },
  { nilai: "Customer Mengambil", ikon: "🏠", ket: "Ambil di bengkel" }
];

// harga & waktu dasar per jenis
var DATA_HARGA = {
  Meja: { waktu: "14–25 hari", harga: 1600000 },
  Rak: { waktu: "10–18 hari", harga: 1100000 },
  Lemari: { waktu: "21–35 hari", harga: 2800000 },
  Kursi: { waktu: "7–14 hari", harga: 750000 },
  Dipan: { waktu: "18–30 hari", harga: 2400000 }
};

// ukuran pertama tiap jenis = ukuran standar
var PRESET_UKURAN = {
  Meja: [
    { nama: "Meja kerja", p: 120, l: 60, t: 75 },
    { nama: "Meja makan", p: 160, l: 80, t: 75 },
    { nama: "Meja belajar", p: 100, l: 50, t: 75 }
  ],
  Rak: [
    { nama: "Rak buku", p: 80, l: 30, t: 180 },
    { nama: "Rak sepatu", p: 80, l: 30, t: 100 },
    { nama: "Rak dinding", p: 100, l: 25, t: 40 }
  ],
  Lemari: [
    { nama: "Lemari 2 pintu", p: 90, l: 50, t: 180 },
    { nama: "Lemari 3 pintu", p: 135, l: 55, t: 200 }
  ],
  Kursi: [
    { nama: "Kursi makan", p: 45, l: 45, t: 90 },
    { nama: "Bangku panjang", p: 120, l: 35, t: 45 }
  ],
  Dipan: [
    { nama: "Dipan single", p: 90, l: 200, t: 40 },
    { nama: "Dipan queen", p: 160, l: 200, t: 40 }
  ]
};

var fotoPembuatanData = [];
var langkahAktif = 1;
var jenisTerpilih = "Meja";
var kayuTerpilih = "";
var warnaTerpilih = "Natural Matte";
var caraTerima = "Pengrajin Mengantar";

var hargaTampil = { min: 0, max: 0 };
var timerHarga = null;

function buatKartuJenis() {
  var wadah = document.getElementById("pilih-jenis");
  wadah.innerHTML = "";
  DAFTAR_JENIS.forEach(function (j) {
    var kartu = buatEl("button", "", "kartu-opsi" + (j.nilai === jenisTerpilih ? " terpilih" : ""));
    kartu.type = "button";
    kartu.appendChild(buatEl("span", j.ikon, "ikon"));
    kartu.appendChild(buatEl("strong", j.label));
    kartu.onclick = function () { pilihJenis(j.nilai); };
    wadah.appendChild(kartu);
  });
}

function pilihJenis(nilai) {
  jenisTerpilih = nilai;
  buatKartuJenis();
  tampilPreset();
  ubahEstimasi();
}

function buatKartuKayu() {
  var wadah = document.getElementById("pilih-kayu");
  wadah.innerHTML = "";
  DAFTAR_KAYU.forEach(function (k) {
    var kelas = "kartu-opsi";
    if (k.nama === kayuTerpilih) kelas += " terpilih";
    if (k.habis) kelas += " habis";
    var kartu = buatEl("button", "", kelas);
    kartu.type = "button";
    kartu.appendChild(buatEl("strong", k.nama));
    kartu.appendChild(buatEl("small", k.ket));
    kartu.onclick = function () { pilihKayu(k.nama); };
    wadah.appendChild(kartu);
  });
}

function pilihKayu(nama) {
  var kayu = cariKayu(nama);
  if (kayu && kayu.habis) {
    tampilToast("Stok " + nama + " sedang tidak tersedia.", "error");
    return;
  }
  kayuTerpilih = nama;
  buatKartuKayu();
  ubahEstimasi();
}

function cariKayu(nama) {
  for (var i = 0; i < DAFTAR_KAYU.length; i++) {
    if (DAFTAR_KAYU[i].nama === nama) return DAFTAR_KAYU[i];
  }
  return null;
}

function tampilPreset() {
  var wadah = document.getElementById("preset-ukuran");
  wadah.innerHTML = "";
  PRESET_UKURAN[jenisTerpilih].forEach(function (u) {
    var teks = u.nama + " " + u.p + "×" + u.l + "×" + u.t;
    var chip = buatEl("button", teks, "saran-chip");
    chip.type = "button";
    chip.onclick = function () {
      document.getElementById("panjang").value = u.p;
      document.getElementById("lebar").value = u.l;
      document.getElementById("tinggi").value = u.t;
      var inputNama = document.getElementById("judul-custom");
      if (inputNama.value.trim() === "") {
        inputNama.value = u.nama;
      }
      ubahEstimasi();
    };
    wadah.appendChild(chip);
  });
}

function buatPilihanWarna() {
  var wadah = document.getElementById("pilih-warna");
  wadah.innerHTML = "";
  DAFTAR_WARNA.forEach(function (w) {
    var tombol = buatEl("button", "", "warna-item" + (w.nama === warnaTerpilih ? " terpilih" : ""));
    tombol.type = "button";
    var bulat = buatEl("span", "", "bulat" + (w.kode === "" ? " lain" : ""));
    if (w.kode !== "") bulat.style.background = w.kode;
    tombol.appendChild(bulat);
    tombol.appendChild(document.createTextNode(w.nama));
    tombol.onclick = function () { pilihWarna(w.nama); };
    wadah.appendChild(tombol);
  });
}

function pilihWarna(nama) {
  warnaTerpilih = nama;
  buatPilihanWarna();
  var inputLain = document.getElementById("warna-lain");
  inputLain.style.display = (nama === "Lainnya") ? "block" : "none";
  if (nama === "Lainnya") inputLain.focus();
}

function ambilWarnaFinal() {
  if (warnaTerpilih === "Lainnya") {
    var teks = document.getElementById("warna-lain").value.trim();
    return teks || "Natural";
  }
  return warnaTerpilih;
}

function ubahLaci(selisih) {
  var input = document.getElementById("jumlah-laci");
  var baru = (Number(input.value) || 0) + selisih;
  if (baru < 0) baru = 0;
  if (baru > 30) baru = 30;
  input.value = baru;
  ubahEstimasi();
}

function buatKartuCara() {
  var wadah = document.getElementById("pilih-cara");
  wadah.innerHTML = "";
  DAFTAR_CARA.forEach(function (c) {
    var kartu = buatEl("button", "", "kartu-opsi" + (c.nilai === caraTerima ? " terpilih" : ""));
    kartu.type = "button";
    kartu.appendChild(buatEl("span", c.ikon, "ikon"));
    kartu.appendChild(buatEl("strong", c.nilai));
    kartu.appendChild(buatEl("small", c.ket));
    kartu.onclick = function () {
      caraTerima = c.nilai;
      buatKartuCara();
    };
    wadah.appendChild(kartu);
  });
}

// estimasi harga

function ubahEstimasi() {
  var dasar = DATA_HARGA[jenisTerpilih];

  var faktorKayu = 1;
  var kayu = cariKayu(kayuTerpilih);
  if (kayu) faktorKayu = kayu.faktor;

  // ukuran dibanding standar
  var p = Number(document.getElementById("panjang").value);
  var l = Number(document.getElementById("lebar").value);
  var t = Number(document.getElementById("tinggi").value);
  var faktorUkuran = 1;
  if (p > 0 && l > 0 && t > 0) {
    var standar = PRESET_UKURAN[jenisTerpilih][0];
    var rasio = (p * l * t) / (standar.p * standar.l * standar.t);
    faktorUkuran = 0.5 + 0.5 * rasio;
    if (faktorUkuran < 0.7) faktorUkuran = 0.7;
    if (faktorUkuran > 1.6) faktorUkuran = 1.6;
  }

  var laci = Number(document.getElementById("jumlah-laci").value) || 0;

  var minHarga = Math.round((dasar.harga * faktorKayu * faktorUkuran + laci * 120000) / 50000) * 50000;
  var maxHarga = Math.round((minHarga * 1.45) / 50000) * 50000;

  document.getElementById("est-waktu").textContent = dasar.waktu;
  geserHarga(minHarga, maxHarga);
}

// animasi angka harga
function geserHarga(targetMin, targetMax) {
  clearInterval(timerHarga);
  var awalMin = hargaTampil.min;
  var awalMax = hargaTampil.max;
  var langkah = 0;

  timerHarga = setInterval(function () {
    langkah++;
    var t = langkah / 10;
    hargaTampil.min = Math.round(awalMin + (targetMin - awalMin) * t);
    hargaTampil.max = Math.round(awalMax + (targetMax - awalMax) * t);
    document.getElementById("est-harga").textContent =
      formatRupiah(hargaTampil.min) + " – " + formatRupiah(hargaTampil.max);
    if (langkah >= 10) clearInterval(timerHarga);
  }, 30);
}

// upload foto

function terimaFoto(fileList) {
  bacaFileGambar(fileList, function (hasil) {
    fotoPembuatanData = fotoPembuatanData.concat(hasil).slice(0, 3);
    tampilFoto();
  });
  document.getElementById("foto-desain").value = "";
}

function tampilFoto() {
  var wadah = document.getElementById("preview-pembuatan");
  wadah.innerHTML = "";

  fotoPembuatanData.forEach(function (src, indeks) {
    var item = buatEl("div", "", "foto-item");
    var img = document.createElement("img");
    img.src = src;
    img.alt = "Referensi desain " + (indeks + 1);
    item.appendChild(img);

    var tombolHapus = buatEl("button", "✕", "foto-hapus");
    tombolHapus.type = "button";
    tombolHapus.title = "Hapus foto";
    tombolHapus.onclick = function () {
      fotoPembuatanData.splice(indeks, 1);
      tampilFoto();
    };
    item.appendChild(tombolHapus);
    wadah.appendChild(item);
  });

  var info = document.getElementById("info-foto");
  if (fotoPembuatanData.length === 0) {
    info.textContent = "Maksimal 3 foto";
  } else {
    info.textContent = "Foto " + fotoPembuatanData.length + " dari 3";
  }
}

function pasangTarikFoto() {
  var area = document.getElementById("area-foto");
  area.ondragover = function (e) {
    e.preventDefault();
    area.classList.add("tarik");
  };
  area.ondragleave = function () {
    area.classList.remove("tarik");
  };
  area.ondrop = function (e) {
    e.preventDefault();
    area.classList.remove("tarik");
    terimaFoto(e.dataTransfer.files);
  };
}

// pindah langkah

function tampilLangkah(nomor) {
  langkahAktif = nomor;

  for (var i = 1; i <= 3; i++) {
    document.getElementById("langkah-" + i).classList.toggle("aktif", i === nomor);
  }

  var titik = document.querySelectorAll("#wizard-progres .wizard-titik");
  titik.forEach(function (el, indeks) {
    var no = indeks + 1;
    el.classList.toggle("aktif", no === nomor);
    el.classList.toggle("selesai", no < nomor);
    el.querySelector("span").textContent = (no < nomor) ? "✓" : String(no);
  });

  document.getElementById("btn-kembali").style.visibility = (nomor === 1) ? "hidden" : "visible";
  document.getElementById("btn-lanjut").textContent = (nomor === 3) ? "Kirim Pesanan →" : "Lanjut →";
  document.getElementById("form-error").style.display = "none";

  if (nomor === 3) tampilRingkasan();

  document.getElementById("form-pembuatan").scrollIntoView({ behavior: "smooth", block: "start" });
}

function kembaliLangkah() {
  if (langkahAktif > 1) tampilLangkah(langkahAktif - 1);
}

// return pesan error, string kosong = valid
function cekLangkah(nomor) {
  if (nomor === 1) {
    if (kayuTerpilih === "") return "Silakan pilih jenis kayu terlebih dahulu.";
  }
  if (nomor === 2) {
    if (document.getElementById("judul-custom").value.trim() === "") {
      return "Isi nama / model furniture dulu ya.";
    }
    var p = Number(document.getElementById("panjang").value);
    var l = Number(document.getElementById("lebar").value);
    var t = Number(document.getElementById("tinggi").value);
    if (p < 10 || p > 500 || l < 10 || l > 500 || t < 10 || t > 400) {
      return "Isi panjang, lebar, dan tinggi dengan benar (panjang & lebar 10–500 cm, tinggi 10–400 cm).";
    }
  }
  return "";
}

function tampilError(teks) {
  var err = document.getElementById("form-error");
  err.textContent = teks;
  err.style.display = "block";
  err.scrollIntoView({ behavior: "smooth", block: "center" });
}

function tampilRingkasan() {
  var wadah = document.getElementById("ringkas-box");
  wadah.innerHTML = "";

  var p = document.getElementById("panjang").value;
  var l = document.getElementById("lebar").value;
  var t = document.getElementById("tinggi").value;
  var laci = document.getElementById("jumlah-laci").value || "0";

  var baris = [
    { label: "Furniture", nilai: jenisTerpilih, langkah: 1 },
    { label: "Jenis kayu", nilai: kayuTerpilih, langkah: 1 },
    { label: "Nama / model", nilai: document.getElementById("judul-custom").value.trim(), langkah: 2 },
    { label: "Ukuran", nilai: p + " x " + l + " x " + t + " cm", langkah: 2 },
    { label: "Warna", nilai: ambilWarnaFinal(), langkah: 2 },
    { label: "Laci / rak", nilai: laci, langkah: 2 },
    { label: "Cara menerima", nilai: caraTerima, langkah: 2 }
  ];

  baris.forEach(function (b) {
    var el = buatEl("div", "", "ringkas-baris");
    el.appendChild(buatEl("span", b.label));
    el.appendChild(buatEl("strong", b.nilai));
    var tombolUbah = buatEl("button", "Ubah", "btn-ubah");
    tombolUbah.type = "button";
    tombolUbah.onclick = function () { tampilLangkah(b.langkah); };
    el.appendChild(tombolUbah);
    wadah.appendChild(el);
  });
}

// submit

function kirimFormPembuatan(event) {
  event.preventDefault();

  var pesanError = cekLangkah(langkahAktif);
  if (pesanError !== "") {
    tampilError(pesanError);
    return;
  }

  if (langkahAktif < 3) {
    tampilLangkah(langkahAktif + 1);
    return;
  }

  // langkah 3: simpan pesanan
  var judulCustom = document.getElementById("judul-custom").value.trim() || jenisTerpilih;
  var p = document.getElementById("panjang").value;
  var l = document.getElementById("lebar").value;
  var t = document.getElementById("tinggi").value;
  var laci = document.getElementById("jumlah-laci").value;
  var budget = Number(document.getElementById("budget").value);
  var deskripsi = document.getElementById("deskripsi").value.trim();

  var detail = [
    "Jenis: " + jenisTerpilih,
    "Ukuran: " + p + " x " + l + " x " + t + " cm",
    "Jenis kayu: " + kayuTerpilih,
    "Warna: " + ambilWarnaFinal(),
    "Jumlah laci/rak: " + (laci || "0"),
    "Cara menerima: " + caraTerima
  ];
  if (budget >= 10000) {
    detail.push("Budget maksimal: " + formatRupiah(budget));
  }
  detail.push("Deskripsi: " + (deskripsi || "-"));

  var pesananBaru = simpanPesanan("Pembuatan", judulCustom, detail, fotoPembuatanData);
  location.href = "customer.html?baru=" + pesananBaru.id;
}

document.addEventListener("DOMContentLoaded", function () {
  // shortcut dari beranda, mis. ?jenis=Meja
  var params = new URLSearchParams(location.search);
  var jenisParam = params.get("jenis");
  if (jenisParam) {
    DAFTAR_JENIS.forEach(function (j) {
      if (j.nilai === jenisParam) jenisTerpilih = jenisParam;
    });
  }

  buatKartuJenis();
  buatKartuKayu();
  buatPilihanWarna();
  buatKartuCara();
  tampilPreset();
  pasangTarikFoto();
  tampilLangkah(1);
  ubahEstimasi();
  window.scrollTo(0, 0);
});