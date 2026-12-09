const STORAGE_KEY = "wargabersih_rt05_v2";
const FIREBASE_DB_URL = "https://pengangkutan-sampah-warga-default-rtdb.asia-southeast1.firebasedatabase.app";
const CLOUD_ENDPOINT = `${FIREBASE_DB_URL}/wargabersih_state.json`;

function makeSampleSvgPhoto(title, subtitle, bg = "#059669") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
    <rect width="480" height="300" fill="${bg}" rx="12"/>
    <rect x="24" y="24" width="432" height="252" fill="rgba(255,255,255,0.12)" rx="10" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>
    <text x="240" y="135" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold">${title}</text>
    <text x="240" y="170" text-anchor="middle" fill="rgba(255,255,255,0.9)" font-family="sans-serif" font-size="15">${subtitle}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const DEFAULT_DATA = {
  subscriptionPrice: 35000,
  currentMonth: "Desember 2026",
  users: [
    {
      id: "u-admin",
      username: "admin",
      password: "123",
      role: "admin",
      name: "Hendra Wijaya (Ketua RT 05)",
      phone: "081122334455",
      kk: "3174010101800001",
      blok: "Blok A",
      houseNumber: "01",
      familyRole: "Kepala Keluarga"
    },
    {
      id: "u-petugas1",
      username: "petugas1",
      password: "123",
      role: "petugas",
      name: "Agus Santoso",
      phone: "081211223344",
      kk: "-",
      blok: "-",
      houseNumber: "-",
      familyRole: "Petugas Lapangan",
      vehicle: "Motor Bak #01 (B 4521 RT)"
    },
    {
      id: "u-petugas2",
      username: "petugas2",
      password: "123",
      role: "petugas",
      name: "Dedi Kurniawan",
      phone: "081399887766",
      kk: "-",
      blok: "-",
      houseNumber: "-",
      familyRole: "Petugas Lapangan",
      vehicle: "Gerobak Motor #02 (B 4522 RT)"
    },
    {
      id: "u-warga1",
      username: "warga1",
      password: "123",
      role: "warga",
      name: "Budi Hartono",
      phone: "081234567890",
      kk: "3174011205880001",
      blok: "Blok A",
      houseNumber: "12",
      familyRole: "Kepala Keluarga"
    },
    {
      id: "u-warga2",
      username: "warga2",
      password: "123",
      role: "warga",
      name: "Siti Aminah",
      phone: "081298765432",
      kk: "3174012206900004",
      blok: "Blok B",
      houseNumber: "05",
      familyRole: "Perwakilan Keluarga"
    },
    {
      id: "u-warga3",
      username: "warga3",
      password: "123",
      role: "warga",
      name: "Andi Pratama",
      phone: "081355667788",
      kk: "3174010809850007",
      blok: "Blok C",
      houseNumber: "08",
      familyRole: "Kepala Keluarga"
    },
    {
      id: "u-fiqram",
      username: "fiqram",
      password: "123",
      role: "warga",
      name: "Muhammad fiqram",
      phone: "081200000207",
      kk: "8040240207",
      blok: "Blok A",
      houseNumber: "02",
      familyRole: "Kepala Keluarga"
    },
    {
      id: "u-salzabil",
      username: "salzabil",
      password: "123",
      role: "warga",
      name: "Salzabil Arrafi",
      phone: "081200000095",
      kk: "804024095",
      blok: "Blok B",
      houseNumber: "03",
      familyRole: "Perwakilan Keluarga"
    }
  ],
  schedules: [
    {
      id: "sch-1",
      day: "Senin & Kamis",
      time: "07:00 - 09:00 WIB",
      blok: "Blok A",
      petugasId: "u-petugas1",
      vehicle: "Motor Bak #01 (B 4521 RT)",
      reminderSent: true,
      note: "Harap ikat kantong sampah sebelum pukul 07:00 WIB."
    },
    {
      id: "sch-2",
      day: "Selasa & Jumat",
      time: "07:00 - 09:30 WIB",
      blok: "Blok B",
      petugasId: "u-petugas1",
      vehicle: "Motor Bak #01 (B 4521 RT)",
      reminderSent: true,
      note: "Pisahkan sampah organik dan plastik."
    },
    {
      id: "sch-3",
      day: "Rabu & Sabtu",
      time: "07:30 - 10:00 WIB",
      blok: "Blok C",
      petugasId: "u-petugas2",
      vehicle: "Gerobak Motor #02 (B 4522 RT)",
      reminderSent: false,
      note: "Pengangkutan dimulai dari ujung gang C."
    },
    {
      id: "sch-4",
      day: "Rabu & Sabtu",
      time: "10:00 - 11:30 WIB",
      blok: "Blok D",
      petugasId: "u-petugas2",
      vehicle: "Gerobak Motor #02 (B 4522 RT)",
      reminderSent: false,
      note: "Sampah besar (dahan/kardus) lapor ke petugas."
    }
  ],
  collectionLogs: [
    {
      id: "log-1",
      date: "2026-12-09 08:15",
      blok: "Blok A",
      petugasId: "u-petugas1",
      status: "Selesai",
      note: "Semua rumah di Blok A sudah terangkut bersih.",
      photoDataUrl: makeSampleSvgPhoto("BUKTI PENGANGKUTAN", "Blok A — Selesai (08:15 WIB)", "#059669")
    },
    {
      id: "log-2",
      date: "2026-12-08 09:20",
      blok: "Blok B",
      petugasId: "u-petugas1",
      status: "Tertunda",
      note: "Akses jalan sempat terhalang renovasi rumah No. 03, dilanjutkan siang.",
      photoDataUrl: makeSampleSvgPhoto("BUKTI LAPANGAN", "Blok B — Tertunda Sementara", "#d97706")
    },
    {
      id: "log-3",
      date: "2026-12-07 10:05",
      blok: "Blok C",
      petugasId: "u-petugas2",
      status: "Tidak Terangkut",
      note: "Hujan deras & banjir di gang C, dijadwalkan ulang besok pagi.",
      photoDataUrl: makeSampleSvgPhoto("KONDISI LOKASI", "Blok C — Tidak Terangkut", "#dc2626")
    }
  ],
  payments: [
    {
      id: "pay-1",
      userId: "u-warga1",
      month: "Desember 2026",
      amount: 35000,
      method: "E-Wallet / QRIS",
      status: "Belum Lunas",
      proofDataUrl: "",
      paidAt: ""
    },
    {
      id: "pay-2",
      userId: "u-warga2",
      month: "Desember 2026",
      amount: 35000,
      method: "Transfer Bank",
      status: "Lunas",
      proofDataUrl: makeSampleSvgPhoto("BUKTI TRANSFER", "Siti Aminah — Rp 35.000 (BCA)", "#0284c7"),
      paidAt: "2026-12-05 14:30"
    },
    {
      id: "pay-3",
      userId: "u-warga3",
      month: "Desember 2026",
      amount: 35000,
      method: "E-Wallet / QRIS",
      status: "Menunggu Verifikasi",
      proofDataUrl: makeSampleSvgPhoto("BUKTI QRIS", "Andi Pratama — Rp 35.000 (GoPay)", "#059669"),
      paidAt: "2026-12-08 19:10"
    },
    {
      id: "pay-4",
      userId: "u-fiqram",
      month: "Desember 2026",
      amount: 35000,
      method: "E-Wallet / QRIS",
      status: "Lunas",
      proofDataUrl: makeSampleSvgPhoto("BUKTI QRIS", "Muhammad fiqram — Rp 35.000", "#059669"),
      paidAt: "2026-12-09 10:00"
    },
    {
      id: "pay-5",
      userId: "u-salzabil",
      month: "Desember 2026",
      amount: 35000,
      method: "Transfer Bank",
      status: "Belum Lunas",
      proofDataUrl: "",
      paidAt: ""
    }
  ],
  complaints: [
    {
      id: "cmp-1",
      userId: "u-warga1",
      category: "Kinerja Petugas",
      subject: "Petugas terlambat di Blok A No. 12",
      description: "Kemarin pagi petugas baru lewat pukul 10:30 WIB, mohon diinfokan jika ada keterlambatan.",
      status: "Diproses",
      adminReply: "Terima kasih Pak Budi, kami sudah koordinasi dengan petugas Mas Agus agar lebih tepat waktu.",
      createdAt: "2026-12-08 11:00"
    },
    {
      id: "cmp-2",
      userId: "u-warga2",
      category: "Layanan Web / Bug",
      subject: "Tombol cetak bukti bayar sempat tidak merespons di HP",
      description: "Saat membuka menu pembayaran lewat browser HP lama, tampilan agak terpotong.",
      status: "Selesai",
      adminReply: "Sudah kami perbaiki tampilan responsif pada halaman pembayaran. Silakan dicoba kembali.",
      createdAt: "2026-12-06 16:45"
    }
  ],
  announcements: [
    {
      id: "ann-1",
      type: "Perubahan Jadwal",
      title: "Perubahan Jadwal Blok C & D Minggu Ini",
      message: "Karena ada kerja bakti lingkungan hari Sabtu, pengangkutan Blok C & D dimajukan ke pukul 06:30 WIB.",
      createdAt: "2026-12-09 07:30",
      author: "Admin / Ketua RT 05"
    },
    {
      id: "ann-2",
      type: "Pengumuman",
      title: "Pembayaran Iuran Sampah Desember 2026",
      message: "Warga dapat membayar iuran bulanan sebesar Rp 35.000 melalui Transfer Bank atau QRIS langsung di website ini.",
      createdAt: "2026-12-01 09:00",
      author: "Admin / Ketua RT 05"
    }
  ],
  chatMessages: [
    {
      id: "msg-1",
      userId: "u-admin",
      userName: "Hendra Wijaya (Ketua RT 05)",
      userRole: "admin",
      text: "Selamat datang di Grup Chat Warga! Silakan berdiskusi, koordinasi pengangkutan, atau kirim foto kondisi lingkungan di sini.",
      imageDataUrl: "",
      createdAt: "2026-12-09 08:00"
    },
    {
      id: "msg-2",
      userId: "u-petugas1",
      userName: "Agus Santoso",
      userRole: "petugas",
      text: "Pagi Bapak/Ibu, hari ini pengangkutan Blok A berjalan lancar sesuai jadwal.",
      imageDataUrl: "",
      createdAt: "2026-12-09 08:15"
    }
  ]
};

function normalizeState(raw) {
  const base = JSON.parse(JSON.stringify(DEFAULT_DATA));
  if (!raw || typeof raw !== "object") return base;
  return {
    subscriptionPrice: Number(raw.subscriptionPrice) || base.subscriptionPrice,
    currentMonth: raw.currentMonth || base.currentMonth,
    users: Array.isArray(raw.users) && raw.users.length ? raw.users : base.users,
    schedules: Array.isArray(raw.schedules) ? raw.schedules : base.schedules,
    collectionLogs: Array.isArray(raw.collectionLogs) ? raw.collectionLogs : [],
    payments: Array.isArray(raw.payments) ? raw.payments : [],
    complaints: Array.isArray(raw.complaints) ? raw.complaints : [],
    announcements: Array.isArray(raw.announcements) ? raw.announcements : [],
    chatMessages: Array.isArray(raw.chatMessages) ? raw.chatMessages : base.chatMessages
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const copy = JSON.parse(JSON.stringify(DEFAULT_DATA));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
      return copy;
    }
    return normalizeState(JSON.parse(raw));
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

async function syncFromCloud() {
  try {
    const res = await fetch(CLOUD_ENDPOINT, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const cloudData = await res.json();
    if (!cloudData) {
      const initial = loadState();
      await pushToCloud(initial);
      return { ok: true, state: initial };
    }
    const normalized = normalizeState(cloudData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return { ok: true, state: normalized };
  } catch (err) {
    return { ok: false, state: loadState(), error: err.message };
  }
}

async function pushToCloud(nextState) {
  try {
    const res = await fetch(CLOUD_ENDPOINT, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextState)
    });
    return res.ok;
  } catch (err) {
    return false;
  }
}

function saveState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  pushToCloud(nextState);
}

function resetDemoState() {
  const copy = JSON.parse(JSON.stringify(DEFAULT_DATA));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
  pushToCloud(copy);
  return copy;
}
