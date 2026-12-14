var KUNCI_SESI = "kanukai_sesi_v3";
var KUNCI_PENDING_PESANAN = "kanukai_pending_pesanan";
var KUNCI_PENDING_NOTIF = "kanukai_pending_notif";
var KUNCI_PUSH_SUB = "kanukai_push_sub";
var META_MARKER = "\n\n[[KK_META:";

var _cacheUsers = [];
var _cachePesanan = [];
var _cacheNotif = [];
var _dataSiap = false;
var _swReg = null;
var _swReloading = false;
var _channelRealtime = null;
var _profilFotoSementara = "";

var tujuanSetelahLogin = "";

var TAHAP_PROGRES = [
  "Persiapan Bahan",
  "Perakitan",
  "Finishing",
  "Siap Antar",
  "Selesai"
];

var DAFTAR_JENIS_KAYU_UMUM = [
  "Jati",
  "Mahoni",
  "Pinus",
  "Plywood",
  "Blockboard",
  "Sungkai",
  "Trembesi"
];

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
  }, 3400);
}

// web push notification & service worker (auto-update + VAPID support)

function urlBase64ToUint8Array(base64String) {
  var padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  var rawData = window.atob(base64);
  var outputArray = new Uint8Array(rawData.length);
  for (var i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function daftarkanPushSubscription(reg) {
  if (!reg || !reg.pushManager) return;
  if (typeof KANUKAI_VAPID_PUBLIC_KEY === "undefined" || !KANUKAI_VAPID_PUBLIC_KEY) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  reg.pushManager.getSubscription().then(function (sub) {
    if (sub) return sub;
    return reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(KANUKAI_VAPID_PUBLIC_KEY)
    });
  }).then(function (sub) {
    if (!sub) return;
    var subJson = sub.toJSON ? sub.toJSON() : JSON.parse(JSON.stringify(sub));
    localStorage.setItem(KUNCI_PUSH_SUB, JSON.stringify(subJson));
    var sesi = ambilSesi();
    if (sesi && _dataSiap) {
      var u = cariUserByEmail(sesi.email);
      if (u && JSON.stringify(u.pushSub || {}) !== JSON.stringify(subJson)) {
        u.pushSub = subJson;
        simpanUsers(_cacheUsers);
      }
    }
  }).catch(function (err) {
    console.warn("Push subscription belum aktif:", err);
  });
}

function daftarkanServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (_swReloading) return;
    _swReloading = true;
    tampilToast("Versi terbaru KanuKai tersedia, memuat ulang...", "sukses");
    setTimeout(function () {
      location.reload();
    }, 800);
  });

  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
    _swReg = reg;
    if (reg.waiting) {
      reg.waiting.postMessage({ type: "SKIP_WAITING" });
    }
    reg.addEventListener("updatefound", function () {
      var newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener("statechange", function () {
        if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
          newWorker.postMessage({ type: "SKIP_WAITING" });
        }
      });
    });
    reg.update().catch(function () {});
    daftarkanPushSubscription(reg);
  }).catch(function (err) {
    console.error("Gagal daftar Service Worker:", err);
  });
}

function mintaIzinNotifBrowser() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") {
    Notification.requestPermission().then(function (status) {
      if (status === "granted" && _swReg) {
        daftarkanPushSubscription(_swReg);
      }
    });
  } else if (Notification.permission === "granted" && _swReg) {
    daftarkanPushSubscription(_swReg);
  }
}

function kirimPushNotifSistem(judul, pesan, tautan) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  var opsi = {
    body: pesan,
    icon: "images/logo.png",
    badge: "images/logo.png",
    tag: "kanukai-" + Date.now(),
    data: { url: tautan || "index.html" }
  };

  if (_swReg && _swReg.showNotification) {
    _swReg.showNotification(judul, opsi);
  } else {
    var n = new Notification(judul, opsi);
    n.onclick = function () {
      window.focus();
      if (tautan) location.href = tautan;
      n.close();
    };
  }
}

function kirimWebPushServer(emailTarget, judul, pesan, tautan) {
  if (typeof KANUKAI_VAPID_PUBLIC_KEY === "undefined" || !KANUKAI_VAPID_PUBLIC_KEY) return;
  if (!sb || !sb.functions || !sb.functions.invoke) return;

  var targets = [];
  if (emailTarget === "role:admin") {
    _cacheUsers.forEach(function (u) {
      if (u.role === "admin" && u.pushSub) targets.push(u.pushSub);
    });
  } else {
    var u = cariUserByEmail(emailTarget);
    if (u && u.pushSub) targets.push(u.pushSub);
  }

  targets.forEach(function (sub) {
    sb.functions.invoke("send-web-push", {
      body: {
        subscription: sub,
        title: judul || "KanuKai",
        body: pesan,
        url: tautan || "index.html"
      }
    }).catch(function () {});
  });
}

// konversi snake_case <-> camelCase + metadata profil/portofolio

function ekstrakMetaDeskripsi(raw) {
  var teks = raw || "";
  var idx = teks.indexOf(META_MARKER);
  if (idx === -1) {
    return { deskripsi: teks, meta: {} };
  }
  var bersih = teks.slice(0, idx);
  var sisa = teks.slice(idx + META_MARKER.length);
  var akhir = sisa.lastIndexOf("]]");
  if (akhir !== -1) {
    sisa = sisa.slice(0, akhir);
  }
  var meta = {};
  try {
    meta = JSON.parse(sisa) || {};
  } catch (e) {
    meta = {};
  }
  return { deskripsi: bersih, meta: meta };
}

function gabungMetaDeskripsi(deskripsi, meta) {
  var bersih = (deskripsi || "").trim();
  var payload = {};
  var adaIsi = false;

  var kunci = [
    "telepon",
    "alamat",
    "fotoProfil",
    "spesialisasiKayu",
    "hargaMin",
    "hargaMax",
    "portofolio",
    "resetToken",
    "resetExpiry",
    "pushSub"
  ];
  kunci.forEach(function (k) {
    var val = meta[k];
    if (Array.isArray(val) && val.length > 0) {
      payload[k] = val;
      adaIsi = true;
    } else if (val && typeof val === "object" && !Array.isArray(val) && Object.keys(val).length > 0) {
      payload[k] = val;
      adaIsi = true;
    } else if (typeof val === "number" && val > 0) {
      payload[k] = val;
      adaIsi = true;
    } else if (typeof val === "string" && val.trim() !== "") {
      payload[k] = val.trim();
      adaIsi = true;
    }
  });

  if (!adaIsi) return bersih;
  return bersih + META_MARKER + JSON.stringify(payload) + "]]";
}

function userToJs(r) {
  var parsed = ekstrakMetaDeskripsi(r.deskripsi || "");
  var m = parsed.meta || {};
  return {
    nama: r.nama,
    role: r.role,
    email: r.email,
    password: r.password,
    verified: !!r.verified,
    kota: r.kota || "",
    keahlian: r.keahlian || "",
    pengalaman: r.pengalaman || "",
    deskripsi: parsed.deskripsi || "",
    rating: Number(r.rating || 0),
    jumlahUlasan: Number(r.jumlah_ulasan || 0),
    proyekSelesai: Number(r.proyek_selesai || 0),
    telepon: r.telepon || m.telepon || "",
    alamat: r.alamat || m.alamat || "",
    fotoProfil: r.foto_profil || m.fotoProfil || "",
    spesialisasiKayu: Array.isArray(r.spesialisasi_kayu) ? r.spesialisasi_kayu : (Array.isArray(m.spesialisasiKayu) ? m.spesialisasiKayu : []),
    hargaMin: Number(r.harga_min || m.hargaMin || 0),
    hargaMax: Number(r.harga_max || m.hargaMax || 0),
    portofolio: Array.isArray(r.portofolio) ? r.portofolio : (Array.isArray(m.portofolio) ? m.portofolio : []),
    resetToken: m.resetToken || "",
    resetExpiry: Number(m.resetExpiry || 0),
    pushSub: r.push_sub || m.pushSub || null
  };
}

function userToDb(u) {
  return {
    email: u.email,
    nama: u.nama,
    role: u.role,
    password: u.password,
    verified: !!u.verified,
    kota: u.kota || "",
    keahlian: u.keahlian || "",
    pengalaman: u.pengalaman || "",
    deskripsi: gabungMetaDeskripsi(u.deskripsi || "", {
      telepon: u.telepon || "",
      alamat: u.alamat || "",
      fotoProfil: u.fotoProfil || "",
      spesialisasiKayu: u.spesialisasiKayu || [],
      hargaMin: Number(u.hargaMin || 0),
      hargaMax: Number(u.hargaMax || 0),
      portofolio: u.portofolio || [],
      resetToken: u.resetToken || "",
      resetExpiry: Number(u.resetExpiry || 0),
      pushSub: u.pushSub || null
    }),
    rating: Number(u.rating || 0),
    jumlah_ulasan: Number(u.jumlahUlasan || 0),
    proyek_selesai: Number(u.proyekSelesai || 0)
  };
}

function pesananToJs(r) {
  return {
    id: Number(r.id),
    kode: r.kode,
    layanan: r.layanan,
    judul: r.judul,
    detail: r.detail || [],
    foto: r.foto || [],
    customerNama: r.customer_nama,
    customerEmail: r.customer_email,
    tanggal: r.tanggal,
    status: r.status,
    penawaran: r.penawaran || [],
    pemenang: r.pemenang || null,
    pembayaran: r.pembayaran || null,
    progres: Number(r.progres || 0),
    ulasan: r.ulasan || null
  };
}

function pesananToDb(p) {
  return {
    id: Number(p.id),
    kode: p.kode,
    layanan: p.layanan,
    judul: p.judul,
    detail: p.detail || [],
    foto: p.foto || [],
    customer_nama: p.customerNama,
    customer_email: p.customerEmail,
    tanggal: p.tanggal,
    status: p.status,
    penawaran: p.penawaran || [],
    pemenang: p.pemenang || null,
    pembayaran: p.pembayaran || null,
    progres: Number(p.progres || 0),
    ulasan: p.ulasan || null
  };
}

function renderUlangHalamanAktif() {
  if (typeof tampilAdmin === "function") tampilAdmin();
  if (typeof tampilPesananCustomer === "function") tampilPesananCustomer();
  if (typeof tampilDashboardPengrajin === "function") tampilDashboardPengrajin();
  if (typeof tampilDaftarPengrajin === "function") {
    tampilStatistikBeranda();
    tampilFilterKota();
    tampilDaftarPengrajin();
  }
}

async function muatUlangSemuaDariSupabase() {
  var resUsers = await sb.from("users").select("*");
  if (resUsers.data) _cacheUsers = resUsers.data.map(userToJs);

  var resPesanan = await sb.from("pesanan").select("*").order("id", { ascending: true });
  if (resPesanan.data) _cachePesanan = resPesanan.data.map(pesananToJs);

  var resNotif = await sb.from("notifikasi").select("*");
  if (resNotif.data) _cacheNotif = resNotif.data;
}

// langganan Supabase Realtime lintas perangkat

function mulaiRealtimeSupabase() {
  if (_channelRealtime || typeof sb === "undefined") return;

  _channelRealtime = sb.channel("kanukai-realtime-sync")
    .on("postgres_changes", { event: "*", schema: "public", table: "pesanan" }, async function () {
      var resPesanan = await sb.from("pesanan").select("*").order("id", { ascending: true });
      if (resPesanan.data) {
        _cachePesanan = resPesanan.data.map(pesananToJs);
      }
      var resUsers = await sb.from("users").select("*");
      if (resUsers.data) {
        _cacheUsers = resUsers.data.map(userToJs);
      }
      renderUlangHalamanAktif();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "users" }, async function () {
      var resUsers = await sb.from("users").select("*");
      if (resUsers.data) {
        _cacheUsers = resUsers.data.map(userToJs);
        var sesi = ambilSesi();
        if (sesi) {
          var terbaru = cariUserByEmail(sesi.email);
          if (terbaru && terbaru.nama !== sesi.nama) {
            sesi.nama = terbaru.nama;
            localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi));
          }
        }
        updateNavbar();
        renderUlangHalamanAktif();
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "notifikasi" }, function (payload) {
      if (payload.eventType === "INSERT" && payload.new) {
        var n = payload.new;
        var sudahAda = _cacheNotif.some(function (x) { return x.id === n.id; });
        if (!sudahAda) {
          _cacheNotif.push(n);
        }
        perbaruiLonceng();

        var sesi = ambilSesi();
        if (!sesi) return;
        var milikku = (n.untuk === sesi.email) || (sesi.role === "admin" && n.untuk === "role:admin");
        if (milikku) {
          tampilToast(n.ikon + " " + n.teks, "sukses");
          kirimPushNotifSistem("KanuKai — Pembaruan Pesanan", n.teks, n.tautan);
        }
      } else if (payload.eventType === "UPDATE" && payload.new) {
        var upd = payload.new;
        for (var i = 0; i < _cacheNotif.length; i++) {
          if (_cacheNotif[i].id === upd.id) {
            _cacheNotif[i] = upd;
            break;
          }
        }
        perbaruiLonceng();
      } else if (payload.eventType === "DELETE" && payload.old) {
        _cacheNotif = _cacheNotif.filter(function (x) { return x.id !== payload.old.id; });
        perbaruiLonceng();
      }
    })
    .subscribe();
}

var siapSupabase = (async function () {
  try {
    localStorage.removeItem("kanukai_users_v3");
    localStorage.removeItem("kanukai_pesanan_v3");
    localStorage.removeItem("kanukai_notif_v3");

    if (typeof sb === "undefined") {
      console.error("Supabase client (sb) belum dimuat.");
      return;
    }

    var pendingRaw = localStorage.getItem(KUNCI_PENDING_PESANAN);
    if (pendingRaw) {
      var pendingObj = JSON.parse(pendingRaw);
      await sb.from("pesanan").upsert(pesananToDb(pendingObj));
      localStorage.removeItem(KUNCI_PENDING_PESANAN);
    }

    var pendingNotifRaw = localStorage.getItem(KUNCI_PENDING_NOTIF);
    if (pendingNotifRaw) {
      var pendingNotifList = JSON.parse(pendingNotifRaw);
      if (pendingNotifList.length > 0) {
        await sb.from("notifikasi").upsert(pendingNotifList);
      }
      localStorage.removeItem(KUNCI_PENDING_NOTIF);
    }

    await muatUlangSemuaDariSupabase();
    mulaiRealtimeSupabase();
  } catch (err) {
    console.error("Gagal memuat data dari Supabase:", err);
  }
  _dataSiap = true;
})();

function unggahGambarStorage(fileList, prefix, maxFiles, callback) {
  var batas = maxFiles || 3;
  var files = Array.prototype.slice.call(fileList || []).slice(0, batas);
  if (files.length === 0) {
    callback([]);
    return;
  }
  var hasil = [];
  var selesai = 0;
  var tagPrefix = prefix || "pesanan";
  var maxLebar = (tagPrefix === "profil") ? 420 : 800;

  tampilToast("Mengunggah foto ke Supabase Storage...", "");

  files.forEach(function (file, idx) {
    if (!file.type || !file.type.startsWith("image/")) {
      selesai++;
      if (selesai === files.length) callback(hasil);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var skala = img.width > maxLebar ? maxLebar / img.width : 1;
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * skala);
        canvas.height = Math.round(img.height * skala);
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(async function (blob) {
          try {
            if (!blob) throw new Error("Gagal memproses gambar.");
            var namaFile = tagPrefix + "-" + Date.now() + "-" + idx + "-" + Math.floor(Math.random() * 1000) + ".jpg";
            var up = await sb.storage.from("kanukai-media").upload(namaFile, blob, {
              contentType: "image/jpeg",
              upsert: true
            });
            if (!up.error) {
              var pub = sb.storage.from("kanukai-media").getPublicUrl(namaFile);
              hasil.push(pub.data.publicUrl);
              tampilToast("Foto berhasil diunggah!", "sukses");
            } else {
              console.error("Upload gagal:", up.error);
              tampilToast("Gagal upload foto: " + up.error.message, "error");
            }
          } catch (err) {
            console.error("Error upload storage:", err);
            tampilToast("Gagal upload ke Supabase Storage.", "error");
          }
          selesai++;
          if (selesai === files.length) callback(hasil);
        }, "image/jpeg", 0.8);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function bacaFileGambar(fileList, callback) {
  unggahGambarStorage(fileList, "pesanan", 3, callback);
}

function ambilUsers() {
  return _cacheUsers;
}

function simpanUsers(users) {
  _cacheUsers = users;
  var rows = users.map(userToDb);
  sb.from("users").upsert(rows).then(function (res) {
    if (res.error) console.error("Gagal simpan users:", res.error);
  });
}

async function simpanSatuUser(user) {
  var ditemukan = false;
  for (var i = 0; i < _cacheUsers.length; i++) {
    if (_cacheUsers[i].email === user.email) {
      _cacheUsers[i] = user;
      ditemukan = true;
      break;
    }
  }
  if (!ditemukan) _cacheUsers.push(user);
  var res = await sb.from("users").upsert(userToDb(user));
  if (res.error) {
    console.error("Gagal simpan user:", res.error);
    return { ok: false, error: res.error.message };
  }
  return { ok: true };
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

function ambilPesanan() {
  return _cachePesanan;
}

function simpanSemuaPesanan(daftar) {
  _cachePesanan = daftar;
  var rows = daftar.map(pesananToDb);
  sb.from("pesanan").upsert(rows).then(function (res) {
    if (res.error) console.error("Gagal simpan pesanan:", res.error);
  });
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
  localStorage.setItem(KUNCI_PENDING_PESANAN, JSON.stringify(baru));
  simpanSemuaPesanan(daftar);

  buatNotifKePengrajin("📦", "Pesanan baru: " + baru.judul + " (" + baru.kode + ") menunggu penawaranmu.", "pengrajin.html");
  buatNotif("role:admin", "📦", "Pesanan baru " + baru.kode + " dari " + baru.customerNama + ": " + baru.judul, "admin.html");
  return baru;
}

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
      if (p.status === "dibatalkan" || p.status === "sengketa" || p.status === "refund") return false;
      for (var j = 0; j < p.penawaran.length; j++) {
        var t = p.penawaran[j];
        if (t.id === tawaranId) {
          if (t.status !== "aktif") return false;

          if (aksi === "nego") {
            var nominal = Number(hargaBaru);
            if (!nominal || nominal < 10000) return false;
            if (hitungNego(t, sesi.role) >= MAKS_NEGO) return false;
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
              estimasi: t.estimasi,
              progresFoto: []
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

function batalkanPesanan(pesananId, alasan) {
  var sesi = ambilSesi();
  if (!sesi) return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId) {
      var p = daftar[i];
      if (p.customerEmail !== sesi.email && sesi.role !== "admin") return false;
      if (p.status !== "menunggu" && p.status !== "negosiasi" && p.status !== "deal") return false;

      var alasanTeks = (alasan || "").trim() || "Dibatalkan oleh customer sebelum pembayaran Escrow.";
      p.status = "dibatalkan";

      var emailTerdampak = [];
      p.penawaran.forEach(function (t) {
        if (t.status === "aktif" || t.status === "diterima") {
          t.status = "ditolak";
          t.giliran = "";
          t.riwayat.push({
            oleh: "customer",
            nama: sesi.nama,
            harga: t.harga,
            aksi: "Membatalkan pesanan (" + alasanTeks + ")",
            waktu: waktuSekarang()
          });
          if (emailTerdampak.indexOf(t.pengrajinEmail) === -1) {
            emailTerdampak.push(t.pengrajinEmail);
          }
        }
      });

      p.pembayaran = {
        pembatalan: {
          oleh: sesi.nama,
          role: sesi.role,
          alasan: alasanTeks,
          waktu: waktuSekarang()
        }
      };

      simpanSemuaPesanan(daftar);

      emailTerdampak.forEach(function (em) {
        buatNotif(em, "🚫", "Pesanan " + p.judul + " (" + p.kode + ") dibatalkan oleh customer: " + alasanTeks, "pengrajin.html");
      });
      buatNotif("role:admin", "🚫", "Pesanan " + p.kode + " dibatalkan oleh " + sesi.nama + ".", "admin.html");
      return true;
    }
  }
  return false;
}

function bayarPesananEscrow(pesananId, metode, buktiUrl, catatanTransfer) {
  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "deal") {
      daftar[i].status = "menunggu_verifikasi";
      daftar[i].progres = 0;
      daftar[i].pembayaran = {
        metode: metode,
        nominal: daftar[i].pemenang ? daftar[i].pemenang.hargaFinal : 0,
        tanggalBayar: waktuSekarang(),
        buktiUrl: buktiUrl || "",
        catatanTransfer: (catatanTransfer || "").trim(),
        status: "Bukti pembayaran diunggah — menunggu verifikasi Admin",
        statusVerifikasi: "menunggu",
        catatanAdmin: "",
        diverifikasiPada: ""
      };
      simpanSemuaPesanan(daftar);
      if (daftar[i].pemenang) {
        buatNotif(daftar[i].pemenang.pengrajinEmail, "🧾", "Customer mengunggah bukti bayar Escrow untuk " + daftar[i].judul + " (" + daftar[i].kode + "). Menunggu konfirmasi Admin.", "pengrajin.html");
        buatNotif("role:admin", "💳", "Verifikasi Escrow: Bukti bayar " + formatRupiah(daftar[i].pemenang.hargaFinal) + " untuk " + daftar[i].kode + " menunggu konfirmasi.", "admin.html");
      }
      return true;
    }
  }
  return false;
}

function verifikasiPembayaranEscrow(pesananId, disetujui, catatanAdmin) {
  var sesi = ambilSesi();
  if (!sesi || sesi.role !== "admin") return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "menunggu_verifikasi") {
      var p = daftar[i];
      if (!p.pembayaran) p.pembayaran = {};

      if (disetujui) {
        p.status = "dikerjakan";
        p.progres = 0;
        p.pembayaran.statusVerifikasi = "terverifikasi";
        p.pembayaran.status = "Dana Escrow terverifikasi & ditahan aman oleh KanuKai";
        p.pembayaran.catatanAdmin = (catatanAdmin || "").trim();
        p.pembayaran.diverifikasiPada = waktuSekarang();
        simpanSemuaPesanan(daftar);

        buatNotif(p.customerEmail, "✅", "Pembayaran Escrow untuk " + p.judul + " (" + p.kode + ") telah diverifikasi Admin. Pengrajin mulai mengerjakan!", "customer.html");
        if (p.pemenang) {
          buatNotif(p.pemenang.pengrajinEmail, "💳", "Pembayaran Escrow " + p.kode + " terverifikasi Admin! Silakan mulai mengerjakan pesanan.", "pengrajin.html");
        }
      } else {
        var alasan = (catatanAdmin || "").trim() || "Bukti pembayaran tidak sesuai atau belum terbaca.";
        p.status = "deal";
        p.pembayaran.statusVerifikasi = "ditolak";
        p.pembayaran.status = "Bukti pembayaran ditolak Admin — silakan unggah ulang";
        p.pembayaran.catatanAdmin = alasan;
        p.pembayaran.diverifikasiPada = waktuSekarang();
        simpanSemuaPesanan(daftar);

        buatNotif(p.customerEmail, "⚠️", "Bukti pembayaran " + p.kode + " ditolak Admin: " + alasan + ". Silakan unggah ulang bukti transfer.", "customer.html");
      }
      return true;
    }
  }
  return false;
}

function updateProgresPesanan(pesananId, tahapBaru, fotoList, catatanProgres) {
  var daftar = ambilPesanan();
  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && (daftar[i].status === "dikerjakan" || daftar[i].status === "selesai")) {
      var p = daftar[i];
      var tahap = Number(tahapBaru);
      if (tahap < 0) tahap = 0;
      if (tahap >= TAHAP_PROGRES.length) tahap = TAHAP_PROGRES.length - 1;
      p.progres = tahap;

      if (p.pemenang) {
        if (!Array.isArray(p.pemenang.progresFoto)) p.pemenang.progresFoto = [];
        var fotos = Array.isArray(fotoList) ? fotoList : [];
        var cat = (catatanProgres || "").trim();
        if (fotos.length > 0 || cat) {
          p.pemenang.progresFoto.push({
            tahapIndex: tahap,
            tahapNama: TAHAP_PROGRES[tahap],
            foto: fotos,
            catatan: cat,
            waktu: waktuSekarang()
          });
        }
      }

      if (tahap >= TAHAP_PROGRES.length - 1 && p.status !== "selesai") {
        p.status = "selesai";
        if (p.pemenang) {
          var users = ambilUsers();
          for (var u = 0; u < users.length; u++) {
            if (users[u].email === p.pemenang.pengrajinEmail) {
              users[u].proyekSelesai = (users[u].proyekSelesai || 0) + 1;
            }
          }
          simpanUsers(users);
        }
      }
      simpanSemuaPesanan(daftar);

      if (p.status === "selesai") {
        buatNotif(p.customerEmail, "✅", "Pesananmu " + p.judul + " (" + p.kode + ") sudah SELESAI. Yuk beri ulasan!", "customer.html");
        buatNotif("role:admin", "✅", "Pesanan " + p.kode + " telah selesai dikerjakan.", "admin.html");
      } else {
        buatNotif(p.customerEmail, "🔨", "Progres " + p.judul + " (" + p.kode + "): " + TAHAP_PROGRES[tahap], "customer.html");
      }
      return true;
    }
  }
  return false;
}

function ajukanSengketaPesanan(pesananId, jenis, alasan, buktiUrl) {
  var sesi = ambilSesi();
  if (!sesi) return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId) {
      var p = daftar[i];
      if (p.customerEmail !== sesi.email) return false;
      if (p.status !== "dikerjakan" && p.status !== "selesai") return false;
      if (!p.pemenang) return false;

      p.pemenang.statusSebelumSengketa = p.status;
      p.status = "sengketa";
      p.pemenang.sengketa = {
        status: "terbuka",
        jenis: jenis || "Ajukan Pengembalian Dana (Refund)",
        alasan: (alasan || "").trim(),
        buktiUrl: buktiUrl || "",
        dibuatOleh: sesi.nama,
        dibuatPada: waktuSekarang(),
        tanggapanPengrajin: "",
        waktuTanggapan: "",
        keputusanAdmin: "",
        catatanAdmin: "",
        diputuskanPada: ""
      };

      simpanSemuaPesanan(daftar);
      buatNotif(p.pemenang.pengrajinEmail, "⚖️", "Customer mengajukan komplain/sengketa pada " + p.kode + " (" + jenis + ").", "pengrajin.html");
      buatNotif("role:admin", "⚖️", "Sengketa baru pada " + p.kode + " (" + jenis + ") dari " + sesi.nama + ". Perlu mediasi Admin.", "admin.html");
      return true;
    }
  }
  return false;
}

function tanggapiSengketaPengrajin(pesananId, tanggapan) {
  var sesi = ambilSesi();
  if (!sesi || sesi.role !== "pengrajin") return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "sengketa" && daftar[i].pemenang && daftar[i].pemenang.sengketa) {
      var p = daftar[i];
      if (p.pemenang.pengrajinEmail !== sesi.email) return false;
      p.pemenang.sengketa.tanggapanPengrajin = (tanggapan || "").trim();
      p.pemenang.sengketa.waktuTanggapan = waktuSekarang();
      simpanSemuaPesanan(daftar);

      buatNotif("role:admin", "💬", "Pengrajin " + sesi.nama + " memberi tanggapan sengketa pada " + p.kode + ".", "admin.html");
      buatNotif(p.customerEmail, "💬", "Pengrajin " + sesi.nama + " memberi tanggapan atas sengketa " + p.kode + ".", "customer.html");
      return true;
    }
  }
  return false;
}

function selesaikanSengketaAdmin(pesananId, keputusan, catatanAdmin) {
  var sesi = ambilSesi();
  if (!sesi || sesi.role !== "admin") return false;
  var daftar = ambilPesanan();

  for (var i = 0; i < daftar.length; i++) {
    if (daftar[i].id === pesananId && daftar[i].status === "sengketa" && daftar[i].pemenang && daftar[i].pemenang.sengketa) {
      var p = daftar[i];
      var s = p.pemenang.sengketa;
      var cat = (catatanAdmin || "").trim();

      if (keputusan === "refund") {
        p.status = "refund";
        s.status = "disetujui_refund";
        s.keputusanAdmin = "Disetujui Refund ke Customer";
        if (p.pembayaran) {
          p.pembayaran.status = "Dana Escrow dikembalikan (Refund) ke Customer";
        }
      } else if (keputusan === "lanjut") {
        p.status = "dikerjakan";
        s.status = "ditolak_refund";
        s.keputusanAdmin = "Lanjutkan Pengerjaan (Refund Ditolak)";
      } else {
        p.status = "selesai";
        s.status = "selesai";
        s.keputusanAdmin = "Mediasi Selesai";
      }

      s.catatanAdmin = cat;
      s.diputuskanPada = waktuSekarang();
      simpanSemuaPesanan(daftar);

      buatNotif(p.customerEmail, "⚖️", "Keputusan Admin untuk sengketa " + p.kode + ": " + s.keputusanAdmin + (cat ? " — " + cat : ""), "customer.html");
      buatNotif(p.pemenang.pengrajinEmail, "⚖️", "Keputusan Admin untuk sengketa " + p.kode + ": " + s.keputusanAdmin + (cat ? " — " + cat : ""), "pengrajin.html");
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
  localStorage.removeItem(KUNCI_SESI);
  location.href = "index.html";
}

function inisialNamaAkun(nama) {
  var bagian = (nama || "K").trim().split(/\s+/);
  if (bagian.length >= 2) {
    return (bagian[0][0] + bagian[1][0]).toUpperCase();
  }
  return bagian[0].slice(0, 2).toUpperCase();
}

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
            '<div class="auth-links-row">' +
              '<a href="#" onclick="tampilForm(\'lupa\'); return false;">Lupa password?</a>' +
            '</div>' +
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
            '<div class="field"><label>No. Telepon / WhatsApp</label>' +
              '<input type="tel" id="daftar-telepon" placeholder="Contoh: 081234567890"></div>' +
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
          '<form class="form-modal" id="form-lupa" style="display:none;" onsubmit="prosesLupaPassword(event)">' +
            '<p class="hint">Masukkan email akun terdaftar. Sistem akan membuat tautan &amp; kode pemulihan kata sandi untuk akunmu.</p>' +
            '<div class="field"><label>Email Akun</label>' +
              '<input type="email" id="lupa-email" placeholder="nama@email.com" required></div>' +
            '<button class="btn" type="submit">Buat Tautan Pemulihan</button>' +
            '<div id="lupa-hasil-box" class="hint" style="display:none;"></div>' +
            '<p class="ganti">Ingat kata sandi? <a href="#" onclick="tampilForm(\'login\'); return false;">Kembali masuk</a></p>' +
          '</form>' +
          '<form class="form-modal" id="form-reset" style="display:none;" onsubmit="prosesResetPassword(event)">' +
            '<div class="field"><label>Email Akun</label>' +
              '<input type="email" id="reset-email" placeholder="nama@email.com" required></div>' +
            '<div class="field"><label>Kode Pemulihan (6 digit)</label>' +
              '<input type="text" id="reset-token" placeholder="Masukkan kode 6 digit" required></div>' +
            '<div class="field"><label>Kata Sandi Baru</label>' +
              '<input type="password" id="reset-pass-baru" placeholder="Minimal 6 karakter" required></div>' +
            '<div class="field"><label>Konfirmasi Kata Sandi Baru</label>' +
              '<input type="password" id="reset-pass-konfirm" placeholder="Ulangi kata sandi baru" required></div>' +
            '<button class="btn btn-hijau" type="submit">Simpan Kata Sandi Baru</button>' +
            '<p class="ganti"><a href="#" onclick="tampilForm(\'login\'); return false;">Kembali ke halaman masuk</a></p>' +
          '</form>' +
          '<div class="demo-box" id="auth-demo-box">' +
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

  if (!document.getElementById("modal-profil-akun")) {
    var profilHtml =
      '<div class="modal" id="modal-profil-akun" onclick="if(event.target.id===\'modal-profil-akun\') tutupPengaturanProfil()">' +
        '<div class="modal-box lebar">' +
          '<button type="button" class="modal-x" onclick="tutupPengaturanProfil()" title="Tutup">✕</button>' +
          '<h2>Pengaturan Akun &amp; Profil</h2>' +
          '<div class="tabs" id="tabs-profil-akun" style="margin-bottom:14px;">' +
            '<button type="button" class="tab-btn aktif" data-tab="profil" onclick="gantiTabProfilAkun(\'profil\')">Profil Saya</button>' +
            '<button type="button" class="tab-btn" data-tab="sandi" onclick="gantiTabProfilAkun(\'sandi\')">Ubah Kata Sandi</button>' +
          '</div>' +
          '<form class="form-modal" id="form-pengaturan-profil" onsubmit="simpanPengaturanProfil(event)">' +
            '<div class="profil-foto-bar">' +
              '<div class="profil-avatar-besar" id="akun-avatar-preview">KK</div>' +
              '<div>' +
                '<label class="btn btn-garis btn-kecil" for="akun-foto-input" style="cursor:pointer;">📷 Ganti Foto Profil</label>' +
                '<input type="file" id="akun-foto-input" accept="image/*" style="display:none;" onchange="unggahFotoProfil(this.files)">' +
                '<small class="meta" style="display:block; margin-top:6px;">Format JPG/PNG, otomatis dikompres &amp; disimpan ke cloud.</small>' +
              '</div>' +
            '</div>' +
            '<div class="row-2">' +
              '<div class="field"><label for="akun-nama">Nama Tampilan</label>' +
                '<input type="text" id="akun-nama" required></div>' +
              '<div class="field"><label for="akun-telepon">Nomor Telepon / WhatsApp</label>' +
                '<input type="tel" id="akun-telepon" placeholder="Contoh: 081234567890"></div>' +
            '</div>' +
            '<div class="row-2">' +
              '<div class="field"><label for="akun-kota">Kota / Domisili</label>' +
                '<input type="text" id="akun-kota" placeholder="Contoh: Bandung" required></div>' +
              '<div class="field"><label for="akun-email-ro">Email Akun</label>' +
                '<input type="email" id="akun-email-ro" disabled></div>' +
            '</div>' +
            '<div class="field"><label for="akun-alamat" id="akun-alamat-label">Alamat Pengiriman / Bengkel</label>' +
              '<textarea id="akun-alamat" rows="2" placeholder="Tulis alamat lengkap untuk pengiriman atau lokasi bengkel"></textarea></div>' +
            '<button type="submit" class="btn">Simpan Pengaturan Profil</button>' +
          '</form>' +
          '<form class="form-modal" id="form-ubah-sandi" style="display:none;" onsubmit="prosesUbahPassword(event)">' +
            '<p class="pesan" id="pesan-ubah-sandi"></p>' +
            '<div class="field"><label for="ubah-pass-lama">Kata Sandi Saat Ini</label>' +
              '<input type="password" id="ubah-pass-lama" placeholder="Masukkan kata sandi sekarang" required></div>' +
            '<div class="field"><label for="ubah-pass-baru">Kata Sandi Baru</label>' +
              '<input type="password" id="ubah-pass-baru" placeholder="Minimal 6 karakter" required></div>' +
            '<div class="field"><label for="ubah-pass-konfirm">Konfirmasi Kata Sandi Baru</label>' +
              '<input type="password" id="ubah-pass-konfirm" placeholder="Ulangi kata sandi baru" required></div>' +
            '<button type="submit" class="btn btn-hijau">Perbarui Kata Sandi</button>' +
          '</form>' +
        '</div>' +
      '</div>';
    document.body.insertAdjacentHTML("beforeend", profilHtml);
  }

  if (!document.getElementById("modal-cari")) {
    var searchHtml =
      '<div class="modal" id="modal-cari" onclick="if(event.target.id===\'modal-cari\') tutupCari()">' +
        '<div class="modal-box lebar">' +
          '<button type="button" class="modal-x" onclick="tutupCari()" title="Tutup">✕</button>' +
          '<h2>Cari Layanan, Karya &amp; Pengrajin</h2>' +
          '<div class="search-input-wrap">' +
            '<input type="text" id="input-cari-global" placeholder="Cari meja, lemari, perawatan, Afdy, Gara, Bandung..." oninput="jalankanCariGlobal()">' +
          '</div>' +
          '<div class="search-quick-tags">' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Meja\')">Meja</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Perawatan\')">Perawatan</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Jati\')">Kayu Jati</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Afdy\')">Afdy</button>' +
            '<button type="button" class="saran-chip" onclick="isiKataCari(\'Gara\')">Gara</button>' +
          '</div>' +
          '<div class="search-filters-grid">' +
            '<div class="field"><label for="cari-filter-kota">Kota Pengrajin</label>' +
              '<select id="cari-filter-kota" onchange="jalankanCariGlobal()"><option value="">Semua Kota</option></select></div>' +
            '<div class="field"><label for="cari-filter-kayu">Jenis Kayu</label>' +
              '<select id="cari-filter-kayu" onchange="jalankanCariGlobal()">' +
                '<option value="">Semua Jenis Kayu</option>' +
                '<option value="Jati">Jati</option>' +
                '<option value="Mahoni">Mahoni</option>' +
                '<option value="Pinus">Pinus</option>' +
                '<option value="Plywood">Plywood</option>' +
                '<option value="Blockboard">Blockboard</option>' +
                '<option value="Sungkai">Sungkai</option>' +
                '<option value="Trembesi">Trembesi</option>' +
              '</select></div>' +
            '<div class="field"><label for="cari-filter-rating">Rating Minimal</label>' +
              '<select id="cari-filter-rating" onchange="jalankanCariGlobal()">' +
                '<option value="0">Semua Rating</option>' +
                '<option value="4.8">★ 4.8+</option>' +
                '<option value="4.5">★ 4.5+</option>' +
                '<option value="4.0">★ 4.0+</option>' +
              '</select></div>' +
            '<div class="field"><label for="cari-sort">Urutkan</label>' +
              '<select id="cari-sort" onchange="jalankanCariGlobal()">' +
                '<option value="relevan">Paling Relevan</option>' +
                '<option value="rating_desc">Rating Tertinggi</option>' +
                '<option value="proyek_desc">Proyek Terbanyak</option>' +
                '<option value="harga_asc">Harga Terendah</option>' +
                '<option value="harga_desc">Harga Tertinggi</option>' +
              '</select></div>' +
            '<div class="field"><label for="cari-harga-min">Harga Min (Rp)</label>' +
              '<input type="number" id="cari-harga-min" min="0" step="100000" placeholder="cth: 500000" oninput="jalankanCariGlobal()"></div>' +
            '<div class="field"><label for="cari-harga-max">Harga Maks (Rp)</label>' +
              '<input type="number" id="cari-harga-max" min="0" step="100000" placeholder="cth: 5000000" oninput="jalankanCariGlobal()"></div>' +
          '</div>' +
          '<div style="display:flex; justify-content:flex-end; margin-bottom:10px;">' +
            '<button type="button" class="btn-ubah" onclick="resetFilterCari()">Reset Filter</button>' +
          '</div>' +
          '<div class="search-results" id="hasil-cari-global"></div>' +
        '</div>' +
      '</div>';
    document.body.insertAdjacentHTML("beforeend", searchHtml);
  }

  if (!document.getElementById("modal-foto-lightbox")) {
    var lbHtml =
      '<div class="modal" id="modal-foto-lightbox" onclick="if(event.target.id===\'modal-foto-lightbox\') tutupFotoLightbox()">' +
        '<div class="modal-box lebar" style="text-align:center;">' +
          '<button type="button" class="modal-x" onclick="tutupFotoLightbox()" title="Tutup">✕</button>' +
          '<img id="lightbox-img" src="" alt="Preview Foto" style="max-width:100%; max-height:72vh; border-radius:14px; object-fit:contain;">' +
          '<p id="lightbox-caption" class="meta" style="margin-top:10px;"></p>' +
        '</div>' +
      '</div>';
    document.body.insertAdjacentHTML("beforeend", lbHtml);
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

function bukaFotoLightbox(src, caption) {
  pastikanModalGlobal();
  var img = document.getElementById("lightbox-img");
  var cap = document.getElementById("lightbox-caption");
  if (img) img.src = src;
  if (cap) cap.textContent = caption || "";
  document.getElementById("modal-foto-lightbox").classList.add("terbuka");
}

function tutupFotoLightbox() {
  var m = document.getElementById("modal-foto-lightbox");
  if (m) m.classList.remove("terbuka");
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
  var forms = {
    login: "form-login",
    daftar: "form-daftar",
    lupa: "form-lupa",
    reset: "form-reset"
  };
  Object.keys(forms).forEach(function (k) {
    var el = document.getElementById(forms[k]);
    if (el) el.style.display = (nama === k) ? "grid" : "none";
  });

  var judulMap = {
    login: "Masuk ke KanuKai",
    daftar: "Daftar Akun KanuKai",
    lupa: "Lupa Kata Sandi",
    reset: "Atur Ulang Kata Sandi"
  };
  document.getElementById("modal-judul").textContent = judulMap[nama] || "Masuk ke KanuKai";

  var demoBox = document.getElementById("auth-demo-box");
  if (demoBox) {
    demoBox.style.display = (nama === "login" || nama === "daftar") ? "block" : "none";
  }
  var lupaHasil = document.getElementById("lupa-hasil-box");
  if (lupaHasil && nama !== "lupa") lupaHasil.style.display = "none";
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

// lupa password & reset password

async function prosesLupaPassword(event) {
  event.preventDefault();
  var email = document.getElementById("lupa-email").value.trim().toLowerCase();
  tampilPesan("");

  await siapSupabase;
  var res = await sb.from("users").select("*").eq("email", email).maybeSingle();
  if (!res.data) {
    tampilPesan("Email tidak ditemukan di sistem KanuKai.");
    return;
  }

  var user = userToJs(res.data);
  var token = String(Math.floor(100000 + Math.random() * 900000));
  user.resetToken = token;
  user.resetExpiry = Date.now() + (30 * 60 * 1000);

  var simpan = await simpanSatuUser(user);
  if (!simpan.ok) {
    tampilPesan("Gagal membuat tautan pemulihan: " + simpan.error);
    return;
  }

  var tautan = location.pathname.split("/").pop() || "index.html";
  tautan += "?reset_email=" + encodeURIComponent(email) + "&reset_token=" + encodeURIComponent(token);

  var box = document.getElementById("lupa-hasil-box");
  box.innerHTML = "";
  box.appendChild(buatEl("strong", "Tautan & Kode Pemulihan Siap (berlaku 30 menit):"));
  box.appendChild(buatEl("div", "Kode Verifikasi: " + token));
  var btnLanjut = buatEl("button", "Atur Kata Sandi Baru Sekarang →", "btn btn-hijau btn-kecil");
  btnLanjut.type = "button";
  btnLanjut.style.marginTop = "8px";
  btnLanjut.onclick = function () {
    bukaFormResetDenganData(email, token);
  };
  box.appendChild(btnLanjut);
  var infoLink = buatEl("small", "Tautan langsung: " + tautan);
  infoLink.style.display = "block";
  infoLink.style.marginTop = "6px";
  infoLink.style.wordBreak = "break-all";
  box.appendChild(infoLink);
  box.style.display = "block";

  tampilToast("Kode pemulihan berhasil dibuat!", "sukses");
}

function bukaFormResetDenganData(email, token) {
  tampilForm("reset");
  document.getElementById("reset-email").value = email || "";
  document.getElementById("reset-token").value = token || "";
}

async function prosesResetPassword(event) {
  event.preventDefault();
  var email = document.getElementById("reset-email").value.trim().toLowerCase();
  var token = document.getElementById("reset-token").value.trim();
  var passBaru = document.getElementById("reset-pass-baru").value;
  var passKonfirm = document.getElementById("reset-pass-konfirm").value;
  tampilPesan("");

  if (passBaru.length < 6) {
    tampilPesan("Kata sandi baru minimal 6 karakter.");
    return;
  }
  if (passBaru !== passKonfirm) {
    tampilPesan("Konfirmasi kata sandi baru tidak cocok.");
    return;
  }

  await siapSupabase;
  var res = await sb.from("users").select("*").eq("email", email).maybeSingle();
  if (!res.data) {
    tampilPesan("Email akun tidak ditemukan.");
    return;
  }

  var user = userToJs(res.data);
  if (!user.resetToken || user.resetToken !== token) {
    tampilPesan("Kode pemulihan tidak valid.");
    return;
  }
  if (user.resetExpiry && Date.now() > user.resetExpiry) {
    tampilPesan("Kode pemulihan sudah kedaluwarsa. Buat tautan baru.");
    return;
  }

  user.password = passBaru;
  user.resetToken = "";
  user.resetExpiry = 0;

  var simpan = await simpanSatuUser(user);
  if (!simpan.ok) {
    tampilPesan("Gagal memperbarui kata sandi: " + simpan.error);
    return;
  }

  tampilToast("Kata sandi berhasil diperbarui! Silakan masuk.", "sukses");
  tampilForm("login");
  document.getElementById("login-role").value = user.role;
  document.getElementById("login-email").value = user.email;
  document.getElementById("login-password").value = "";
}

// pengaturan profil pengguna & ubah password

function renderAvatarPreview(el, nama, fotoUrl) {
  if (!el) return;
  el.innerHTML = "";
  if (fotoUrl) {
    var img = document.createElement("img");
    img.src = fotoUrl;
    img.alt = nama || "Foto profil";
    el.appendChild(img);
  } else {
    el.textContent = inisialNamaAkun(nama);
  }
}

function gantiTabProfilAkun(tab) {
  var btns = document.querySelectorAll("#tabs-profil-akun .tab-btn");
  btns.forEach(function (b) {
    b.classList.toggle("aktif", b.getAttribute("data-tab") === tab);
  });
  var formProfil = document.getElementById("form-pengaturan-profil");
  var formSandi = document.getElementById("form-ubah-sandi");
  if (formProfil) formProfil.style.display = (tab === "profil") ? "grid" : "none";
  if (formSandi) formSandi.style.display = (tab === "sandi") ? "grid" : "none";
  var errSandi = document.getElementById("pesan-ubah-sandi");
  if (errSandi) errSandi.style.display = "none";
}

function bukaPengaturanProfil(tabAwal) {
  var sesi = ambilSesi();
  if (!sesi) {
    bukaModal("login");
    return;
  }
  pastikanModalGlobal();
  var u = cariUserByEmail(sesi.email) || sesi;
  _profilFotoSementara = u.fotoProfil || "";

  document.getElementById("akun-nama").value = u.nama || "";
  document.getElementById("akun-telepon").value = u.telepon || "";
  document.getElementById("akun-kota").value = u.kota || "";
  document.getElementById("akun-email-ro").value = u.email || "";
  document.getElementById("akun-alamat").value = u.alamat || "";
  document.getElementById("akun-alamat-label").textContent =
    (sesi.role === "pengrajin") ? "Alamat Bengkel Kerja" : "Alamat Pengiriman";

  renderAvatarPreview(document.getElementById("akun-avatar-preview"), u.nama, _profilFotoSementara);

  document.getElementById("ubah-pass-lama").value = "";
  document.getElementById("ubah-pass-baru").value = "";
  document.getElementById("ubah-pass-konfirm").value = "";

  gantiTabProfilAkun(tabAwal || "profil");
  document.getElementById("modal-profil-akun").classList.add("terbuka");
}

function tutupPengaturanProfil() {
  var m = document.getElementById("modal-profil-akun");
  if (m) m.classList.remove("terbuka");
}

function unggahFotoProfil(fileList) {
  if (!fileList || fileList.length === 0) return;
  unggahGambarStorage(fileList, "profil", 1, function (hasil) {
    if (hasil && hasil.length > 0) {
      _profilFotoSementara = hasil[0];
      var nama = document.getElementById("akun-nama").value || "KanuKai";
      renderAvatarPreview(document.getElementById("akun-avatar-preview"), nama, _profilFotoSementara);
    }
    var inp = document.getElementById("akun-foto-input");
    if (inp) inp.value = "";
  });
}

async function simpanPengaturanProfil(event) {
  event.preventDefault();
  var sesi = ambilSesi();
  if (!sesi) return;

  await siapSupabase;
  var u = cariUserByEmail(sesi.email);
  if (!u) return;

  var namaBaru = document.getElementById("akun-nama").value.trim();
  var teleponBaru = document.getElementById("akun-telepon").value.trim();
  var kotaBaru = document.getElementById("akun-kota").value.trim();
  var alamatBaru = document.getElementById("akun-alamat").value.trim();

  if (!namaBaru) {
    tampilToast("Nama tampilan tidak boleh kosong.", "error");
    return;
  }

  u.nama = namaBaru;
  u.telepon = teleponBaru;
  u.kota = kotaBaru || "Indonesia";
  u.alamat = alamatBaru;
  u.fotoProfil = _profilFotoSementara;

  var res = await simpanSatuUser(u);
  if (!res.ok) {
    tampilToast("Gagal menyimpan profil: " + res.error, "error");
    return;
  }

  sesi.nama = u.nama;
  localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi));
  updateNavbar();
  renderUlangHalamanAktif();
  tutupPengaturanProfil();
  tampilToast("Pengaturan profil berhasil disimpan!", "sukses");
}

async function prosesUbahPassword(event) {
  event.preventDefault();
  var sesi = ambilSesi();
  if (!sesi) return;

  var errEl = document.getElementById("pesan-ubah-sandi");
  function setErr(msg) {
    errEl.textContent = msg;
    errEl.style.display = msg ? "block" : "none";
  }
  setErr("");

  var lama = document.getElementById("ubah-pass-lama").value;
  var baru = document.getElementById("ubah-pass-baru").value;
  var konfirm = document.getElementById("ubah-pass-konfirm").value;

  if (baru.length < 6) {
    setErr("Kata sandi baru minimal 6 karakter.");
    return;
  }
  if (baru !== konfirm) {
    setErr("Konfirmasi kata sandi baru tidak cocok.");
    return;
  }

  await siapSupabase;
  var u = cariUserByEmail(sesi.email);
  if (!u) return;

  if (u.password !== lama) {
    setErr("Kata sandi saat ini tidak sesuai.");
    return;
  }

  u.password = baru;
  var res = await simpanSatuUser(u);
  if (!res.ok) {
    setErr("Gagal mengubah kata sandi: " + res.error);
    return;
  }

  tutupPengaturanProfil();
  tampilToast("Kata sandi berhasil diubah!", "sukses");
}

// pencarian lanjutan & sorting

function isiOpsiKotaCari() {
  var sel = document.getElementById("cari-filter-kota");
  if (!sel) return;
  var nilaiLama = sel.value;
  var kotaSet = [];
  ambilUsers().forEach(function (u) {
    if (u.role === "pengrajin" && u.verified && u.kota) {
      if (kotaSet.indexOf(u.kota) === -1) kotaSet.push(u.kota);
    }
  });
  sel.innerHTML = '<option value="">Semua Kota</option>';
  kotaSet.sort().forEach(function (k) {
    var opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    sel.appendChild(opt);
  });
  sel.value = nilaiLama;
}

function resetFilterCari() {
  var ids = ["input-cari-global", "cari-filter-kota", "cari-filter-kayu", "cari-harga-min", "cari-harga-max"];
  ids.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.value = "";
  });
  var ratingEl = document.getElementById("cari-filter-rating");
  if (ratingEl) ratingEl.value = "0";
  var sortEl = document.getElementById("cari-sort");
  if (sortEl) sortEl.value = "relevan";
  jalankanCariGlobal();
}

function bukaCari(kataAwal) {
  pastikanModalGlobal();
  isiOpsiKotaCari();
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

function estimasiHargaMinPengrajin(u) {
  var minH = Number(u.hargaMin || 0);
  if (Array.isArray(u.portofolio)) {
    u.portofolio.forEach(function (item) {
      var h = Number(item.hargaMin || 0);
      if (h > 0 && (minH === 0 || h < minH)) minH = h;
    });
  }
  return minH;
}

function estimasiHargaMaxPengrajin(u) {
  var maxH = Number(u.hargaMax || 0);
  if (Array.isArray(u.portofolio)) {
    u.portofolio.forEach(function (item) {
      var h = Number(item.hargaMax || item.hargaMin || 0);
      if (h > maxH) maxH = h;
    });
  }
  return maxH || estimasiHargaMinPengrajin(u);
}

function pengrajinPunyaKayu(u, kayuFilter) {
  if (!kayuFilter) return true;
  var target = kayuFilter.toLowerCase();
  if (Array.isArray(u.spesialisasiKayu) && u.spesialisasiKayu.some(function (k) { return k.toLowerCase() === target; })) {
    return true;
  }
  if (Array.isArray(u.portofolio) && u.portofolio.some(function (p) { return (p.kayu || "").toLowerCase().indexOf(target) !== -1; })) {
    return true;
  }
  var gab = ((u.keahlian || "") + " " + (u.deskripsi || "")).toLowerCase();
  return gab.indexOf(target) !== -1;
}

function jalankanCariGlobal() {
  var q = (document.getElementById("input-cari-global").value || "").trim().toLowerCase();
  var kotaFilter = (document.getElementById("cari-filter-kota") && document.getElementById("cari-filter-kota").value) || "";
  var kayuFilter = (document.getElementById("cari-filter-kayu") && document.getElementById("cari-filter-kayu").value) || "";
  var minRating = Number((document.getElementById("cari-filter-rating") && document.getElementById("cari-filter-rating").value) || 0);
  var hargaMin = Number((document.getElementById("cari-harga-min") && document.getElementById("cari-harga-min").value) || 0);
  var hargaMax = Number((document.getElementById("cari-harga-max") && document.getElementById("cari-harga-max").value) || 0);
  var sortBy = (document.getElementById("cari-sort") && document.getElementById("cari-sort").value) || "relevan";

  var wadah = document.getElementById("hasil-cari-global");
  wadah.innerHTML = "";

  var adaFilterKhusus = !!(kotaFilter || kayuFilter || minRating > 0 || hargaMin > 0 || hargaMax > 0);
  var hasil = [];

  if (!adaFilterKhusus) {
    var itemLayanan = [
      { judul: "Pembuatan Furniture Custom", sub: "Meja, Rak, Lemari, Kursi • Mulai Rp750.000", tag: "Layanan", rating: 5, proyek: 999, harga: 750000, aksi: function () { tutupCari(); bukaLayananLangsung("pembuatan.html"); } },
      { judul: "Perawatan & Perbaikan Furniture", sub: "Perbaikan struktur, Finishing / Pengecatan • Mulai Rp180.000", tag: "Layanan", rating: 5, proyek: 999, harga: 180000, aksi: function () { tutupCari(); bukaLayananLangsung("perawatan.html"); } }
    ];
    itemLayanan.forEach(function (l) {
      if (!q || (l.judul + " " + l.sub).toLowerCase().indexOf(q) !== -1) {
        hasil.push(l);
      }
    });
  }

  var users = ambilUsers();
  users.forEach(function (u) {
    if (u.role !== "pengrajin" || !u.verified) return;
    if (kotaFilter && (u.kota || "").toLowerCase() !== kotaFilter.toLowerCase()) return;
    if (!pengrajinPunyaKayu(u, kayuFilter)) return;
    if (minRating > 0 && (u.rating || 0) < minRating) return;

    var uMin = estimasiHargaMinPengrajin(u);
    var uMax = estimasiHargaMaxPengrajin(u);
    if (hargaMin > 0 && uMax > 0 && uMax < hargaMin) return;
    if (hargaMax > 0 && uMin > 0 && uMin > hargaMax) return;
    if ((hargaMin > 0 || hargaMax > 0) && uMin === 0 && uMax === 0) return;

    var teksPortofolio = Array.isArray(u.portofolio)
      ? u.portofolio.map(function (pt) { return pt.judul + " " + pt.kayu + " " + pt.kategori; }).join(" ")
      : "";
    var teksKayu = Array.isArray(u.spesialisasiKayu) ? u.spesialisasiKayu.join(" ") : "";
    var gabungan = (u.nama + " " + (u.kota || "") + " " + (u.keahlian || "") + " " + (u.deskripsi || "") + " " + teksKayu + " " + teksPortofolio).toLowerCase();

    if (!q || gabungan.indexOf(q) !== -1) {
      var hargaLabel = uMin > 0 ? (" • Mulai " + formatRupiah(uMin)) : "";
      hasil.push({
        judul: u.nama + " (" + (u.kota || "Indonesia") + ")",
        sub: (u.keahlian || "Pengrajin Furniture") + " • ★ " + (u.rating || "Baru") + hargaLabel,
        tag: "Pengrajin",
        rating: u.rating || 0,
        proyek: u.proyekSelesai || 0,
        harga: uMin || 999999999,
        aksi: function () {
          tutupCari();
          if (typeof bukaProfilPengrajin === "function") {
            bukaProfilPengrajin(u.email);
          } else {
            location.href = "index.html?pengrajin=" + encodeURIComponent(u.email) + "#pengrajin";
          }
        }
      });
    }

    if (Array.isArray(u.portofolio)) {
      u.portofolio.forEach(function (pt) {
        if (kayuFilter && (pt.kayu || "").toLowerCase().indexOf(kayuFilter.toLowerCase()) === -1) return;
        var pMin = Number(pt.hargaMin || 0);
        var pMax = Number(pt.hargaMax || pt.hargaMin || 0);
        if (hargaMin > 0 && pMax > 0 && pMax < hargaMin) return;
        if (hargaMax > 0 && pMin > 0 && pMin > hargaMax) return;

        var teksPt = (pt.judul + " " + (pt.kategori || "") + " " + (pt.kayu || "") + " " + (pt.deskripsi || "") + " " + u.nama + " " + u.kota).toLowerCase();
        if (q && teksPt.indexOf(q) === -1 && !adaFilterKhusus) return;
        if (!q && !adaFilterKhusus) return;

        hasil.push({
          judul: pt.judul + " — " + u.nama,
          sub: (pt.kategori || "Karya") + " • Kayu " + (pt.kayu || "-") + " • " + formatRupiah(pMin) + (pMax > pMin ? " – " + formatRupiah(pMax) : "") + " • " + (u.kota || "Indonesia"),
          tag: "Portofolio",
          rating: u.rating || 0,
          proyek: u.proyekSelesai || 0,
          harga: pMin || 999999999,
          aksi: function () {
            tutupCari();
            if (typeof bukaProfilPengrajin === "function") {
              bukaProfilPengrajin(u.email);
            } else {
              location.href = "index.html?pengrajin=" + encodeURIComponent(u.email) + "#pengrajin";
            }
          }
        });
      });
    }
  });

  var sesi = ambilSesi();
  if (sesi && q && !adaFilterKhusus) {
    var pesanan = ambilPesanan();
    pesanan.forEach(function (p) {
      var bolehLihat = (sesi.role === "admin") || (sesi.role === "pengrajin") || (p.customerEmail === sesi.email);
      if (bolehLihat) {
        var teks = (p.kode + " " + p.layanan + " " + p.judul + " " + p.detail.join(" ")).toLowerCase();
        if (teks.indexOf(q) !== -1) {
          hasil.push({
            judul: p.kode + " — " + p.layanan + ": " + p.judul,
            sub: "Status: " + p.status.toUpperCase() + " • " + p.penawaran.length + " penawaran",
            tag: "Pesanan",
            rating: 0,
            proyek: 0,
            harga: p.pemenang ? p.pemenang.hargaFinal : 999999999,
            aksi: function () {
              tutupCari();
              location.href = halamanRole(sesi.role);
            }
          });
        }
      }
    });
  }

  if (sortBy === "rating_desc") {
    hasil.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });
  } else if (sortBy === "proyek_desc") {
    hasil.sort(function (a, b) { return (b.proyek || 0) - (a.proyek || 0); });
  } else if (sortBy === "harga_asc") {
    hasil.sort(function (a, b) { return (a.harga || 999999999) - (b.harga || 999999999); });
  } else if (sortBy === "harga_desc") {
    hasil.sort(function (a, b) {
      var ha = a.harga >= 999999999 ? 0 : a.harga;
      var hb = b.harga >= 999999999 ? 0 : b.harga;
      return hb - ha;
    });
  }

  if (hasil.length === 0) {
    wadah.appendChild(buatEl("p", "Tidak ada hasil yang cocok dengan kata kunci atau filter yang dipilih.", "kosong"));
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

async function prosesLogin(event) {
  event.preventDefault();
  var role = document.getElementById("login-role").value;
  var email = document.getElementById("login-email").value.trim().toLowerCase();
  var password = document.getElementById("login-password").value;

  mintaIzinNotifBrowser();
  await siapSupabase;

  var res = await sb.from("users").select("*").eq("email", email).eq("role", role).maybeSingle();
  if (res.data && res.data.password === password) {
    selesaiMasuk(userToJs(res.data));
    return;
  }
  tampilPesan("Email, password, atau peran tidak cocok.");
}

async function prosesDaftar(event) {
  event.preventDefault();
  var nama = document.getElementById("daftar-nama").value.trim();
  var role = document.getElementById("daftar-role").value;
  var telepon = (document.getElementById("daftar-telepon") && document.getElementById("daftar-telepon").value.trim()) || "";
  var kota = document.getElementById("daftar-kota").value.trim();
  var email = document.getElementById("daftar-email").value.trim().toLowerCase();
  var password = document.getElementById("daftar-password").value;

  if (password.length < 6) {
    tampilPesan("Password minimal 6 karakter.");
    return;
  }

  mintaIzinNotifBrowser();
  await siapSupabase;

  var cek = await sb.from("users").select("email").eq("email", email).maybeSingle();
  if (cek.data) {
    tampilPesan("Email sudah terdaftar. Silakan masuk.");
    return;
  }

  var userBaru = {
    nama: nama,
    role: role,
    email: email,
    password: password,
    verified: (role === "customer"),
    kota: kota || "Indonesia",
    telepon: telepon,
    alamat: "",
    fotoProfil: "",
    spesialisasiKayu: [],
    hargaMin: 0,
    hargaMax: 0,
    portofolio: [],
    keahlian: role === "pengrajin" ? (document.getElementById("daftar-keahlian").value.trim() || "Furniture Kayu Custom") : "",
    pengalaman: role === "pengrajin" ? (document.getElementById("daftar-pengalaman").value.trim() || "1 tahun") : "",
    deskripsi: role === "pengrajin" ? "Pengrajin terdaftar di KanuKai." : "",
    rating: 0,
    jumlahUlasan: 0,
    proyekSelesai: 0
  };

  var ins = await sb.from("users").insert(userToDb(userBaru));
  if (ins.error) {
    tampilPesan("Gagal mendaftar: " + ins.error.message);
    return;
  }

  _cacheUsers.push(userBaru);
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

  var userLengkap = cariUserByEmail(sesi.email);
  var wrap = buatEl("div", "", "nav-user-box");
  wrap.appendChild(buatLonceng());

  var btnProfil = buatEl("button", "", "nav-profil-btn");
  btnProfil.type = "button";
  btnProfil.title = "Pengaturan Profil & Kata Sandi";
  btnProfil.onclick = function () { bukaPengaturanProfil("profil"); };

  var avMini = buatEl("span", "", "nav-avatar-mini");
  if (userLengkap && userLengkap.fotoProfil) {
    var imgAv = document.createElement("img");
    imgAv.src = userLengkap.fotoProfil;
    imgAv.alt = sesi.nama;
    avMini.appendChild(imgAv);
  } else {
    avMini.textContent = inisialNamaAkun(sesi.nama);
  }
  btnProfil.appendChild(avMini);
  btnProfil.appendChild(buatEl("span", "Profil", "nav-profil-teks"));
  wrap.appendChild(btnProfil);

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

function ambilNotif() {
  return _cacheNotif;
}

function simpanNotif(daftar) {
  _cacheNotif = daftar;
  sb.from("notifikasi").upsert(daftar).then(function (res) {
    if (res.error) console.error("Gagal simpan notifikasi:", res.error);
  });
}

function buatNotif(untuk, ikon, teks, tautan) {
  if (!untuk) return;
  var baru = {
    id: "ntf-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
    untuk: untuk,
    ikon: ikon,
    teks: teks,
    tautan: tautan,
    waktu: waktuSekarang(),
    dibaca: false
  };
  _cacheNotif.push(baru);
  var pendingNotif = JSON.parse(localStorage.getItem(KUNCI_PENDING_NOTIF) || "[]");
  pendingNotif.push(baru);
  localStorage.setItem(KUNCI_PENDING_NOTIF, JSON.stringify(pendingNotif));
  sb.from("notifikasi").insert(baru).then(function (res) {
    if (res.error) {
      console.error("Gagal insert notif:", res.error);
    } else {
      var list = JSON.parse(localStorage.getItem(KUNCI_PENDING_NOTIF) || "[]");
      list = list.filter(function (x) { return x.id !== baru.id; });
      if (list.length > 0) localStorage.setItem(KUNCI_PENDING_NOTIF, JSON.stringify(list));
      else localStorage.removeItem(KUNCI_PENDING_NOTIF);
    }
  });
  kirimWebPushServer(untuk, "KanuKai — Pembaruan Pesanan", teks, tautan);
}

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
  return hasil.slice().reverse();
}

function hitungNotifBaru() {
  var jumlah = 0;
  notifSaya().forEach(function (n) {
    if (!n.dibaca) jumlah++;
  });
  return jumlah;
}

function tandaiNotifDibaca(id) {
  _cacheNotif.forEach(function (n) {
    if (n.id === id) n.dibaca = true;
  });
  sb.from("notifikasi").update({ dibaca: true }).eq("id", id).then(function (res) {
    if (res.error) console.error("Gagal update notif:", res.error);
  });
}

function tandaiSemuaNotifDibaca() {
  var sesi = ambilSesi();
  if (!sesi) return;
  var ids = [];
  _cacheNotif.forEach(function (n) {
    var milikku = (n.untuk === sesi.email) || (sesi.role === "admin" && n.untuk === "role:admin");
    if (milikku && !n.dibaca) {
      n.dibaca = true;
      ids.push(n.id);
    }
  });
  if (ids.length > 0) {
    sb.from("notifikasi").update({ dibaca: true }).in("id", ids).then(function (res) {
      if (res.error) console.error("Gagal tandai semua notif:", res.error);
    });
    tampilToast("Semua notifikasi ditandai sudah dibaca.", "sukses");
  }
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
    try {
      if (typeof mintaIzinNotifBrowser === "function") {
        mintaIzinNotifBrowser();
      }
    } catch (err) {}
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

  var aksiKepala = buatEl("div", "", "lonceng-aksi");

  if ("Notification" in window && Notification.permission !== "granted") {
    var tombolIzin = buatEl("button", "Aktifkan Push", "lonceng-semua");
    tombolIzin.type = "button";
    tombolIzin.onclick = function () {
      Notification.requestPermission().then(function (status) {
        if (status === "granted") {
          tampilToast("Push Notification desktop/HP aktif!", "sukses");
          if (_swReg) daftarkanPushSubscription(_swReg);
          isiPanelNotif();
        }
      });
    };
    aksiKepala.appendChild(tombolIzin);
  }

  var tombolSemua = buatEl("button", "Tandai semua dibaca", "lonceng-semua");
  tombolSemua.type = "button";
  tombolSemua.disabled = (hitungNotifBaru() === 0);
  tombolSemua.onclick = tandaiSemuaNotifDibaca;
  aksiKepala.appendChild(tombolSemua);

  kepala.appendChild(aksiKepala);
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
    renderUlangHalamanAktif();
  }
}

document.addEventListener("click", function () {
  tutupPanelNotif();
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
  var resetEmail = params.get("reset_email");
  var resetToken = params.get("reset_token");
  if (resetEmail && resetToken) {
    bukaModal("reset");
    bukaFormResetDenganData(resetEmail, resetToken);
    return;
  }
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
    tutupPengaturanProfil();
    tutupFotoLightbox();
  }
});

document.addEventListener("DOMContentLoaded", async function () {
  daftarkanServiceWorker();
  pastikanModalGlobal();
  updateNavbar();
  cekParameterUrl();

  await siapSupabase;
  updateNavbar();
  perbaruiLonceng();
  renderUlangHalamanAktif();
  if (_swReg) daftarkanPushSubscription(_swReg);
});
