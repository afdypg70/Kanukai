// inti aplikasi: login, pesanan, negosiasi, notifikasi, pencarian

var KUNCI_USER = "kanukai_users_v3";
var KUNCI_SESI = "kanukai_sesi_v3";
var KUNCI_PESANAN = "kanukai_pesanan_v3";

var tujuanSetelahLogin = "";

// tahap pengerjaan setelah dibayar
var TAHAP_PROGRES = [
  "Persiapan Bahan",
  "Perakitan",
  "Finishing",
  "Siap Antar",
  "Selesai"
];

// tiap pihak cuma boleh nego 3x per penawaran,
// setelah itu tinggal terima atau tolak
var MAKS_NEGO = 3;

function formatRupiah(angka) {
  var num = Number(angka) || 0;
  return "Rp" + num.toLocaleString("id-ID");
}

function waktuSekarang() {
  var d = new Date();
  var bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  var jam = String(d.getHours()).padStart(2, "0");
  var mnt = String(d.getMinutes()).padStart(2, "0");
  return d.getDate() + " " + bln[d.getMonth()] + " " + jam + ":" + mnt;
}

function tanggalSekarang() {
  var d = new Date();
  var bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  return d.getDate() + " " + bln[d.getMonth()] + " " + d.getFullYear();
}

function buatEl(tag, teks, kelas) {
  var el = document.createElement(tag);
  if (teks !== undefined && teks !== null && teks !== "") {
    el.textContent = teks;
  }
  if (kelas) {
    el.className = kelas;
  }
  return el;
}

function tampilToast(teks, tipe) {
  var wadah = document.getElementById("toast-container");
  if (!wadah) {
    wadah = document.createElement("div");
    wadah.id = "toast-container";
    wadah.className = "toast-container";
    document.body.appendChild(wadah);
  }
  var toast = buatEl("div", teks, "toast " + (tipe || ""));
  wadah.appendChild(toast);
  setTimeout(function () {
    toast.remove();
  }, 3200);
}

// foto dikompres supaya muat di localStorage

function bacaFileGambar(fileList, callback) {
  var files = Array.prototype.slice.call(fileList || []).slice(0, 3);
  if (files.length === 0) {
    callback([]);
    return;
  }
  var hasil = [];
  var selesai = 0;

  files.forEach(function (file) {
    if (!file.type.startsWith("image/")) {
      selesai++;
      if (selesai === files.length) callback(hasil);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var maxLebar = 520;
        var skala = img.width > maxLebar ? maxLebar / img.width : 1;
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * skala);
        canvas.height = Math.round(img.height * skala);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        hasil.push(canvas.toDataURL("image/jpeg", 0.72));
        selesai++;
        if (selesai === files.length) callback(hasil);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// akun demo

function buatDataUserAwal() {
  return [
    {
      nama: "Admin KanuKai",
      role: "admin",
      email: "admin@kanukai.com",
      password: "admin123",
      verified: true,
      kota: "Bandung"
    },
    {
      nama: "Fakhri",
      role: "customer",
      email: "fakhri@kanukai.com",
      password: "customer123",
      verified: true,
      kota: "Bandung"
    },
    {
      nama: "Afdy",
      role: "pengrajin",
      email: "afdy@kanukai.com",
      password: "pengrajin123",
      verified: true,
      kota: "Jepara",
      keahlian: "Meja & Lemari Kayu Jati",
      pengalaman: "9 tahun",
      deskripsi: "Spesialis furniture custom kayu jati solid dan mahoni dengan sambungan kuat dan finishing natural.",
      rating: 4.9,
      jumlahUlasan: 16,
      proyekSelesai: 32
    },
    {
      nama: "Gara",
      role: "pengrajin",
      email: "gara@kanukai.com",
      password: "pengrajin123",
      verified: true,
      kota: "Bandung",
      keahlian: "Rak Minimalis & Finishing",
      pengalaman: "6 tahun",
      deskripsi: "Ahli desain rak estetik, meja kerja modern, serta cat ulang finishing matte dan duco.",
      rating: 4.8,
      jumlahUlasan: 12,
      proyekSelesai: 24
    },
    {
      nama: "Naufal",
      role: "pengrajin",
      email: "naufal@kanukai.com",
      password: "pengrajin123",
      verified: true,
      kota: "Yogyakarta",
      keahlian: "Perbaikan & Restorasi Kayu",
      pengalaman: "10 tahun",
      deskripsi: "Berpengalaman memperbaiki struktur kayu patah, engsel lemari, hingga restorasi furniture antik.",
      rating: 4.8,
      jumlahUlasan: 19,
      proyekSelesai: 41
    },
    {
      nama: "Dimas",
      role: "pengrajin",
      email: "dimas@kanukai.com",
      password: "pengrajin123",
      verified: false,
      kota: "Semarang",
      keahlian: "Meja Kerja & Plywood",
      pengalaman: "4 tahun",
      deskripsi: "Mengerjakan furniture rumah tangga minimalis dengan material pinus dan plywood berkualitas.",
      rating: 0,
      jumlahUlasan: 0,
      proyekSelesai: 0
    }
  ];
}

function ambilUsers() {
  var data = localStorage.getItem(KUNCI_USER);
  if (data == null) {
    var awal = buatDataUserAwal();
    localStorage.setItem(KUNCI_USER, JSON.stringify(awal));
    return awal;
  }
  return JSON.parse(data);
}

function simpanUsers(users) {
  localStorage.setItem(KUNCI_USER, JSON.stringify(users));
}

function cariUserByEmail(email) {
  var users = ambilUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) return users[i];
  }
  return null;
}

function ambilSesi() {
  var data = localStorage.getItem(KUNCI_SESI);
  if (data == null) return null;
  return JSON.parse(data);
}

function halamanRole(role) {
  if (role === "admin") return "admin.html";
  if (role === "pengrajin") return "pengrajin.html";
  return "customer.html";
}

// pesanan awal

function buatDataPesananAwal() {
  return [
    {
      id: 1700001001,
      kode: "KK-1001",
      layanan: "Pembuatan",
      judul: "Meja Kerja Minimalis",
      detail: [
        "Jenis: Meja",
        "Ukuran: 140 x 70 x 75 cm",
        "Jenis kayu: Jati",
        "Warna: Natural Matte",
        "Jumlah laci/rak: 2",
        "Cara menerima: Pengrajin Mengantar",
        "Deskripsi: Ada lubang kabel di kanan atas dan sudut agak membulat."
      ],
      foto: ["images/pembuatan.jpg"],
      customerNama: "Fakhri",
      customerEmail: "fakhri@kanukai.com",
      tanggal: "25 Nov 2026",
      status: "negosiasi",
      penawaran: [
        {
          id: "twr-101",
          pengrajinEmail: "afdy@kanukai.com",
          pengrajinNama: "Afdy",
          pengrajinKota: "Jepara",
          pengrajinRating: 4.9,
          harga: 2450000,
          estimasi: "18 hari",
          status: "aktif",
          giliran: "customer",
          riwayat: [
            { oleh: "pengrajin", nama: "Afdy", harga: 2650000, aksi: "Mengajukan penawaran awal", waktu: "25 Nov 14:10" },
            { oleh: "customer", nama: "Fakhri", harga: 2300000, aksi: "Mengajukan harga nego", waktu: "25 Nov 15:00" },
            { oleh: "pengrajin", nama: "Afdy", harga: 2450000, aksi: "Mengajukan nego balik", waktu: "25 Nov 16:20" }
          ]
        },
        {
          id: "twr-102",
          pengrajinEmail: "gara@kanukai.com",
          pengrajinNama: "Gara",
          pengrajinKota: "Bandung",
          pengrajinRating: 4.8,
          harga: 2350000,
          estimasi: "16 hari",
          status: "aktif",
          giliran: "customer",
          riwayat: [
            { oleh: "pengrajin", nama: "Gara", harga: 2350000, aksi: "Mengajukan penawaran awal", waktu: "26 Nov 09:05" }
          ]
        }
      ],
      pemenang: null,
      pembayaran: null,
      progres: 0,
      ulasan: null
    },
    {
      id: 1700001002,
      kode: "KK-1002",
      layanan: "Perawatan",
      judul: "Lemari - Finishing / Pengecatan",
      detail: [
        "Furniture: Lemari",
        "Jenis perawatan: Finishing / Pengecatan",
        "Jenis kayu: Mahoni",
        "Lokasi layanan: Pengrajin datang ke rumah customer",
        "Kondisi: Cat bagian pintu mulai pudar dan ada goresan halus di sisi kiri."
      ],
      foto: ["images/perawatan.jpg"],
      customerNama: "Fakhri",
      customerEmail: "fakhri@kanukai.com",
      tanggal: "26 Nov 2026",
      status: "menunggu",
      penawaran: [],
      pemenang: null,
      pembayaran: null,
      progres: 0,
      ulasan: null
    }
  ];
}

function ambilPesanan() {
  var data = localStorage.getItem(KUNCI_PESANAN);
  if (data == null) {
    var awal = buatDataPesananAwal();
    localStorage.setItem(KUNCI_PESANAN, JSON.stringify(awal));
    return awal;
  }
  return JSON.parse(data);
}

function simpanSemuaPesanan(daftar) {
  localStorage.setItem(KUNCI_PESANAN, JSON.stringify(daftar));
}

function simpanPesanan(layanan, judul, detail, foto) {
  var sesi = ambilSesi();
  var daftar = ambilPesanan();
  var nomorUrut = 1001 + daftar.length;
  var baru = {
    id: Date.now(),
    kode: "KK-" + nomorUrut,
    layanan: layanan,
    judul: judul,
    detail: detail,
    foto: foto || [],
    customerNama: sesi ? sesi.nama : "Tamu",
    customerEmail: sesi ? sesi.email : "",
    tanggal: tanggalSekarang(),
    status: "menunggu",
    penawaran: [],
    pemenang: null,
    pembayaran: null,
    progres: 0,
    ulasan: null
  };
  daftar.push(baru);
  simpanSemuaPesanan(daftar);

  // kabari pengrajin & admin
  buatNotifKePengrajin("📦", "Pesanan baru: " + baru.judul + " (" + baru.kode + ") menunggu penawaranmu.", "pengrajin.html");
  buatNotif("role:admin", "📦", "Pesanan baru " + baru.kode + " dari " + baru.customerNama + ": " + baru.judul, "admin.html");
  return baru;
}

// negosiasi

// hitung nego yang sudah dipakai satu pihak
// (tawaran pertama pengrajin tidak dihitung)
function hitungNego(tawaran, oleh) {
  var jumlah = 0;
  tawaran.riwayat.forEach(function (r) {
    if (r.oleh === oleh && r.aksi.indexOf("nego") !== -1) {
      jumlah++;
    }
  });
  return jumlah;
}

function sisaNego(tawaran, oleh) {
  var sisa = MAKS_NEGO - hitungNego(tawaran, oleh);
  if (sisa < 0) sisa = 0;
  return sisa;
}

function ajukanPenawaranAwal(pesananId, hargaAngka, estimasiHari) {
  var sesi = ambilSesi();
  if (!sesi || sesi.role !== "pengrajin") return false;
  var user = cariUserByEmail(sesi.email);
  if (!user || !user.verified) return false;

  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId) {
      var p = daftar[i];
      if (p.status !== "menunggu" && p.status !== "negosiasi") return false;

      for (var j = 0; j < p.penawaran.length; j++) {
        if (p.penawaran[j].pengrajinEmail === user.email) {
          return false;
        }
      }

      p.penawaran.push({
        id: "twr-" + Date.now(),
        pengrajinEmail: user.email,
        pengrajinNama: user.nama,
        pengrajinKota: user.kota || "Indonesia",
        pengrajinRating: user.rating || 0,
        harga: Number(hargaAngka),
        estimasi: estimasiHari,
        status: "aktif",
        giliran: "customer",
        riwayat: [
          {
            oleh: "pengrajin",
            nama: user.nama,
            harga: Number(hargaAngka),
            aksi: "Mengajukan penawaran awal (" + estimasiHari + ")",
            waktu: waktuSekarang()
          }
        ]
      });
      p.status = "negosiasi";
      simpanSemuaPesanan(daftar);
      buatNotif(p.customerEmail, "💰", user.nama + " mengajukan penawaran " + formatRupiah(hargaAngka) + " untuk " + p.judul + " (" + p.kode + ")", "customer.html");
      return true;
    }
  }
  return false;
}

function responNegosiasi(pesananId, tawaranId, aksi, hargaBaru) {
  var sesi = ambilSesi();
  if (!sesi) return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId) {
      var p = daftar[i];
      for (var j = 0; j < p.penawaran.length; j++) {
        var t = p.penawaran[j];
        if (t.id === tawaranId) {
          if (t.status !== "aktif") return false;

          if (aksi === "nego") {
            var nominal = Number(hargaBaru);
            if (!nominal || nominal < 10000) return false;
            if (hitungNego(t, sesi.role) >= MAKS_NEGO) return false;   // jatah habis
            t.harga = nominal;
            t.giliran = (sesi.role === "customer") ? "pengrajin" : "customer";
            t.riwayat.push({
              oleh: sesi.role,
              nama: sesi.nama,
              harga: nominal,
              aksi: sesi.role === "customer" ? "Mengajukan harga nego" : "Mengajukan nego balik",
              waktu: waktuSekarang()
            });
          } else if (aksi === "tolak") {
            t.status = "ditolak";
            t.giliran = "";
            t.riwayat.push({
              oleh: sesi.role,
              nama: sesi.nama,
              harga: t.harga,
              aksi: "Menolak penawaran",
              waktu: waktuSekarang()
            });
            var masihAktif = p.penawaran.some(function (x) { return x.status === "aktif"; });
            if (!masihAktif && p.status === "negosiasi") {
              p.status = "menunggu";
            }
          } else if (aksi === "terima") {
            t.status = "diterima";
            t.giliran = "";
            t.riwayat.push({
              oleh: sesi.role,
              nama: sesi.nama,
              harga: t.harga,
              aksi: "Menyetujui harga final (DEAL)",
              waktu: waktuSekarang()
            });
            for (var k = 0; k < p.penawaran.length; k++) {
              if (p.penawaran[k].id !== tawaranId && p.penawaran[k].status === "aktif") {
                p.penawaran[k].status = "ditolak";
                p.penawaran[k].giliran = "";
                buatNotif(p.penawaran[k].pengrajinEmail, "ℹ️", "Penawaranmu untuk " + p.judul + " (" + p.kode + ") tidak terpilih karena customer sudah deal dengan pengrajin lain.", "pengrajin.html");
              }
            }
            p.status = "deal";
            p.pemenang = {
              pengrajinEmail: t.pengrajinEmail,
              pengrajinNama: t.pengrajinNama,
              hargaFinal: t.harga,
              estimasi: t.estimasi
            };
          }

          simpanSemuaPesanan(daftar);
          notifResponNegosiasi(p, t, aksi, sesi);
          return true;
        }
      }
    }
  }
  return false;
}

function bayarPesananEscrow(pesananId, metode) {
  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "deal") {
      daftar[i].status = "dikerjakan";
      daftar[i].progres = 0;
      daftar[i].pembayaran = {
        metode: metode,
        tanggalBayar: waktuSekarang(),
        status: "Dana ditahan aman oleh Escrow KanuKai"
      };
      simpanSemuaPesanan(daftar);
      if (daftar[i].pemenang) {
        buatNotif(daftar[i].pemenang.pengrajinEmail, "💳", "Pembayaran Escrow diterima untuk " + daftar[i].judul + " (" + daftar[i].kode + "). Silakan mulai mengerjakan!", "pengrajin.html");
        buatNotif("role:admin", "💳", "Dana Escrow masuk " + formatRupiah(daftar[i].pemenang.hargaFinal) + " untuk " + daftar[i].kode + ".", "admin.html");
      }
      return true;
    }
  }
  return false;
}

function updateProgresPesanan(pesananId, tahapBaru) {
  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId) {
      daftar[i].progres = tahapBaru;
      if (tahapBaru >= TAHAP_PROGRES.length - 1) {
        daftar[i].status = "selesai";
        if (daftar[i].pemenang) {
          var users = ambilUsers();
          for (var u = 0; u < users.length; u++) {
            if (users[u].email === daftar[i].pemenang.pengrajinEmail) {
              users[u].proyekSelesai = (users[u].proyekSelesai || 0) + 1;
            }
          }
          simpanUsers(users);
        }
      }
      simpanSemuaPesanan(daftar);
      if (daftar[i].status === "selesai") {
        buatNotif(daftar[i].customerEmail, "✅", "Pesananmu " + daftar[i].judul + " (" + daftar[i].kode + ") sudah SELESAI. Yuk beri ulasan!", "customer.html");
        buatNotif("role:admin", "✅", "Pesanan " + daftar[i].kode + " telah selesai dikerjakan.", "admin.html");
      } else {
        buatNotif(daftar[i].customerEmail, "🔨", "Progres " + daftar[i].judul + " (" + daftar[i].kode + "): " + TAHAP_PROGRES[tahapBaru], "customer.html");
      }
      return true;
    }
  }
  return false;
}

function kirimUlasanPesanan(pesananId, rating, komentar) {
  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "selesai") {
      daftar[i].ulasan = {
        rating: Number(rating),
        komentar: komentar,
        tanggal: tanggalSekarang()
      };
      if (daftar[i].pemenang) {
        var users = ambilUsers();
        for (var u = 0; u < users.length; u++) {
          if (users[u].email === daftar[i].pemenang.pengrajinEmail) {
            var lama = users[u].rating || 0;
            var jml = users[u].jumlahUlasan || 0;
            var baru = ((lama * jml) + Number(rating)) / (jml + 1);
            users[u].rating = Math.round(baru * 10) / 10;
            users[u].jumlahUlasan = jml + 1;
          }
        }
        simpanUsers(users);
        buatNotif(daftar[i].pemenang.pengrajinEmail, "⭐", "Ulasan baru (" + Number(rating) + "/5) dari " + daftar[i].customerNama + " untuk " + daftar[i].judul + ".", "pengrajin.html");
      }
      simpanSemuaPesanan(daftar);
      return true;
    }
  }
  return false;
}

function resetDataDemo() {
  localStorage.removeItem(KUNCI_USER);
  localStorage.removeItem(KUNCI_PESANAN);
  localStorage.removeItem(KUNCI_SESI);
  localStorage.removeItem(KUNCI_NOTIF);
  ambilUsers();
  ambilPesanan();
  location.href = "index.html";
}

// modal login/daftar, pencarian, nav bawah

function pastikanModalGlobal() {
  if (!document.getElementById("modal")) {
    var modalHtml =
      '<div class="modal" id="modal" onclick="klikLatar(event)">' +
        '<div class="modal-box">' +
          '<button type="button" class="modal-x" onclick="tutupModal()" title="Tutup">✕</button>' +
          '<h2 id="modal-judul">Masuk ke KanuKai</h2>' +
          '<p class="pesan" id="pesan"></p>' +
          '<form class="form-modal" id="form-login" onsubmit="prosesLogin(event)">' +
            '<div class="field"><label>Masuk sebagai</label>' +
              '<select id="login-role">' +
                '<option value="customer">Customer</option>' +
                '<option value="pengrajin">Pengrajin</option>' +
                '<option value="admin">Admin</option>' +
              '</select></div>' +
            '<div class="field"><label>Email</label>' +
              '<input type="email" id="login-email" placeholder="nama@email.com" required></div>' +
            '<div class="field"><label>Password</label>' +
              '<input type="password" id="login-password" placeholder="Masukkan password" required></div>' +
            '<button class="btn" type="submit">Masuk</button>' +
            '<p class="ganti">Belum punya akun? <a href="#" onclick="tampilForm(\'daftar\'); return false;">Daftar sekarang</a></p>' +
          '</form>' +
          '<form class="form-modal" id="form-daftar" style="display:none;" onsubmit="prosesDaftar(event)">' +
            '<div class="field"><label>Daftar sebagai</label>' +
              '<select id="daftar-role" onchange="toggleFieldPengrajin()">' +
                '<option value="customer">Customer</option>' +
                '<option value="pengrajin">Pengrajin</option>' +
              '</select></div>' +
            '<div class="field"><label>Nama Lengkap</label>' +
              '<input type="text" id="daftar-nama" placeholder="Nama lengkap kamu" required></div>' +
            '<div class="field"><label>Kota / Domisili</label>' +
              '<input type="text" id="daftar-kota" placeholder="Contoh: Bandung" required></div>' +
            '<div id="field-extra-pengrajin" style="display:none; gap:13px;">' +
              '<div class="field"><label>Keahlian Utama</label>' +
                '<input type="text" id="daftar-keahlian" placeholder="Contoh: Meja Kayu Jati & Finishing"></div>' +
              '<div class="field"><label>Pengalaman</label>' +
                '<input type="text" id="daftar-pengalaman" placeholder="Contoh: 5 tahun"></div>' +
            '</div>' +
            '<div class="field"><label>Email</label>' +
              '<input type="email" id="daftar-email" placeholder="nama@email.com" required></div>' +
            '<div class="field"><label>Password</label>' +
              '<input type="password" id="daftar-password" placeholder="Minimal 6 karakter" required></div>' +
            '<button class="btn" type="submit">Buat Akun</button>' +
            '<p class="ganti">Sudah punya akun? <a href="#" onclick="tampilForm(\'login\'); return false;">Masuk</a></p>' +
          '</form>' +
          '<div class="demo-box">' +
            '<small>Coba cepat dengan akun demo (1 klik):</small>' +
            '<div class="demo-pills">' +
              '<button type="button" class="demo-pill" onclick="isiDemo(\'customer\',\'fakhri@kanukai.com\',\'customer123\')">Customer (Fakhri)</button>' +
              '<button type="button" class="demo-pill" onclick="isiDemo(\'pengrajin\',\'afdy@kanukai.com\',\'pengrajin123\')">Pengrajin (Afdy)</button>' +
              '<button type="button" class="demo-pill" onclick="isiDemo(\'pengrajin\',\'gara@kanukai.com\',\'pengrajin123\')">Pengrajin (Gara)</button>' +
              '<button type="button" class="demo-pill" onclick="isiDemo(\'pengrajin\',\'naufal@kanukai.com\',\'pengrajin123\')">Pengrajin (Naufal)</button>' +
              '<button type="button" class="demo-pill" onclick="isiDemo(\'admin\',\'admin@kanukai.com\',\'admin123\')">Admin</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.insertAdjacentHTML("beforeend", modalHtml);
  }

  if (!document.getElementById("modal-cari")) {
    var searchHtml =
      '<div class="modal" id="modal-cari" onclick="if(event.target.id===\'modal-cari\') tutupCari()">' +
        '<div class="modal-box lebar">' +
          '<button type="button" class="modal-x" onclick="tutupCari()" title="Tutup">✕</button>' +
          '<h2>Cari Layanan & Pengrajin</h2>' +
          '<div class="search-input-wrap">' +
            '<input type="text" id="input-cari-global" placeholder="Cari meja, lemari, perawatan, Afdy, Gara, Naufal, Bandung..." oninput="jalankanCariGlobal()">' +
          '</div>' +
          '<div class="search-quick-tags">' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Meja\')">Meja</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Perawatan\')">Perawatan</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Afdy\')">Afdy</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Gara\')">Gara</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Naufal\')">Naufal</button>' +
          '</div>' +
          '<div class="search-results" id="hasil-cari-global"></div>' +
        '</div>' +
      '</div>';
    document.body.insertAdjacentHTML("beforeend", searchHtml);
  }

  if (!document.getElementById("bottom-nav")) {
    var sesi = ambilSesi();
    var halaman = location.pathname.split("/").pop() || "index.html";
    var navHtml =
      '<nav class="bottom-nav" id="bottom-nav">' +
        '<div class="bottom-nav-inner">' +
          '<a href="index.html" class="bottom-nav-item ' + (halaman === "index.html" ? "aktif" : "") + '"><span>🏠</span><span>Beranda</span></a>' +
          '<button type="button" class="bottom-nav-item" onclick="bukaCari()"><span>🔍</span><span>Cari</span></button>' +
          '<a href="pembuatan.html" onclick="mintaLayanan(event, \'pembuatan.html\')" class="bottom-nav-item ' + (halaman === "pembuatan.html" || halaman === "perawatan.html" ? "aktif" : "") + '"><span>🛠️</span><span>Pesan</span></a>' +
          '<button type="button" class="bottom-nav-item ' + (halaman === "customer.html" || halaman === "pengrajin.html" || halaman === "admin.html" ? "aktif" : "") + '" onclick="bukaAkunMobile()"><span>👤</span><span>' + (sesi ? "Dashboard" : "Masuk") + '</span></button>' +
        '</div>' +
      '</nav>';
    document.body.insertAdjacentHTML("beforeend", navHtml);
  }
}

function bukaAkunMobile() {
  var sesi = ambilSesi();
  if (sesi) {
    location.href = halamanRole(sesi.role);
  } else {
    bukaModal("login");
  }
}

function isiDemo(role, email, pass) {
  tampilForm("login");
  document.getElementById("login-role").value = role;
  document.getElementById("login-email").value = email;
  document.getElementById("login-password").value = pass;
  tampilToast("Akun demo siap. Klik Masuk untuk melanjutkan.", "sukses");
}

function toggleFieldPengrajin() {
  var role = document.getElementById("daftar-role").value;
  var box = document.getElementById("field-extra-pengrajin");
  if (box) {
    box.style.display = (role === "pengrajin") ? "grid" : "none";
  }
}

function bukaModal(form) {
  pastikanModalGlobal();
  var modal = document.getElementById("modal");
  modal.classList.add("terbuka");
  tampilForm(form || "login");
}

function tutupModal() {
  var modal = document.getElementById("modal");
  if (modal) modal.classList.remove("terbuka");
}

function klikLatar(event) {
  if (event.target.id === "modal") tutupModal();
}

function tampilForm(nama) {
  document.getElementById("form-login").style.display = (nama === "login") ? "grid" : "none";
  document.getElementById("form-daftar").style.display = (nama === "daftar") ? "grid" : "none";
  document.getElementById("modal-judul").textContent = (nama === "login") ? "Masuk ke KanuKai" : "Daftar Akun KanuKai";
  tampilPesan("");
}

function tampilPesan(teks) {
  var el = document.getElementById("pesan");
  if (!el) return;
  if (!teks) {
    el.style.display = "none";
  } else {
    el.textContent = teks;
    el.style.display = "block";
  }
}

function bukaCari(kataAwal) {
  pastikanModalGlobal();
  var modal = document.getElementById("modal-cari");
  modal.classList.add("terbuka");
  var input = document.getElementById("input-cari-global");
  input.value = kataAwal || "";
  jalankanCariGlobal();
  setTimeout(function () { input.focus(); }, 60);
}

function isiKataCari(kata) {
  var input = document.getElementById("input-cari-global");
  if (input) {
    input.value = kata;
    jalankanCariGlobal();
  }
}

function tutupCari() {
  var modal = document.getElementById("modal-cari");
  if (modal) modal.classList.remove("terbuka");
}

function jalankanCariGlobal() {
  var q = (document.getElementById("input-cari-global").value || "").trim().toLowerCase();
  var wadah = document.getElementById("hasil-cari-global");
  wadah.innerHTML = "";

  var itemLayanan = [
    { judul: "Pembuatan Furniture Custom", sub: "Meja, Rak, Lemari, Kursi • Kayu Jati, Mahoni, Pinus, Plywood", tag: "Layanan", aksi: function () { tutupCari(); bukaLayananLangsung("pembuatan.html"); } },
    { judul: "Perawatan & Perbaikan Furniture", sub: "Perbaikan struktur, Finishing / Pengecatan, Perawatan Permukaan", tag: "Layanan", aksi: function () { tutupCari(); bukaLayananLangsung("perawatan.html"); } }
  ];

  var hasil = [];

  itemLayanan.forEach(function (l) {
    if (!q || (l.judul + " " + l.sub).toLowerCase().indexOf(q) !== -1) {
      hasil.push(l);
    }
  });

  var users = ambilUsers();
  users.forEach(function (u) {
    if (u.role === "pengrajin" && u.verified) {
      var gabungan = (u.nama + " " + (u.kota || "") + " " + (u.keahlian || "") + " " + (u.deskripsi || "")).toLowerCase();
      if (!q || gabungan.indexOf(q) !== -1) {
        hasil.push({
          judul: u.nama + " (" + (u.kota || "Indonesia") + ")",
          sub: (u.keahlian || "Pengrajin Furniture") + " • ★ " + (u.rating || "Baru"),
          tag: "Pengrajin",
          aksi: function () {
            tutupCari();
            if (typeof bukaProfilPengrajin === "function") {
              bukaProfilPengrajin(u.email);
            } else {
              location.href = "index.html#pengrajin";
            }
          }
        });
      }
    }
  });

  var sesi = ambilSesi();
  if (sesi) {
    var pesanan = ambilPesanan();
    pesanan.forEach(function (p) {
      var bolehLihat = (sesi.role === "admin") || (sesi.role === "pengrajin") || (p.customerEmail === sesi.email);
      if (bolehLihat) {
        var teks = (p.kode + " " + p.layanan + " " + p.judul + " " + p.detail.join(" ")).toLowerCase();
        if (q && teks.indexOf(q) !== -1) {
          hasil.push({
            judul: p.kode + " — " + p.layanan + ": " + p.judul,
            sub: "Status: " + p.status.toUpperCase() + " • " + p.penawaran.length + " penawaran",
            tag: "Pesanan",
            aksi: function () {
              tutupCari();
              location.href = halamanRole(sesi.role);
            }
          });
        }
      }
    });
  }

  if (hasil.length === 0) {
    wadah.appendChild(buatEl("p", "Tidak ada hasil yang cocok untuk \"" + q + "\".", "kosong"));
    return;
  }

  hasil.forEach(function (item) {
    var row = buatEl("div", "", "search-item");
    var kiri = buatEl("div");
    kiri.appendChild(buatEl("strong", item.judul));
    kiri.appendChild(buatEl("small", item.sub));
    row.appendChild(kiri);
    row.appendChild(buatEl("span", item.tag, "badge badge-tunggu"));
    row.onclick = item.aksi;
    wadah.appendChild(row);
  });
}

function bukaLayananLangsung(tujuan) {
  var sesi = ambilSesi();
  if (sesi == null) {
    tujuanSetelahLogin = tujuan;
    bukaModal("login");
    tampilToast("Masuk sebagai Customer dulu untuk membuat pesanan.");
  } else if (sesi.role === "customer") {
    location.href = tujuan;
  } else {
    tampilToast("Formulir pemesanan khusus untuk akun Customer.", "error");
    location.href = halamanRole(sesi.role);
  }
}

function mintaLayanan(event, tujuan) {
  event.preventDefault();
  bukaLayananLangsung(tujuan);
}

// login & daftar

function prosesLogin(event) {
  event.preventDefault();
  var role = document.getElementById("login-role").value;
  var email = document.getElementById("login-email").value.trim().toLowerCase();
  var password = document.getElementById("login-password").value;

  var users = ambilUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email && users[i].password === password && users[i].role === role) {
      selesaiMasuk(users[i]);
      return;
    }
  }
  tampilPesan("Email, password, atau peran tidak cocok.");
}

function prosesDaftar(event) {
  event.preventDefault();
  var nama = document.getElementById("daftar-nama").value.trim();
  var role = document.getElementById("daftar-role").value;
  var kota = document.getElementById("daftar-kota").value.trim();
  var email = document.getElementById("daftar-email").value.trim().toLowerCase();
  var password = document.getElementById("daftar-password").value;

  if (password.length < 6) {
    tampilPesan("Password minimal 6 karakter.");
    return;
  }

  var users = ambilUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].email === email) {
      tampilPesan("Email sudah terdaftar. Silakan masuk.");
      return;
    }
  }

  var userBaru = {
    nama: nama,
    role: role,
    email: email,
    password: password,
    verified: (role === "customer"),
    kota: kota || "Indonesia",
    keahlian: role === "pengrajin" ? (document.getElementById("daftar-keahlian").value.trim() || "Furniture Kayu Custom") : "",
    pengalaman: role === "pengrajin" ? (document.getElementById("daftar-pengalaman").value.trim() || "1 tahun") : "",
    deskripsi: role === "pengrajin" ? "Pengrajin terdaftar di KanuKai." : "",
    rating: 0,
    jumlahUlasan: 0,
    proyekSelesai: 0
  };

  users.push(userBaru);
  simpanUsers(users);
  if (role === "pengrajin") {
    buatNotif("role:admin", "🛠️", "Pengrajin baru mendaftar: " + userBaru.nama + " (" + userBaru.kota + "). Menunggu verifikasi.", "admin.html");
  }
  selesaiMasuk(userBaru);
}

function selesaiMasuk(user) {
  localStorage.setItem(KUNCI_SESI, JSON.stringify({
    nama: user.nama,
    email: user.email,
    role: user.role
  }));
  tutupModal();

  if (user.role === "customer") {
    if (tujuanSetelahLogin !== "") {
      location.href = tujuanSetelahLogin;
    } else {
      location.href = "customer.html";
    }
  } else {
    location.href = halamanRole(user.role);
  }
}

function keluar() {
  localStorage.removeItem(KUNCI_SESI);
  location.href = "index.html";
}

// navbar

function updateNavbar() {
  var el = document.getElementById("nav-akun");
  if (!el) return;
  el.innerHTML = "";

  var sesi = ambilSesi();
  if (sesi == null) {
    var btnMasuk = buatEl("button", "Masuk", "icon-btn");
    btnMasuk.type = "button";
    btnMasuk.onclick = function () {
      tujuanSetelahLogin = "";
      bukaModal("login");
    };
    el.appendChild(btnMasuk);
    return;
  }

  var wrap = buatEl("div", "", "nav-user-box");

  wrap.appendChild(buatLonceng());

  var labelRole = sesi.role.charAt(0).toUpperCase() + sesi.role.slice(1);
  var pill = buatEl("span", labelRole, "nav-user-pill");
  wrap.appendChild(pill);

  var linkDash = buatEl("a", sesi.role === "customer" ? "Pesanan Saya" : "Dashboard", "nav-dash-link");
  linkDash.href = halamanRole(sesi.role);
  wrap.appendChild(linkDash);

  var btnKeluar = buatEl("button", "Keluar", "nav-keluar-btn");
  btnKeluar.type = "button";
  btnKeluar.onclick = keluar;
  wrap.appendChild(btnKeluar);

  el.appendChild(wrap);
}

// notifikasi
// penerima notif: email user, atau "role:admin" untuk semua admin

var KUNCI_NOTIF = "kanukai_notif_v3";
var jumlahNotifTerakhir = -1;

function ambilNotif() {
  var data = localStorage.getItem(KUNCI_NOTIF);
  if (data == null) return [];
  return JSON.parse(data);
}

function simpanNotif(daftar) {
  localStorage.setItem(KUNCI_NOTIF, JSON.stringify(daftar));
}

// buat notifikasi baru
function buatNotif(untuk, ikon, teks, tautan) {
  if (!untuk) return;
  var daftar = ambilNotif();
  daftar.push({
    id: "ntf-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    untuk: untuk,
    ikon: ikon,
    teks: teks,
    tautan: tautan,
    waktu: waktuSekarang(),
    dibaca: false
  });
  // dibatasi 150 biar localStorage tidak penuh
  if (daftar.length > 150) {
    daftar = daftar.slice(daftar.length - 150);
  }
  simpanNotif(daftar);
}

// kirim ke semua pengrajin terverifikasi
function buatNotifKePengrajin(ikon, teks, tautan) {
  var users = ambilUsers();
  for (var i = 0; i < users.length; i++) {
    if (users[i].role === "pengrajin" && users[i].verified) {
      buatNotif(users[i].email, ikon, teks, tautan);
    }
  }
}

function notifSaya() {
  var sesi = ambilSesi();
  if (!sesi) return [];
  var hasil = [];
  ambilNotif().forEach(function (n) {
    var milikku = (n.untuk === sesi.email) || (sesi.role === "admin" && n.untuk === "role:admin");
    if (milikku) hasil.push(n);
  });
  hasil.reverse();
  return hasil;
}

function hitungNotifBaru() {
  var jumlah = 0;
  notifSaya().forEach(function (n) {
    if (!n.dibaca) jumlah++;
  });
  return jumlah;
}

function tandaiNotifDibaca(id) {
  var daftar = ambilNotif();
  daftar.forEach(function (n) {
    if (n.id === id) n.dibaca = true;
  });
  simpanNotif(daftar);
}

function tandaiSemuaNotifDibaca() {
  var sesi = ambilSesi();
  if (!sesi) return;
  var daftar = ambilNotif();
  daftar.forEach(function (n) {
    var milikku = (n.untuk === sesi.email) || (sesi.role === "admin" && n.untuk === "role:admin");
    if (milikku) n.dibaca = true;
  });
  simpanNotif(daftar);
  perbaruiLonceng();
}

function buatLonceng() {
  var wrap = buatEl("div", "", "lonceng-wrap");
  wrap.id = "lonceng-wrap";

  var tombol = buatEl("button", "🔔", "lonceng-btn");
  tombol.type = "button";
  tombol.id = "lonceng-btn";
  tombol.title = "Notifikasi";
  tombol.onclick = function (e) {
    e.stopPropagation();
    gantiPanelNotif();
  };

  var badge = buatEl("span", "", "lonceng-badge");
  badge.id = "lonceng-badge";
  tombol.appendChild(badge);

  var panel = buatEl("div", "", "lonceng-panel");
  panel.id = "lonceng-panel";
  panel.onclick = function (e) { e.stopPropagation(); };

  wrap.appendChild(tombol);
  wrap.appendChild(panel);
  perbaruiLonceng();
  return wrap;
}

function gantiPanelNotif() {
  var panel = document.getElementById("lonceng-panel");
  if (!panel) return;
  if (panel.classList.contains("buka")) {
    panel.classList.remove("buka");
  } else {
    isiPanelNotif();
    panel.classList.add("buka");
  }
}

function tutupPanelNotif() {
  var panel = document.getElementById("lonceng-panel");
  if (panel) panel.classList.remove("buka");
}

function perbaruiLonceng() {
  var badge = document.getElementById("lonceng-badge");
  if (!badge) return;
  var jumlah = hitungNotifBaru();
  jumlahNotifTerakhir = jumlah;
  if (jumlah > 0) {
    badge.textContent = jumlah > 9 ? "9+" : String(jumlah);
    badge.style.display = "flex";
  } else {
    badge.style.display = "none";
  }
  var panel = document.getElementById("lonceng-panel");
  if (panel && panel.classList.contains("buka")) isiPanelNotif();
}

function isiPanelNotif() {
  var panel = document.getElementById("lonceng-panel");
  if (!panel) return;
  panel.innerHTML = "";

  var kepala = buatEl("div", "", "lonceng-kepala");
  kepala.appendChild(buatEl("strong", "Notifikasi"));
  var tombolSemua = buatEl("button", "Tandai semua dibaca", "lonceng-semua");
  tombolSemua.type = "button";
  tombolSemua.onclick = tandaiSemuaNotifDibaca;
  kepala.appendChild(tombolSemua);
  panel.appendChild(kepala);

  var daftar = notifSaya();
  if (daftar.length === 0) {
    panel.appendChild(buatEl("p", "Belum ada notifikasi.", "lonceng-kosong"));
    return;
  }

  var isi = buatEl("div", "", "lonceng-isi");
  daftar.slice(0, 30).forEach(function (n) {
    var item = buatEl("button", "", "lonceng-item" + (n.dibaca ? "" : " baru"));
    item.type = "button";
    item.appendChild(buatEl("span", n.ikon, "lonceng-ikon"));

    var kolom = buatEl("div", "", "lonceng-teks");
    kolom.appendChild(buatEl("p", n.teks));
    kolom.appendChild(buatEl("small", n.waktu));
    item.appendChild(kolom);

    item.onclick = function () { bukaNotif(n); };
    isi.appendChild(item);
  });
  panel.appendChild(isi);
}

function bukaNotif(n) {
  tandaiNotifDibaca(n.id);
  var halamanIni = location.pathname.split("/").pop() || "index.html";
  if (n.tautan && n.tautan !== halamanIni) {
    location.href = n.tautan;
  } else {
    perbaruiLonceng();
    tutupPanelNotif();
    location.reload();
  }
}

document.addEventListener("click", function () {
  tutupPanelNotif();
});

// sinkron kalau tab lain mengubah notifikasi
window.addEventListener("storage", function (e) {
  if (e.key !== KUNCI_NOTIF) return;
  var sebelum = jumlahNotifTerakhir;
  var sekarang = hitungNotifBaru();
  perbaruiLonceng();
  if (sebelum !== -1 && sekarang > sebelum) {
    var terbaru = notifSaya()[0];
    if (terbaru) tampilToast("🔔 " + terbaru.teks, "sukses");
  }
});

function teksSisaNego(tawaran, oleh) {
  var sisa = sisaNego(tawaran, oleh);
  if (sisa === 0) return "Batas nego habis, silakan Terima atau Tolak.";
  return "Sisa nego kamu: " + sisa + "x.";
}

function notifResponNegosiasi(p, t, aksi, sesi) {
  var olehCustomer = (sesi.role === "customer");
  var tujuanCustomer = "customer.html";
  var tujuanPengrajin = "pengrajin.html";

  if (aksi === "nego") {
    if (olehCustomer) {
      buatNotif(t.pengrajinEmail, "💬", p.customerNama + " mengajukan nego " + formatRupiah(t.harga) + " untuk " + p.judul + " (" + p.kode + "). " + teksSisaNego(t, "pengrajin"), tujuanPengrajin);
    } else {
      buatNotif(p.customerEmail, "💬", t.pengrajinNama + " mengajukan nego balik " + formatRupiah(t.harga) + " untuk " + p.judul + ". " + teksSisaNego(t, "customer"), tujuanCustomer);
    }
  } else if (aksi === "tolak") {
    if (olehCustomer) {
      buatNotif(t.pengrajinEmail, "❌", "Penawaranmu untuk " + p.judul + " (" + p.kode + ") ditolak customer.", tujuanPengrajin);
    } else {
      buatNotif(p.customerEmail, "❌", t.pengrajinNama + " menolak nego untuk " + p.judul + ".", tujuanCustomer);
    }
  } else if (aksi === "terima") {
    if (olehCustomer) {
      buatNotif(t.pengrajinEmail, "🤝", "DEAL! " + p.customerNama + " menyetujui " + formatRupiah(t.harga) + " untuk " + p.judul + ". Menunggu pembayaran Escrow.", tujuanPengrajin);
    } else {
      buatNotif(p.customerEmail, "🤝", "DEAL! " + t.pengrajinNama + " menyetujui " + formatRupiah(t.harga) + " untuk " + p.judul + ". Silakan bayar lewat Escrow.", tujuanCustomer);
    }
  }
}

// penjaga halaman

function jagaHalaman(roleBoleh, tujuan) {
  var sesi = ambilSesi();
  if (sesi == null) {
    var url = "index.html?login=1";
    if (tujuan) url += "&tujuan=" + tujuan;
    location.replace(url);
  } else if (sesi.role !== roleBoleh) {
    location.replace(halamanRole(sesi.role));
  }
}

function cekParameterUrl() {
  var params = new URLSearchParams(location.search);
  if (params.get("login") === "1") {
    var tujuan = params.get("tujuan");
    if (tujuan && (tujuan.indexOf("pembuatan.html") === 0 || tujuan.indexOf("perawatan.html") === 0 || tujuan === "customer.html")) {
      tujuanSetelahLogin = tujuan;
    }
    bukaModal("login");
  }
}

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    tutupModal();
    tutupCari();
  }
});

document.addEventListener("DOMContentLoaded", function () {
  ambilUsers();
  ambilPesanan();
  pastikanModalGlobal();
  updateNavbar();
  cekParameterUrl();
});