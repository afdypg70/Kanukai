// form perawatan furniture

var DAFTAR_FURNITURE = [
  { nilai: "Meja", ikon: "🍽️", label: "Meja" },
  { nilai: "Lemari", ikon: "🚪", label: "Lemari" },
  { nilai: "Rak", ikon: "📚", label: "Rak" },
  { nilai: "Kursi", ikon: "🪑", label: "Kursi" },
  { nilai: "Dipan", ikon: "🛏️", label: "Dipan / Ranjang" }
];

var DAFTAR_PERAWATAN = [
  { nilai: "Perbaikan", ikon: "🔧", label: "Perbaikan Struktur", ket: "Kaki goyang, sambungan lepas" },
  { nilai: "Finishing / Pengecatan", ikon: "🎨", label: "Finishing / Pengecatan", ket: "Cat ulang, vernis, ganti warna" },
  { nilai: "Perawatan Permukaan", ikon: "✨", label: "Perawatan Permukaan", ket: "Poles, hilangkan goresan" }
];

// kondisi beda tiap jenis perawatan
var DAFTAR_KERUSAKAN = {
  "Perbaikan": [
    "Kaki goyang",
    "Engsel lepas",
    "Sambungan renggang",
    "Kayu patah / retak",
    "Laci macet",
    "Pintu tidak rapat",
    "Lainnya (tulis di catatan)"
  ],
  "Finishing / Pengecatan": [
    "Cat pudar",
    "Cat mengelupas",
    "Vernis kusam",
    "Ingin ganti warna",
    "Ingin finishing baru",
    "Lainnya (tulis di catatan)"
  ],
  "Perawatan Permukaan": [
    "Goresan",
    "Noda / bekas air",
    "Permukaan kusam",
    "Berjamur",
    "Terkena rayap",
    "Lainnya (tulis di catatan)"
  ]
};

var DAFTAR_KAYU_RAWAT = ["Tidak Tahu", "Jati", "Mahoni", "Pinus", "Plywood", "Blockboard"];

var DAFTAR_LOKASI = [
  { nilai: "Pengrajin datang ke rumah customer", ikon: "🏠", label: "Pengrajin datang ke rumah", ket: "Dikerjakan di tempatmu" },
  { nilai: "Furniture dijemput ke bengkel pengrajin", ikon: "🚚", label: "Dijemput ke bengkel", ket: "Dikerjakan di bengkel" }
];

// biaya & waktu dasar per jenis
var DATA_RAWAT = {
  "Perbaikan": { waktu: "2–4 hari", min: 250000, max: 450000 },
  "Finishing / Pengecatan": { waktu: "3–6 hari", min: 350000, max: 650000 },
  "Perawatan Permukaan": { waktu: "1–2 hari", min: 180000, max: 320000 }
};

var fotoPerawatanData = [];
var langkahAktif = 1;
var furnitureTerpilih = "Meja";
var jenisRawat = "Perbaikan";
var kerusakanTerpilih = [];
var kayuRawat = "Tidak Tahu";
var lokasiRawat = "Pengrajin datang ke rumah customer";

var hargaTampil = { min: 0, max: 0 };
var timerHarga = null;

function buatKartuFurniture() {
  var wadah = document.getElementById("pilih-furniture");
  wadah.innerHTML = "";
  DAFTAR_FURNITURE.forEach(function (f) {
    var kartu = buatEl("button", "", "kartu-opsi" + (f.nilai === furnitureTerpilih ? " terpilih" : ""));
    kartu.type = "button";
    kartu.appendChild(buatEl("span", f.ikon, "ikon"));
    kartu.appendChild(buatEl("strong", f.label));
    kartu.onclick = function () {
      furnitureTerpilih = f.nilai;
      buatKartuFurniture();
      ubahEstimasiRawat();
    };
    wadah.appendChild(kartu);
  });
}

function buatKartuPerawatan() {
  var wadah = document.getElementById("pilih-perawatan");
  wadah.innerHTML = "";
  DAFTAR_PERAWATAN.forEach(function (p) {
    var kartu = buatEl("button", "", "kartu-opsi" + (p.nilai === jenisRawat ? " terpilih" : ""));
    kartu.type = "button";
    kartu.appendChild(buatEl("span", p.ikon, "ikon"));
    kartu.appendChild(buatEl("strong", p.label));
    kartu.appendChild(buatEl("small", p.ket));
    kartu.onclick = function () { pilihPerawatan(p.nilai); };
    wadah.appendChild(kartu);
  });
}

function pilihPerawatan(nilai) {
  jenisRawat = nilai;
  kerusakanTerpilih = [];   // kondisi tiap jenis beda, jadi dikosongkan
  buatKartuPerawatan();
  buatChipKerusakan();
  ubahEstimasiRawat();
}

function buatChipKerusakan() {
  var wadah = document.getElementById("pilih-kerusakan");
  wadah.innerHTML = "";
  DAFTAR_KERUSAKAN[jenisRawat].forEach(function (nama) {
    var aktif = kerusakanTerpilih.indexOf(nama) !== -1;
    var chip = buatEl("button", nama, "chip" + (aktif ? " aktif" : ""));
    chip.type = "button";
    chip.onclick = function () { gantiKerusakan(nama); };
    wadah.appendChild(chip);
  });
}

// klik lagi untuk batal pilih
function gantiKerusakan(nama) {
  var posisi = kerusakanTerpilih.indexOf(nama);
  if (posisi === -1) {
    kerusakanTerpilih.push(nama);
  } else {
    kerusakanTerpilih.splice(posisi, 1);
  }
  buatChipKerusakan();
  ubahEstimasiRawat();
}

function buatChipKayu() {
  var wadah = document.getElementById("pilih-kayu");
  wadah.innerHTML = "";
  DAFTAR_KAYU_RAWAT.forEach(function (nama) {
    var chip = buatEl("button", nama, "chip" + (nama === kayuRawat ? " aktif" : ""));
    chip.type = "button";
    chip.onclick = function () {
      kayuRawat = nama;
      buatChipKayu();
    };
    wadah.appendChild(chip);
  });
}

function buatKartuLokasi() {
  var wadah = document.getElementById("pilih-lokasi");
  wadah.innerHTML = "";
  DAFTAR_LOKASI.forEach(function (lok) {
    var kartu = buatEl("button", "", "kartu-opsi" + (lok.nilai === lokasiRawat ? " terpilih" : ""));
    kartu.type = "button";
    kartu.appendChild(buatEl("span", lok.ikon, "ikon"));
    kartu.appendChild(buatEl("strong", lok.label));
    kartu.appendChild(buatEl("small", lok.ket));
    kartu.onclick = function () {
      lokasiRawat = lok.nilai;
      buatKartuLokasi();
    };
    wadah.appendChild(kartu);
  });
}

// estimasi biaya

function ubahEstimasiRawat() {
  var dasar = DATA_RAWAT[jenisRawat];
  var minHarga = dasar.min;
  var maxHarga = dasar.max;

  if (furnitureTerpilih === "Lemari" || furnitureTerpilih === "Dipan") {
    minHarga += 100000;
    maxHarga += 200000;
  }

  var tambahan = kerusakanTerpilih.length - 1;
  if (tambahan > 0) {
    minHarga += tambahan * 50000;
    maxHarga += tambahan * 80000;
  }

  document.getElementById("est-waktu").textContent = dasar.waktu;
  geserHarga(minHarga, maxHarga);
}

// animasi angka biaya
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
    fotoPerawatanData = fotoPerawatanData.concat(hasil).slice(0, 3);
    tampilFoto();
  });
  document.getElementById("foto-kondisi").value = "";
}

function tampilFoto() {
  var wadah = document.getElementById("preview-perawatan");
  wadah.innerHTML = "";

  fotoPerawatanData.forEach(function (src, indeks) {
    var item = buatEl("div", "", "foto-item");
    var img = document.createElement("img");
    img.src = src;
    img.alt = "Kondisi furniture " + (indeks + 1);
    item.appendChild(img);

    var tombolHapus = buatEl("button", "✕", "foto-hapus");
    tombolHapus.type = "button";
    tombolHapus.title = "Hapus foto";
    tombolHapus.onclick = function () {
      fotoPerawatanData.splice(indeks, 1);
      tampilFoto();
    };
    item.appendChild(tombolHapus);
    wadah.appendChild(item);
  });

  var info = document.getElementById("info-foto");
  if (fotoPerawatanData.length === 0) {
    info.textContent = "Maksimal 3 foto";
  } else {
    info.textContent = "Foto " + fotoPerawatanData.length + " dari 3";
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

  document.getElementById("form-perawatan").scrollIntoView({ behavior: "smooth", block: "start" });
}

function kembaliLangkah() {
  if (langkahAktif > 1) tampilLangkah(langkahAktif - 1);
}

// return pesan error, string kosong = valid
function cekLangkah(nomor) {
  if (nomor === 2) {
    if (kerusakanTerpilih.length === 0) {
      return "Pilih minimal satu kondisi furniture. Kalau tidak ada yang cocok, pilih \"Lainnya\" lalu jelaskan di catatan.";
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

  var baris = [
    { label: "Furniture", nilai: furnitureTerpilih, langkah: 1 },
    { label: "Jenis perawatan", nilai: jenisRawat, langkah: 1 },
    { label: "Kondisi", nilai: kerusakanTerpilih.join(", "), langkah: 2 },
    { label: "Jenis kayu", nilai: kayuRawat, langkah: 2 },
    { label: "Lokasi", nilai: lokasiRawat, langkah: 2 }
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

function kirimFormPerawatan(event) {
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
  var catatan = document.getElementById("catatan-rawat").value.trim();

  var detail = [
    "Furniture: " + furnitureTerpilih,
    "Jenis perawatan: " + jenisRawat,
    "Jenis kayu: " + kayuRawat,
    "Lokasi layanan: " + lokasiRawat,
    "Kondisi: " + kerusakanTerpilih.join(", "),
    "Catatan: " + (catatan || "-")
  ];

  var pesananBaru = simpanPesanan("Perawatan", furnitureTerpilih + " - " + jenisRawat, detail, fotoPerawatanData);
  location.href = "customer.html?baru=" + pesananBaru.id;
}

document.addEventListener("DOMContentLoaded", function () {
  // shortcut dari beranda, mis. ?jenis=Perbaikan
  var params = new URLSearchParams(location.search);
  var jenisParam = params.get("jenis");
  if (jenisParam === "Finishing") {
    jenisRawat = "Finishing / Pengecatan";
  } else if (jenisParam === "Perbaikan") {
    jenisRawat = "Perbaikan";
  }

  buatKartuFurniture();
  buatKartuPerawatan();
  buatChipKerusakan();
  buatChipKayu();
  buatKartuLokasi();
  pasangTarikFoto();
  tampilLangkah(1);
  ubahEstimasiRawat();
  window.scrollTo(0, 0);
});