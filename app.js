let state = loadState();
let currentUser = null;
let currentPage = "dashboard";

const SESSION_KEY = "wargabersih_session_uid";

// ---------- UTILITIES ----------
function formatRupiah(num) {
  return "Rp " + Number(num || 0).toLocaleString("id-ID");
}

function nowString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function getUserById(id) {
  return state.users.find((u) => u.id === id);
}

function statusBadge(status) {
  const map = {
    "Selesai": "badge-success",
    "Lunas": "badge-success",
    "Tertunda": "badge-warning",
    "Diproses": "badge-warning",
    "Menunggu Verifikasi": "badge-info",
    "Menunggu": "badge-neutral",
    "Tidak Terangkut": "badge-danger",
    "Belum Lunas": "badge-danger"
  };
  return `<span class="badge ${map[status] || "badge-neutral"}">${escapeHtml(status)}</span>`;
}

function readImageAsDataUrl(file, callback) {
  if (!file) return callback("");
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 800;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => callback(e.target.result);
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function openModal(title, htmlContent) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = htmlContent;
  document.getElementById("modal-overlay").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modal-overlay").classList.add("hidden");
  document.getElementById("modal-body").innerHTML = "";
}

function showPhotoModal(title, dataUrl) {
  openModal(
    title,
    `<img src="${dataUrl}" alt="${escapeHtml(title)}" class="photo-preview-lg" />`
  );
}

// ---------- AUTHENTICATION ----------
function initAuth() {
  const tabs = document.querySelectorAll("[data-auth-tab]");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const regRole = document.getElementById("reg-role");
  const regWargaFields = document.getElementById("reg-warga-fields");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const mode = tab.dataset.authTab;
      loginForm.classList.toggle("hidden", mode !== "login");
      registerForm.classList.toggle("hidden", mode !== "register");
    });
  });

  regRole.addEventListener("change", () => {
    regWargaFields.classList.toggle("hidden", regRole.value !== "warga");
  });

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ident = document.getElementById("login-username").value.trim().toLowerCase();
    const pass = document.getElementById("login-password").value;
    const errEl = document.getElementById("login-error");

    const user = state.users.find(
      (u) => (u.username.toLowerCase() === ident || u.phone === ident) && u.password === pass
    );
    if (!user) {
      errEl.textContent = "Username/No. HP atau kata sandi salah.";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    loginUser(user);
  });

  document.querySelectorAll("[data-demo-user]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const uname = btn.dataset.demoUser;
      const user = state.users.find((u) => u.username === uname);
      if (user) loginUser(user);
    });
  });

  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    state = resetDemoState();
    showToast("Data demo berhasil dikembalikan ke kondisi awal.");
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const errEl = document.getElementById("register-error");
    const role = regRole.value;
    const username = document.getElementById("reg-username").value.trim().toLowerCase();
    const name = document.getElementById("reg-name").value.trim();
    const phone = document.getElementById("reg-phone").value.trim();
    const password = document.getElementById("reg-password").value;

    if (state.users.some((u) => u.username.toLowerCase() === username)) {
      errEl.textContent = "Username sudah digunakan, pilih username lain.";
      errEl.classList.remove("hidden");
      return;
    }
    if (password.length < 3) {
      errEl.textContent = "Kata sandi minimal 3 karakter.";
      errEl.classList.remove("hidden");
      return;
    }

    const newUser = {
      id: "u-" + Date.now(),
      username,
      password,
      role,
      name,
      phone,
      kk: role === "warga" ? document.getElementById("reg-kk").value.trim() || "-" : "-",
      blok: role === "warga" ? document.getElementById("reg-blok").value : "-",
      houseNumber: role === "warga" ? document.getElementById("reg-house").value.trim() || "-" : "-",
      familyRole: role === "warga" ? document.getElementById("reg-family-role").value : "Petugas Lapangan",
      vehicle: role === "petugas" ? "Kendaraan Operasional Baru" : ""
    };

    state.users.push(newUser);
    if (role === "warga") {
      state.payments.push({
        id: "pay-" + Date.now(),
        userId: newUser.id,
        month: state.currentMonth,
        amount: state.subscriptionPrice,
        method: "-",
        status: "Belum Lunas",
        proofDataUrl: "",
        paidAt: ""
      });
    }
    saveState(state);
    errEl.classList.add("hidden");
    showToast("Registrasi berhasil! Selamat datang.");
    loginUser(newUser);
  });
}

function loginUser(user) {
  currentUser = user;
  localStorage.setItem(SESSION_KEY, user.id);
  document.getElementById("auth-view").classList.add("hidden");
  document.getElementById("app-view").classList.remove("hidden");
  currentPage = "dashboard";
  renderShell();
  renderPage();
}

function logoutUser() {
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  document.getElementById("app-view").classList.add("hidden");
  document.getElementById("auth-view").classList.remove("hidden");
}

// ---------- NAVIGATION & SHELL ----------
function getMenuForRole(role) {
  const pendingComplaints = state.complaints.filter((c) => c.status !== "Selesai").length;
  const pendingPayments = state.payments.filter((p) => p.status === "Menunggu Verifikasi").length;

  if (role === "admin") {
    return [
      { id: "dashboard", label: "Beranda Admin", sub: "Ringkasan operasional RT & laporan" },
      { id: "users", label: "Data Warga & Pengguna", sub: "Kelola akun warga, KK/NIM, blok & petugas" },
      { id: "schedules", label: "Jadwal & Rute", sub: "Atur jadwal, petugas, kendaraan & pengingat" },
      { id: "collections", label: "Pantau Pengangkutan", sub: "Status pengangkutan per blok & foto bukti" },
      { id: "payments", label: "Pembayaran Langganan", sub: "Harga iuran, status lunas & verifikasi", badge: pendingPayments },
      { id: "complaints", label: "Pengaduan Warga", sub: "Tanggapi keluhan web (bug) & kinerja petugas", badge: pendingComplaints },
      { id: "chat", label: "Chat Warga", sub: "Grup obrolan & kirim gambar seperti WhatsApp" },
      { id: "announcements", label: "Pengumuman & Jadwal", sub: "Notifikasi perubahan jadwal untuk warga & RT" }
    ];
  }
  if (role === "petugas") {
    return [
      { id: "dashboard", label: "Beranda Petugas", sub: "Tugas pengangkutan hari ini" },
      { id: "collections", label: "Catat Pengangkutan", sub: "Update status per blok & unggah foto bukti" },
      { id: "schedules", label: "Jadwal & Rute Saya", sub: "Daftar blok & kendaraan yang ditugaskan" },
      { id: "chat", label: "Chat Warga", sub: "Grup obrolan & kirim gambar seperti WhatsApp" },
      { id: "announcements", label: "Pengumuman", sub: "Informasi & perubahan jadwal terbaru" }
    ];
  }
  return [
    { id: "dashboard", label: "Beranda Warga", sub: "Pengingat jadwal, tagihan & info RT" },
    { id: "schedules", label: "Jadwal & Status Blok", sub: "Cek jadwal & bukti pengangkutan petugas" },
    { id: "payments", label: "Bayar Langganan", sub: "Transfer Bank / E-Wallet QRIS & bukti bayar" },
    { id: "complaints", label: "Pengaduan & Layanan", sub: "Lapor bug web atau kinerja petugas" },
    { id: "chat", label: "Chat Warga", sub: "Grup obrolan & kirim gambar seperti WhatsApp" },
    { id: "announcements", label: "Pengumuman & Notif", sub: "Notifikasi perubahan jadwal dari RT" },
    { id: "profile", label: "Profil & Data KK / NIM", sub: "Kelola No. KK/NIM, blok, no. rumah & kontak" }
  ];
}

function renderShell() {
  const roleLabel =
    currentUser.role === "admin" ? "Admin / RT" : currentUser.role === "petugas" ? "Petugas" : "Warga";
  document.getElementById("sidebar-role-badge").textContent = roleLabel;
  document.getElementById("user-avatar").textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById("user-display-name").textContent = currentUser.name;
  document.getElementById("user-display-sub").textContent =
    currentUser.role === "warga"
      ? `${currentUser.blok} No. ${currentUser.houseNumber}`
      : currentUser.role === "petugas"
      ? currentUser.vehicle || "Petugas Pengangkut"
      : "Pengelola Sistem RT";

  const nav = document.getElementById("sidebar-nav");
  const menu = getMenuForRole(currentUser.role);
  nav.innerHTML = menu
    .map(
      (item) => `
      <button type="button" class="nav-item ${currentPage === item.id ? "active" : ""}" data-page="${item.id}">
        <span>${item.label}</span>
        ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ""}
      </button>
    `
    )
    .join("");

  nav.querySelectorAll("[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentPage = btn.dataset.page;
      closeMobileSidebar();
      renderShell();
      renderPage();
    });
  });

  const notifCount = state.announcements.length;
  const badgeEl = document.getElementById("notif-count");
  badgeEl.textContent = notifCount;
  badgeEl.classList.toggle("hidden", notifCount === 0);

  renderMobileBottomNav(menu);
}

function getNavIconSvg(id) {
  const icons = {
    dashboard: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    users: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    schedules: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    collections: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    payments: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    complaints: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    announcements: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    chat: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`,
    menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`
  };
  return icons[id] || icons.dashboard;
}

function renderMobileBottomNav(menu) {
  const mbNav = document.getElementById("mobile-bottom-nav");
  if (!mbNav) return;

  const shortLabels = {
    dashboard: "Beranda",
    users: "Warga",
    schedules: "Jadwal",
    collections: currentUser.role === "petugas" ? "Catat" : "Pantau",
    payments: "Bayar",
    complaints: "Aduan",
    announcements: "Info",
    chat: "Chat",
    profile: "Profil"
  };

  let quickIds = [];
  if (currentUser.role === "admin") quickIds = ["dashboard", "users", "collections", "chat"];
  else if (currentUser.role === "petugas") quickIds = ["dashboard", "collections", "schedules", "chat"];
  else quickIds = ["dashboard", "schedules", "payments", "chat"];

  const items = quickIds
    .map((id) => menu.find((m) => m.id === id))
    .filter(Boolean);

  mbNav.innerHTML =
    items
      .map(
        (item) => `
        <button type="button" class="mb-nav-btn ${currentPage === item.id ? "active" : ""}" data-mb-page="${item.id}">
          ${getNavIconSvg(item.id)}
          <span class="mb-label">${shortLabels[item.id] || item.label}</span>
          ${item.badge ? `<span class="mb-badge">${item.badge}</span>` : ""}
        </button>`
      )
      .join("") +
    `<button type="button" class="mb-nav-btn" id="mb-menu-more">
      ${getNavIconSvg("menu")}
      <span class="mb-label">Menu</span>
    </button>`;

  mbNav.querySelectorAll("[data-mb-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      navigateTo(btn.dataset.mbPage);
    });
  });

  document.getElementById("mb-menu-more").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.remove("hidden");
  });
}

function closeMobileSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebar-backdrop").classList.add("hidden");
}

function renderPage() {
  const menu = getMenuForRole(currentUser.role);
  const active = menu.find((m) => m.id === currentPage) || menu[0];
  document.getElementById("page-title").textContent = active.label;
  document.getElementById("page-subtitle").textContent = active.sub;

  const container = document.getElementById("main-content");
  if (currentPage === "dashboard") return renderDashboard(container);
  if (currentPage === "users") return renderUsersPage(container);
  if (currentPage === "schedules") return renderSchedulesPage(container);
  if (currentPage === "collections") return renderCollectionsPage(container);
  if (currentPage === "payments") return renderPaymentsPage(container);
  if (currentPage === "complaints") return renderComplaintsPage(container);
  if (currentPage === "announcements") return renderAnnouncementsPage(container);
  if (currentPage === "chat") return renderChatPage(container);
  if (currentPage === "profile") return renderProfilePage(container);
}

// ---------- DASHBOARD ----------
function renderDashboard(container) {
  const latestAnn = state.announcements[0];
  const annBanner = latestAnn
    ? `<div class="alert-banner ${latestAnn.type === "Perubahan Jadwal" ? "alert-warning" : "alert-info"}">
        <div>
          <strong>[${escapeHtml(latestAnn.type)}] ${escapeHtml(latestAnn.title)}</strong>
          <div style="font-size:0.86rem;margin-top:2px;">${escapeHtml(latestAnn.message)}</div>
          <small style="opacity:0.8;">${escapeHtml(latestAnn.createdAt)} — ${escapeHtml(latestAnn.author)}</small>
        </div>
      </div>`
    : "";

  if (currentUser.role === "admin") {
    const wargaCount = state.users.filter((u) => u.role === "warga").length;
    const petugasCount = state.users.filter((u) => u.role === "petugas").length;
    const lunasCount = state.payments.filter((p) => p.status === "Lunas").length;
    const openComplaints = state.complaints.filter((c) => c.status !== "Selesai").length;

    container.innerHTML = `
      ${annBanner}
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Warga Terdaftar</div>
          <div class="stat-value">${wargaCount}</div>
          <div class="stat-hint">${petugasCount} petugas pengangkut aktif</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Iuran Lunas (${escapeHtml(state.currentMonth)})</div>
          <div class="stat-value">${lunasCount} / ${state.payments.length}</div>
          <div class="stat-hint">Tarif: ${formatRupiah(state.subscriptionPrice)}/bln</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Catatan Pengangkutan</div>
          <div class="stat-value">${state.collectionLogs.length}</div>
          <div class="stat-hint">Update terbaru dari lapangan</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Pengaduan Aktif</div>
          <div class="stat-value">${openComplaints}</div>
          <div class="stat-hint">Bug web &amp; laporan kinerja</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Status Pengangkutan Terbaru</div>
              <div class="card-sub">Laporan langsung dari petugas per blok</div>
            </div>
            <button class="btn btn-outline btn-sm" onclick="navigateTo('collections')">Lihat Semua</button>
          </div>
          <div class="list-stack">
            ${state.collectionLogs
              .slice(0, 3)
              .map((log) => {
                const pet = getUserById(log.petugasId);
                return `<div class="list-item">
                  <div class="list-item-top">
                    <strong>${escapeHtml(log.blok)}</strong>
                    ${statusBadge(log.status)}
                  </div>
                  <p style="font-size:0.85rem;color:var(--text-muted);">${escapeHtml(log.note)}</p>
                  <small style="color:var(--text-muted);">${escapeHtml(log.date)} • ${escapeHtml(pet ? pet.name : "-")}</small>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title">Pengaduan Warga Terbaru</div>
              <div class="card-sub">Keluhan layanan web &amp; kinerja petugas</div>
            </div>
            <button class="btn btn-outline btn-sm" onclick="navigateTo('complaints')">Tanggapi</button>
          </div>
          <div class="list-stack">
            ${state.complaints
              .slice(0, 3)
              .map(
                (c) => `<div class="list-item">
                  <div class="list-item-top">
                    <strong>${escapeHtml(c.subject)}</strong>
                    ${statusBadge(c.status)}
                  </div>
                  <div style="font-size:0.78rem;font-weight:600;color:var(--primary);margin-bottom:4px;">${escapeHtml(c.category)}</div>
                  <p style="font-size:0.84rem;color:var(--text-muted);">${escapeHtml(c.description)}</p>
                </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (currentUser.role === "petugas") {
    const mySchedules = state.schedules.filter((s) => s.petugasId === currentUser.id);
    const myLogs = state.collectionLogs.filter((l) => l.petugasId === currentUser.id);
    container.innerHTML = `
      ${annBanner}
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Rute Blok Ditugaskan</div>
          <div class="stat-value">${mySchedules.length} Blok</div>
          <div class="stat-hint">${escapeHtml(currentUser.vehicle || "Kendaraan RT")}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Laporan Saya</div>
          <div class="stat-value">${myLogs.length}</div>
          <div class="stat-hint">Dengan foto bukti lapangan</div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Jadwal &amp; Rute Tugas Anda</div>
            <div class="card-sub">Segera catat status pengangkutan dan unggah foto bukti</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="navigateTo('collections')">+ Catat Pengangkutan</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Blok</th><th>Hari</th><th>Jam</th><th>Kendaraan</th><th>Catatan</th></tr></thead>
            <tbody>
              ${mySchedules
                .map(
                  (s) => `<tr>
                    <td><strong>${escapeHtml(s.blok)}</strong></td>
                    <td>${escapeHtml(s.day)}</td>
                    <td>${escapeHtml(s.time)}</td>
                    <td>${escapeHtml(s.vehicle)}</td>
                    <td>${escapeHtml(s.note)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  // WARGA DASHBOARD
  const mySchedule = state.schedules.find((s) => s.blok === currentUser.blok);
  const myPayment = state.payments.find((p) => p.userId === currentUser.id && p.month === state.currentMonth);
  const myLogs = state.collectionLogs.filter((l) => l.blok === currentUser.blok);

  container.innerHTML = `
    ${annBanner}
    ${
      mySchedule && mySchedule.reminderSent
        ? `<div class="alert-banner alert-success">
            <div>
              <strong>Pengingat Jadwal ${escapeHtml(currentUser.blok)}: ${escapeHtml(mySchedule.day)} (${escapeHtml(mySchedule.time)})</strong>
              <div style="font-size:0.85rem;">${escapeHtml(mySchedule.note)}</div>
            </div>
          </div>`
        : ""
    }
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Alamat Terdaftar</div>
        <div class="stat-value" style="font-size:1.3rem;">${escapeHtml(currentUser.blok)} No. ${escapeHtml(currentUser.houseNumber)}</div>
        <div class="stat-hint">No. KK / NIM: ${escapeHtml(currentUser.kk)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Status Langganan (${escapeHtml(state.currentMonth)})</div>
        <div class="stat-value">${myPayment ? statusBadge(myPayment.status) : statusBadge("Belum Lunas")}</div>
        <div class="stat-hint">Iuran: ${formatRupiah(state.subscriptionPrice)} / bulan</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Jadwal Pengangkutan</div>
        <div class="stat-value" style="font-size:1.15rem;">${mySchedule ? escapeHtml(mySchedule.day) : "Belum diatur"}</div>
        <div class="stat-hint">${mySchedule ? escapeHtml(mySchedule.time) : "-"}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Status Pengangkutan ${escapeHtml(currentUser.blok)}</div>
            <div class="card-sub">Update terakhir oleh petugas</div>
          </div>
          <button class="btn btn-outline btn-sm" onclick="navigateTo('schedules')">Detail</button>
        </div>
        ${
          myLogs.length
            ? myLogs
                .slice(0, 2)
                .map(
                  (l) => `<div class="list-item" style="margin-bottom:10px;">
                    <div class="list-item-top">
                      <strong>${escapeHtml(l.date)}</strong>
                      ${statusBadge(l.status)}
                    </div>
                    <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:8px;">${escapeHtml(l.note)}</p>
                    ${
                      l.photoDataUrl
                        ? `<button class="btn btn-outline btn-sm" onclick="showPhotoModal('Foto Bukti ${escapeHtml(l.blok)}', '${l.photoDataUrl}')">Lihat Foto Bukti</button>`
                        : ""
                    }
                  </div>`
                )
                .join("")
            : `<p class="card-sub">Belum ada catatan pengangkutan untuk ${escapeHtml(currentUser.blok)}.</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Aksi Cepat Warga</div>
            <div class="card-sub">Bayar iuran atau kirim pengaduan</div>
          </div>
        </div>
        <div class="list-stack">
          <button class="btn btn-primary btn-full" onclick="navigateTo('payments')">Bayar Langganan (${formatRupiah(state.subscriptionPrice)})</button>
          <button class="btn btn-outline btn-full" onclick="navigateTo('complaints')">Ajukan Keluhan (Bug Web / Kinerja Petugas)</button>
          <button class="btn btn-outline btn-full" onclick="navigateTo('profile')">Ubah Profil &amp; Data KK / NIM</button>
        </div>
      </div>
    </div>
  `;
}

function navigateTo(pageId) {
  currentPage = pageId;
  renderShell();
  renderPage();
}

// ---------- USERS & DATA WARGA (ADMIN) ----------
function renderUsersPage(container) {
  const wargaList = state.users.filter((u) => u.role === "warga");
  const petugasList = state.users.filter((u) => u.role === "petugas");

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Manajemen Data Warga</div>
          <div class="card-sub">Nama, Nomor HP, Kepala/Perwakilan Keluarga, No. KK/NIM, Blok &amp; No. Rumah</div>
        </div>
        <button class="btn btn-primary btn-sm" id="add-user-btn">+ Tambah Warga / Petugas</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama &amp; Peran Keluarga</th>
              <th>No. HP</th>
              <th>No. KK / NIM</th>
              <th>Blok &amp; No. Rumah</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${wargaList
              .map(
                (u) => `<tr>
                  <td><strong>${escapeHtml(u.name)}</strong><br><small style="color:var(--text-muted);">${escapeHtml(u.familyRole)}</small></td>
                  <td>${escapeHtml(u.phone)}</td>
                  <td>${escapeHtml(u.kk)}</td>
                  <td><span class="badge badge-info">${escapeHtml(u.blok)} No. ${escapeHtml(u.houseNumber)}</span></td>
                  <td>
                    <div class="action-row">
                      <button class="btn btn-outline btn-sm" onclick="openUserModal('${u.id}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="deleteUser('${u.id}')">Hapus</button>
                    </div>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Daftar Petugas Pengangkut Sampah</div>
          <div class="card-sub">Petugas aktif yang dapat ditugaskan ke rute blok</div>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nama Petugas</th><th>Username</th><th>No. HP</th><th>Kendaraan</th><th>Aksi</th></tr></thead>
          <tbody>
            ${petugasList
              .map(
                (p) => `<tr>
                  <td><strong>${escapeHtml(p.name)}</strong></td>
                  <td>${escapeHtml(p.username)}</td>
                  <td>${escapeHtml(p.phone)}</td>
                  <td>${escapeHtml(p.vehicle || "-")}</td>
                  <td>
                    <div class="action-row">
                      <button class="btn btn-outline btn-sm" onclick="openUserModal('${p.id}')">Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="deleteUser('${p.id}')">Hapus</button>
                    </div>
                  </td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.getElementById("add-user-btn").addEventListener("click", () => openUserModal(null));
}

function openUserModal(userId) {
  const user = userId ? getUserById(userId) : null;
  const isEdit = Boolean(user);
  openModal(
    isEdit ? "Edit Data Pengguna" : "Tambah Pengguna Baru",
    `<form id="user-modal-form">
      <div class="form-row">
        <div class="form-group">
          <label>Peran</label>
          <select id="mu-role" ${isEdit ? "disabled" : ""}>
            <option value="warga" ${!user || user.role === "warga" ? "selected" : ""}>Warga</option>
            <option value="petugas" ${user && user.role === "petugas" ? "selected" : ""}>Petugas Pengangkut</option>
          </select>
        </div>
        <div class="form-group">
          <label>Username</label>
          <input type="text" id="mu-username" value="${escapeHtml(user ? user.username : "")}" ${isEdit ? "readonly" : "required"} />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Nama Lengkap</label>
          <input type="text" id="mu-name" value="${escapeHtml(user ? user.name : "")}" required />
        </div>
        <div class="form-group">
          <label>Nomor HP</label>
          <input type="text" id="mu-phone" value="${escapeHtml(user ? user.phone : "")}" required />
        </div>
      </div>
      <div id="mu-warga-box" class="${user && user.role === "petugas" ? "hidden" : ""}">
        <div class="form-row">
          <div class="form-group">
            <label>Nomor Induk KK / NIM</label>
            <input type="text" id="mu-kk" value="${escapeHtml(user ? user.kk : "")}" placeholder="Masukkan NIM atau No. KK" />
          </div>
          <div class="form-group">
            <label>Status dalam Keluarga</label>
            <select id="mu-family">
              <option value="Kepala Keluarga" ${user && user.familyRole === "Kepala Keluarga" ? "selected" : ""}>Kepala Keluarga</option>
              <option value="Perwakilan Keluarga" ${user && user.familyRole === "Perwakilan Keluarga" ? "selected" : ""}>Perwakilan Keluarga</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Blok Rumah</label>
            <select id="mu-blok">
              ${["Blok A", "Blok B", "Blok C", "Blok D"]
                .map((b) => `<option value="${b}" ${user && user.blok === b ? "selected" : ""}>${b}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Nomor Rumah</label>
            <input type="text" id="mu-house" value="${escapeHtml(user ? user.houseNumber : "")}" />
          </div>
        </div>
      </div>
      <div id="mu-petugas-box" class="${!user || user.role !== "petugas" ? "hidden" : ""}">
        <div class="form-group">
          <label>Kendaraan Operasional</label>
          <input type="text" id="mu-vehicle" value="${escapeHtml(user ? user.vehicle || "" : "")}" placeholder="Contoh: Motor Bak #03" />
        </div>
      </div>
      ${
        !isEdit
          ? `<div class="form-group"><label>Kata Sandi Awal</label><input type="text" id="mu-password" value="123" required /></div>`
          : ""
      }
      <button type="submit" class="btn btn-primary btn-full">Simpan Data</button>
    </form>`
  );

  const roleSelect = document.getElementById("mu-role");
  roleSelect.addEventListener("change", () => {
    document.getElementById("mu-warga-box").classList.toggle("hidden", roleSelect.value !== "warga");
    document.getElementById("mu-petugas-box").classList.toggle("hidden", roleSelect.value !== "petugas");
  });

  document.getElementById("user-modal-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const role = roleSelect.value;
    if (isEdit) {
      user.name = document.getElementById("mu-name").value.trim();
      user.phone = document.getElementById("mu-phone").value.trim();
      if (role === "warga") {
        user.kk = document.getElementById("mu-kk").value.trim();
        user.familyRole = document.getElementById("mu-family").value;
        user.blok = document.getElementById("mu-blok").value;
        user.houseNumber = document.getElementById("mu-house").value.trim();
      } else {
        user.vehicle = document.getElementById("mu-vehicle").value.trim();
      }
      showToast("Data pengguna diperbarui.");
    } else {
      const uname = document.getElementById("mu-username").value.trim().toLowerCase();
      if (state.users.some((u) => u.username.toLowerCase() === uname)) {
        alert("Username sudah terpakai!");
        return;
      }
      const newU = {
        id: "u-" + Date.now(),
        username: uname,
        password: document.getElementById("mu-password").value,
        role,
        name: document.getElementById("mu-name").value.trim(),
        phone: document.getElementById("mu-phone").value.trim(),
        kk: role === "warga" ? document.getElementById("mu-kk").value.trim() : "-",
        familyRole: role === "warga" ? document.getElementById("mu-family").value : "Petugas Lapangan",
        blok: role === "warga" ? document.getElementById("mu-blok").value : "-",
        houseNumber: role === "warga" ? document.getElementById("mu-house").value.trim() : "-",
        vehicle: role === "petugas" ? document.getElementById("mu-vehicle").value.trim() : ""
      };
      state.users.push(newU);
      if (role === "warga") {
        state.payments.push({
          id: "pay-" + Date.now(),
          userId: newU.id,
          month: state.currentMonth,
          amount: state.subscriptionPrice,
          method: "-",
          status: "Belum Lunas",
          proofDataUrl: "",
          paidAt: ""
        });
      }
      showToast("Pengguna baru berhasil ditambahkan.");
    }
    saveState(state);
    closeModal();
    renderPage();
  });
}

function deleteUser(id) {
  if (!confirm("Yakin ingin menghapus data pengguna ini?")) return;
  state.users = state.users.filter((u) => u.id !== id);
  state.payments = state.payments.filter((p) => p.userId !== id);
  saveState(state);
  showToast("Pengguna dihapus.");
  renderPage();
}

// ---------- SCHEDULES & ROUTES ----------
function renderSchedulesPage(container) {
  const isAdmin = currentUser.role === "admin";
  const list =
    currentUser.role === "petugas"
      ? state.schedules.filter((s) => s.petugasId === currentUser.id)
      : state.schedules;

  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Jadwal &amp; Rute Pengangkutan Sampah</div>
          <div class="card-sub">Penugasan petugas, kendaraan ke rute blok warga, dan pengingat jadwal</div>
        </div>
        ${isAdmin ? `<button class="btn btn-primary btn-sm" id="add-sch-btn">+ Buat Jadwal</button>` : ""}
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rute Blok</th>
              <th>Hari &amp; Jam</th>
              <th>Petugas &amp; Kendaraan</th>
              <th>Pengingat Warga</th>
              ${isAdmin ? "<th>Aksi</th>" : ""}
            </tr>
          </thead>
          <tbody>
            ${list
              .map((s) => {
                const pet = getUserById(s.petugasId);
                return `<tr>
                  <td><strong>${escapeHtml(s.blok)}</strong><br><small style="color:var(--text-muted);">${escapeHtml(s.note)}</small></td>
                  <td><strong>${escapeHtml(s.day)}</strong><br><small>${escapeHtml(s.time)}</small></td>
                  <td>${escapeHtml(pet ? pet.name : "-")}<br><small style="color:var(--text-muted);">${escapeHtml(s.vehicle)}</small></td>
                  <td>${
                    s.reminderSent
                      ? `<span class="badge badge-success">Terkirim ke Warga</span>`
                      : `<span class="badge badge-neutral">Belum Dikirim</span>`
                  }</td>
                  ${
                    isAdmin
                      ? `<td>
                          <div class="action-row">
                            <button class="btn btn-outline btn-sm" onclick="sendScheduleReminder('${s.id}')">Kirim Pengingat</button>
                            <button class="btn btn-outline btn-sm" onclick="openScheduleModal('${s.id}')">Edit</button>
                            <button class="btn btn-danger btn-sm" onclick="deleteSchedule('${s.id}')">Hapus</button>
                          </div>
                        </td>`
                      : ""
                  }
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    ${
      currentUser.role === "warga"
        ? `<div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Riwayat Pengangkutan di ${escapeHtml(currentUser.blok)}</div>
                <div class="card-sub">Status selesai / tertunda / tidak terangkut beserta foto bukti</div>
              </div>
            </div>
            ${renderCollectionTableHtml(state.collectionLogs.filter((l) => l.blok === currentUser.blok), false)}
          </div>`
        : ""
    }
  `;

  if (isAdmin) {
    document.getElementById("add-sch-btn").addEventListener("click", () => openScheduleModal(null));
  }
}

function sendScheduleReminder(schId) {
  const sch = state.schedules.find((s) => s.id === schId);
  if (!sch) return;
  sch.reminderSent = true;
  state.announcements.unshift({
    id: "ann-" + Date.now(),
    type: "Pengingat Jadwal",
    title: `Pengingat Pengangkutan ${sch.blok}`,
    message: `Jadwal pengangkutan ${sch.blok} pada ${sch.day} pukul ${sch.time}. ${sch.note}`,
    createdAt: nowString(),
    author: currentUser.name
  });
  saveState(state);
  showToast(`Notifikasi pengingat untuk ${sch.blok} berhasil dikirim ke warga!`);
  renderShell();
  renderPage();
}

function openScheduleModal(schId) {
  const sch = schId ? state.schedules.find((s) => s.id === schId) : null;
  const petugasList = state.users.filter((u) => u.role === "petugas");

  openModal(
    sch ? "Edit Jadwal & Rute" : "Buat Jadwal Pengangkutan",
    `<form id="sch-form">
      <div class="form-row">
        <div class="form-group">
          <label>Rute Blok Warga</label>
          <select id="ms-blok">
            ${["Blok A", "Blok B", "Blok C", "Blok D"]
              .map((b) => `<option value="${b}" ${sch && sch.blok === b ? "selected" : ""}>${b}</option>`)
              .join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Hari Pengangkutan</label>
          <input type="text" id="ms-day" value="${escapeHtml(sch ? sch.day : "Senin & Kamis")}" required />
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label>Jam Operasional</label>
          <input type="text" id="ms-time" value="${escapeHtml(sch ? sch.time : "07:00 - 09:00 WIB")}" required />
        </div>
        <div class="form-group">
          <label>Tugaskan Petugas</label>
          <select id="ms-petugas">
            ${petugasList
              .map((p) => `<option value="${p.id}" ${sch && sch.petugasId === p.id ? "selected" : ""}>${escapeHtml(p.name)}</option>`)
              .join("")}
          </select>
        </div>
      </div>
      <div class="form-group">
        <label>Kendaraan</label>
        <input type="text" id="ms-vehicle" value="${escapeHtml(sch ? sch.vehicle : "Motor Bak #01 (B 4521 RT)")}" required />
      </div>
      <div class="form-group">
        <label>Catatan untuk Warga &amp; Petugas</label>
        <textarea id="ms-note" rows="2">${escapeHtml(sch ? sch.note : "")}</textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Simpan Jadwal</button>
    </form>`
  );

  document.getElementById("sch-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const payload = {
      blok: document.getElementById("ms-blok").value,
      day: document.getElementById("ms-day").value.trim(),
      time: document.getElementById("ms-time").value.trim(),
      petugasId: document.getElementById("ms-petugas").value,
      vehicle: document.getElementById("ms-vehicle").value.trim(),
      note: document.getElementById("ms-note").value.trim()
    };
    if (sch) {
      Object.assign(sch, payload);
      showToast("Jadwal diperbarui.");
    } else {
      state.schedules.push({ id: "sch-" + Date.now(), reminderSent: false, ...payload });
      showToast("Jadwal baru ditambahkan.");
    }
    saveState(state);
    closeModal();
    renderPage();
  });
}

function deleteSchedule(id) {
  if (!confirm("Hapus jadwal ini?")) return;
  state.schedules = state.schedules.filter((s) => s.id !== id);
  saveState(state);
  showToast("Jadwal dihapus.");
  renderPage();
}

// ---------- COLLECTION LOGS (PETUGAS & ADMIN) ----------
function renderCollectionTableHtml(logs, showPetugas = true) {
  if (!logs.length) return `<p class="card-sub">Belum ada catatan pengangkutan.</p>`;
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Waktu</th>
            <th>Blok</th>
            ${showPetugas ? "<th>Petugas</th>" : ""}
            <th>Status</th>
            <th>Catatan</th>
            <th>Foto Bukti</th>
          </tr>
        </thead>
        <tbody>
          ${logs
            .map((l) => {
              const pet = getUserById(l.petugasId);
              return `<tr>
                <td>${escapeHtml(l.date)}</td>
                <td><strong>${escapeHtml(l.blok)}</strong></td>
                ${showPetugas ? `<td>${escapeHtml(pet ? pet.name : "-")}</td>` : ""}
                <td>${statusBadge(l.status)}</td>
                <td>${escapeHtml(l.note)}</td>
                <td>${
                  l.photoDataUrl
                    ? `<img src="${l.photoDataUrl}" class="photo-thumb" alt="Bukti" onclick="showPhotoModal('Foto Bukti ${escapeHtml(l.blok)}', '${l.photoDataUrl}')" />`
                    : `<small style="color:var(--text-muted);">Tidak ada</small>`
                }</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderCollectionsPage(container) {
  const isPetugas = currentUser.role === "petugas";
  container.innerHTML = `
    ${
      isPetugas
        ? `<div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Catat Status Pengangkutan &amp; Foto Bukti</div>
                <div class="card-sub">Pilih blok, status (Selesai / Tertunda / Tidak Terangkut), dan unggah foto</div>
              </div>
            </div>
            <form id="collection-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Blok Warga</label>
                  <select id="col-blok">
                    <option value="Blok A">Blok A</option>
                    <option value="Blok B">Blok B</option>
                    <option value="Blok C">Blok C</option>
                    <option value="Blok D">Blok D</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Status Pengangkutan</label>
                  <select id="col-status">
                    <option value="Selesai">Selesai</option>
                    <option value="Tertunda">Tertunda</option>
                    <option value="Tidak Terangkut">Tidak Terangkut</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label>Catatan Lapangan</label>
                <textarea id="col-note" rows="2" placeholder="Contoh: Semua tong sampah di Blok A sudah diangkut bersih." required></textarea>
              </div>
              <div class="form-group">
                <label>Foto Bukti Pengangkutan</label>
                <input type="file" id="col-photo" accept="image/*" />
                <small style="color:var(--text-muted);display:block;margin-top:4px;">Jika tidak ada file foto, sistem otomatis melampirkan foto bukti simulasi sesuai status.</small>
              </div>
              <button type="submit" class="btn btn-primary">Simpan Pencatatan</button>
            </form>
          </div>`
        : ""
    }

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Riwayat Pencatatan Pengangkutan</div>
          <div class="card-sub">Klik foto bukti untuk memperbesar</div>
        </div>
      </div>
      ${renderCollectionTableHtml(state.collectionLogs, true)}
    </div>
  `;

  if (isPetugas) {
    document.getElementById("collection-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const blok = document.getElementById("col-blok").value;
      const status = document.getElementById("col-status").value;
      const note = document.getElementById("col-note").value.trim();
      const file = document.getElementById("col-photo").files[0];

      const colorMap = { "Selesai": "#059669", "Tertunda": "#d97706", "Tidak Terangkut": "#dc2626" };
      const finalize = (photoDataUrl) => {
        state.collectionLogs.unshift({
          id: "log-" + Date.now(),
          date: nowString(),
          blok,
          petugasId: currentUser.id,
          status,
          note,
          photoDataUrl:
            photoDataUrl ||
            makeSampleSvgPhoto("BUKTI LAPANGAN", `${blok} — ${status} (${nowString()})`, colorMap[status] || "#059669")
        });
        saveState(state);
        showToast(`Status pengangkutan ${blok} (${status}) berhasil dicatat!`);
        renderPage();
      };

      if (file) readImageAsDataUrl(file, finalize);
      else finalize("");
    });
  }
}

// ---------- SUBSCRIPTION PAYMENTS ----------
function renderPaymentsPage(container) {
  const isAdmin = currentUser.role === "admin";

  if (isAdmin) {
    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Penetapan Harga Langganan Bulanan</div>
            <div class="card-sub">Tarif berlaku untuk seluruh warga pada periode ${escapeHtml(state.currentMonth)}</div>
          </div>
        </div>
        <form id="price-form" style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">
          <div class="form-group" style="margin:0;min-width:220px;">
            <label>Harga Langganan (Rp)</label>
            <input type="number" id="sub-price-input" value="${state.subscriptionPrice}" min="5000" step="1000" required />
          </div>
          <button type="submit" class="btn btn-primary">Simpan Harga Baru</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Status Pembayaran Warga (${escapeHtml(state.currentMonth)})</div>
            <div class="card-sub">Verifikasi bukti transfer bank atau e-wallet / QRIS dari warga</div>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Warga</th>
                <th>Nominal</th>
                <th>Metode</th>
                <th>Status</th>
                <th>Bukti Bayar</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${state.payments
                .map((p) => {
                  const u = getUserById(p.userId);
                  return `<tr>
                    <td><strong>${escapeHtml(u ? u.name : "Warga")}</strong><br><small style="color:var(--text-muted);">${u ? escapeHtml(u.blok + " No. " + u.houseNumber) : ""}</small></td>
                    <td>${formatRupiah(p.amount)}</td>
                    <td>${escapeHtml(p.method)}</td>
                    <td>${statusBadge(p.status)}</td>
                    <td>${
                      p.proofDataUrl
                        ? `<img src="${p.proofDataUrl}" class="photo-thumb" alt="Bukti" onclick="showPhotoModal('Bukti Pembayaran', '${p.proofDataUrl}')" />`
                        : `<small style="color:var(--text-muted);">Belum unggah</small>`
                    }</td>
                    <td>
                      <div class="action-row">
                        ${
                          p.status !== "Lunas"
                            ? `<button class="btn btn-primary btn-sm" onclick="verifyPayment('${p.id}', 'Lunas')">Tandai Lunas</button>`
                            : ""
                        }
                        ${
                          p.status === "Menunggu Verifikasi"
                            ? `<button class="btn btn-danger btn-sm" onclick="verifyPayment('${p.id}', 'Belum Lunas')">Tolak</button>`
                            : ""
                        }
                      </div>
                    </td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("price-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const newPrice = Number(document.getElementById("sub-price-input").value);
      state.subscriptionPrice = newPrice;
      state.payments.forEach((p) => {
        if (p.status !== "Lunas") p.amount = newPrice;
      });
      saveState(state);
      showToast(`Harga langganan diperbarui menjadi ${formatRupiah(newPrice)}.`);
      renderPage();
    });
    return;
  }

  // WARGA PAYMENT VIEW
  let myPay = state.payments.find((p) => p.userId === currentUser.id && p.month === state.currentMonth);
  if (!myPay) {
    myPay = {
      id: "pay-" + Date.now(),
      userId: currentUser.id,
      month: state.currentMonth,
      amount: state.subscriptionPrice,
      method: "-",
      status: "Belum Lunas",
      proofDataUrl: "",
      paidAt: ""
    };
    state.payments.push(myPay);
    saveState(state);
  }

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Tagihan Langganan ${escapeHtml(myPay.month)}</div>
            <div class="card-sub">Status pembayaran Anda saat ini</div>
          </div>
          ${statusBadge(myPay.status)}
        </div>
        <div style="font-size:2rem;font-weight:800;color:var(--primary);margin-bottom:8px;">${formatRupiah(myPay.amount)}</div>
        <p style="font-size:0.86rem;color:var(--text-muted);margin-bottom:14px;">
          Metode terakhir: <strong>${escapeHtml(myPay.method)}</strong><br>
          Waktu bayar: <strong>${escapeHtml(myPay.paidAt || "-")}</strong>
        </p>
        ${
          myPay.proofDataUrl
            ? `<div>
                <div style="font-size:0.82rem;font-weight:600;margin-bottom:6px;">Bukti Pembayaran Anda:</div>
                <img src="${myPay.proofDataUrl}" class="photo-preview-lg" style="max-height:180px;" />
              </div>`
            : ""
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">Bayar via Transfer Bank / E-Wallet QRIS</div>
            <div class="card-sub">Pilih metode dan unggah bukti pembayaran</div>
          </div>
        </div>

        <div class="qris-box">
          <div style="font-weight:700;color:var(--primary);margin-bottom:4px;">Info Pembayaran Kas Kebersihan RT 05</div>
          <div style="font-size:0.84rem;">
            <strong>Transfer Bank:</strong> BCA 1234-567-890 a.n. Kas RT 05<br>
            <strong>E-Wallet / QRIS:</strong> GoPay / OVO / DANA / ShopeePay (0811-2233-4455)
          </div>
        </div>

        <form id="warga-pay-form">
          <div class="form-group">
            <label>Metode Pembayaran</label>
            <select id="wp-method">
              <option value="E-Wallet / QRIS">E-Wallet / QRIS</option>
              <option value="Transfer Bank">Transfer Bank</option>
            </select>
          </div>
          <div class="form-group">
            <label>Unggah Bukti Pembayaran (Struk / Screenshot)</label>
            <input type="file" id="wp-proof" accept="image/*" />
            <small style="color:var(--text-muted);display:block;margin-top:4px;">Jika dikosongkan, sistem membuat struk bukti simulasi otomatis.</small>
          </div>
          <button type="submit" class="btn btn-primary btn-full">Kirim Bukti Pembayaran</button>
        </form>
      </div>
    </div>
  `;

  document.getElementById("warga-pay-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const method = document.getElementById("wp-method").value;
    const file = document.getElementById("wp-proof").files[0];

    const finalize = (dataUrl) => {
      myPay.method = method;
      myPay.status = "Menunggu Verifikasi";
      myPay.paidAt = nowString();
      myPay.proofDataUrl =
        dataUrl ||
        makeSampleSvgPhoto("BUKTI BAYAR", `${currentUser.name} — ${formatRupiah(myPay.amount)} (${method})`, "#0284c7");
      saveState(state);
      showToast("Bukti pembayaran terkirim! Menunggu verifikasi Admin/RT.");
      renderPage();
    };

    if (file) readImageAsDataUrl(file, finalize);
    else finalize("");
  });
}

function verifyPayment(payId, newStatus) {
  const p = state.payments.find((x) => x.id === payId);
  if (!p) return;
  p.status = newStatus;
  if (newStatus === "Lunas" && !p.paidAt) p.paidAt = nowString();
  saveState(state);
  showToast(`Status pembayaran diubah menjadi ${newStatus}.`);
  renderShell();
  renderPage();
}

// ---------- COMPLAINTS (ADMIN & WARGA) ----------
function renderComplaintsPage(container) {
  const isAdmin = currentUser.role === "admin";
  const list = isAdmin
    ? state.complaints
    : state.complaints.filter((c) => c.userId === currentUser.id);

  container.innerHTML = `
    ${
      !isAdmin
        ? `<div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Ajukan Pengaduan atau Permintaan Layanan</div>
                <div class="card-sub">Laporkan kendala web (bug) atau kinerja petugas (terlambat / sampah belum diangkut)</div>
              </div>
            </div>
            <form id="complaint-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Kategori Keluhan</label>
                  <select id="cmp-cat">
                    <option value="Kinerja Petugas">Kinerja Petugas (Terlambat / Belum Diangkut)</option>
                    <option value="Layanan Web / Bug">Layanan Web (Terjadi Bug / Error)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Judul Keluhan</label>
                  <input type="text" id="cmp-subject" placeholder="Ringkasan keluhan Anda" required />
                </div>
              </div>
              <div class="form-group">
                <label>Detail Keluhan</label>
                <textarea id="cmp-desc" rows="3" placeholder="Jelaskan kronologi, blok/nomor rumah, atau bug yang dialami..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Kirim Pengaduan</button>
            </form>
          </div>`
        : ""
    }

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">${isAdmin ? "Daftar Pengaduan Warga" : "Riwayat Pengaduan Saya"}</div>
          <div class="card-sub">Admin menanggapi dan menindaklanjuti setiap keluhan warga</div>
        </div>
      </div>
      <div class="list-stack">
        ${
          list.length
            ? list
                .map((c) => {
                  const u = getUserById(c.userId);
                  return `<div class="list-item">
                    <div class="list-item-top">
                      <div>
                        <strong>${escapeHtml(c.subject)}</strong>
                        <div style="font-size:0.78rem;color:var(--primary);font-weight:700;">${escapeHtml(c.category)}</div>
                      </div>
                      ${statusBadge(c.status)}
                    </div>
                    <p style="font-size:0.86rem;margin:6px 0;">${escapeHtml(c.description)}</p>
                    <small style="color:var(--text-muted);">Pelapor: ${escapeHtml(u ? u.name : "Warga")} • ${escapeHtml(c.createdAt)}</small>
                    ${
                      c.adminReply
                        ? `<div style="margin-top:10px;padding:10px 12px;background:var(--primary-soft);border-radius:8px;font-size:0.84rem;">
                            <strong>Tanggapan Admin/RT:</strong> ${escapeHtml(c.adminReply)}
                          </div>`
                        : ""
                    }
                    ${
                      isAdmin
                        ? `<div style="margin-top:10px;">
                            <button class="btn btn-outline btn-sm" onclick="openReplyComplaintModal('${c.id}')">Tanggapi / Ubah Status</button>
                          </div>`
                        : ""
                    }
                  </div>`;
                })
                .join("")
            : `<p class="card-sub">Belum ada pengaduan.</p>`
        }
      </div>
    </div>
  `;

  if (!isAdmin) {
    document.getElementById("complaint-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.complaints.unshift({
        id: "cmp-" + Date.now(),
        userId: currentUser.id,
        category: document.getElementById("cmp-cat").value,
        subject: document.getElementById("cmp-subject").value.trim(),
        description: document.getElementById("cmp-desc").value.trim(),
        status: "Menunggu",
        adminReply: "",
        createdAt: nowString()
      });
      saveState(state);
      showToast("Pengaduan Anda berhasil dikirim ke Admin/RT.");
      renderPage();
    });
  }
}

function openReplyComplaintModal(cmpId) {
  const c = state.complaints.find((x) => x.id === cmpId);
  if (!c) return;
  openModal(
    "Tanggapi Pengaduan Warga",
    `<form id="reply-cmp-form">
      <p style="font-size:0.86rem;margin-bottom:12px;"><strong>${escapeHtml(c.subject)}</strong><br>${escapeHtml(c.description)}</p>
      <div class="form-group">
        <label>Status Penanganan</label>
        <select id="rc-status">
          <option value="Menunggu" ${c.status === "Menunggu" ? "selected" : ""}>Menunggu</option>
          <option value="Diproses" ${c.status === "Diproses" ? "selected" : ""}>Diproses / Sedang Diperbaiki</option>
          <option value="Selesai" ${c.status === "Selesai" ? "selected" : ""}>Selesai</option>
        </select>
      </div>
      <div class="form-group">
        <label>Balasan / Tindak Lanjut Admin</label>
        <textarea id="rc-reply" rows="3" placeholder="Tulis tanggapan untuk warga..." required>${escapeHtml(c.adminReply)}</textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">Kirim Tanggapan</button>
    </form>`
  );

  document.getElementById("reply-cmp-form").addEventListener("submit", (e) => {
    e.preventDefault();
    c.status = document.getElementById("rc-status").value;
    c.adminReply = document.getElementById("rc-reply").value.trim();
    saveState(state);
    closeModal();
    showToast("Tanggapan pengaduan disimpan.");
    renderShell();
    renderPage();
  });
}

// ---------- ANNOUNCEMENTS & SCHEDULE NOTIFICATIONS ----------
function renderAnnouncementsPage(container) {
  const isAdmin = currentUser.role === "admin";
  container.innerHTML = `
    ${
      isAdmin
        ? `<div class="card">
            <div class="card-header">
              <div>
                <div class="card-title">Buat Pengumuman / Notifikasi Perubahan Jadwal</div>
                <div class="card-sub">Warga dan RT akan langsung menerima notifikasi ini</div>
              </div>
            </div>
            <form id="ann-form">
              <div class="form-row">
                <div class="form-group">
                  <label>Jenis Informasi</label>
                  <select id="ann-type">
                    <option value="Perubahan Jadwal">Perubahan Jadwal</option>
                    <option value="Pengumuman">Pengumuman Umum</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Judul</label>
                  <input type="text" id="ann-title" placeholder="Contoh: Perubahan Jadwal Libur Nasional" required />
                </div>
              </div>
              <div class="form-group">
                <label>Isi Pengumuman</label>
                <textarea id="ann-msg" rows="2" placeholder="Tuliskan detail informasi untuk warga..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary">Publikasikan Notifikasi</button>
            </form>
          </div>`
        : ""
    }

    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Informasi, Pengumuman &amp; Perubahan Jadwal</div>
          <div class="card-sub">Pemberitahuan resmi dari Pengurus RT</div>
        </div>
      </div>
      <div class="list-stack">
        ${state.announcements
          .map(
            (a) => `<div class="list-item">
              <div class="list-item-top">
                <strong>${escapeHtml(a.title)}</strong>
                <span class="badge ${a.type === "Perubahan Jadwal" ? "badge-warning" : "badge-info"}">${escapeHtml(a.type)}</span>
              </div>
              <p style="font-size:0.87rem;margin:6px 0;">${escapeHtml(a.message)}</p>
              <small style="color:var(--text-muted);">${escapeHtml(a.createdAt)} • ${escapeHtml(a.author)}</small>
            </div>`
          )
          .join("")}
      </div>
    </div>
  `;

  if (isAdmin) {
    document.getElementById("ann-form").addEventListener("submit", (e) => {
      e.preventDefault();
      state.announcements.unshift({
        id: "ann-" + Date.now(),
        type: document.getElementById("ann-type").value,
        title: document.getElementById("ann-title").value.trim(),
        message: document.getElementById("ann-msg").value.trim(),
        createdAt: nowString(),
        author: currentUser.name
      });
      saveState(state);
      showToast("Pengumuman & notifikasi berhasil dipublikasikan!");
      renderShell();
      renderPage();
    });
  }
}

// ---------- WARGA PROFILE ----------
function renderProfilePage(container) {
  container.innerHTML = `
    <div class="card" style="max-width:620px;">
      <div class="card-header">
        <div>
          <div class="card-title">Profil Warga &amp; Data Keluarga</div>
          <div class="card-sub">Kelola Nomor Induk KK / NIM, Blok Rumah, Nomor Rumah, dan Kontak</div>
        </div>
      </div>
      <form id="profile-form">
        <div class="form-row">
          <div class="form-group">
            <label>Nama Lengkap</label>
            <input type="text" id="pr-name" value="${escapeHtml(currentUser.name)}" required />
          </div>
          <div class="form-group">
            <label>Nomor HP / WhatsApp</label>
            <input type="text" id="pr-phone" value="${escapeHtml(currentUser.phone)}" required />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Nomor Induk KK / NIM</label>
            <input type="text" id="pr-kk" value="${escapeHtml(currentUser.kk)}" placeholder="Masukkan NIM atau No. KK" required />
          </div>
          <div class="form-group">
            <label>Status dalam Keluarga</label>
            <select id="pr-family">
              <option value="Kepala Keluarga" ${currentUser.familyRole === "Kepala Keluarga" ? "selected" : ""}>Kepala Keluarga</option>
              <option value="Perwakilan Keluarga" ${currentUser.familyRole === "Perwakilan Keluarga" ? "selected" : ""}>Perwakilan Keluarga</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Blok Rumah</label>
            <select id="pr-blok">
              ${["Blok A", "Blok B", "Blok C", "Blok D"]
                .map((b) => `<option value="${b}" ${currentUser.blok === b ? "selected" : ""}>${b}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Nomor Rumah</label>
            <input type="text" id="pr-house" value="${escapeHtml(currentUser.houseNumber)}" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Simpan Perubahan Profil</button>
      </form>
    </div>
  `;

  document.getElementById("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    currentUser.name = document.getElementById("pr-name").value.trim();
    currentUser.phone = document.getElementById("pr-phone").value.trim();
    currentUser.kk = document.getElementById("pr-kk").value.trim();
    currentUser.familyRole = document.getElementById("pr-family").value;
    currentUser.blok = document.getElementById("pr-blok").value;
    currentUser.houseNumber = document.getElementById("pr-house").value.trim();

    const idx = state.users.findIndex((u) => u.id === currentUser.id);
    if (idx !== -1) state.users[idx] = currentUser;
    saveState(state);
    showToast("Profil berhasil diperbarui.");
    renderShell();
  });
}

// ---------- CHAT WARGA (WHATSAPP STYLE) ----------
let pendingChatImage = "";

function buildChatMessagesHtml() {
  const msgs = state.chatMessages || [];
  if (!msgs.length) {
    return `<div style="text-align:center;color:var(--text-muted);font-size:0.85rem;margin:auto;">Belum ada pesan. Mulai obrolan grup warga!</div>`;
  }
  return msgs
    .map((m) => {
      const isMe = m.userId === currentUser.id;
      const roleLabel = m.userRole === "admin" ? "Admin/RT" : m.userRole === "petugas" ? "Petugas" : "Warga";
      return `
        <div class="chat-row ${isMe ? "me" : "other"}">
          <div class="chat-bubble ${isMe ? "me" : "other"}">
            ${
              !isMe
                ? `<div class="chat-sender">
                    <span>${escapeHtml(m.userName || "Warga")}</span>
                    <span class="chat-role-tag">${roleLabel}</span>
                  </div>`
                : ""
            }
            ${
              m.imageDataUrl
                ? `<img src="${m.imageDataUrl}" class="chat-img" alt="Foto chat" onclick="showPhotoModal('Foto dari ${escapeHtml(m.userName || "Warga")}', '${m.imageDataUrl}')" />`
                : ""
            }
            ${m.text ? `<div class="chat-text">${escapeHtml(m.text)}</div>` : ""}
            <div class="chat-time">${escapeHtml(m.createdAt || "")}</div>
          </div>
        </div>`;
    })
    .join("");
}

function renderChatPage(container) {
  container.innerHTML = `
    <div class="chat-wrapper">
      <div class="chat-topbar">
        <div>
          <strong>Grup Chat Warga &amp; Petugas RT 05</strong>
          <small>${state.users.length} anggota terdaftar • Tersinkron otomatis</small>
        </div>
        <button type="button" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);" onclick="refreshCloudData(false)">Refresh</button>
      </div>

      <div id="chat-messages-box" class="chat-messages">
        ${buildChatMessagesHtml()}
      </div>

      <div id="chat-attach-bar" class="chat-attach-bar hidden">
        <div class="chat-attach-preview">
          <img id="chat-attach-thumb" src="" alt="Preview" />
          <span>Gambar siap dikirim</span>
        </div>
        <button type="button" id="chat-attach-cancel" class="btn btn-danger btn-sm">Batal</button>
      </div>

      <form id="chat-form" class="chat-composer">
        <input type="file" id="chat-file-input" accept="image/*" class="hidden" />
        <button type="button" id="chat-attach-btn" class="chat-attach-btn" title="Kirim Gambar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
        </button>
        <input type="text" id="chat-text-input" class="chat-input" placeholder="Ketik pesan atau kirim gambar..." autocomplete="off" />
        <button type="submit" class="chat-send-btn">Kirim</button>
      </form>
    </div>
  `;

  const box = document.getElementById("chat-messages-box");
  box.scrollTop = box.scrollHeight;

  const fileInput = document.getElementById("chat-file-input");
  const attachBar = document.getElementById("chat-attach-bar");
  const attachThumb = document.getElementById("chat-attach-thumb");

  if (pendingChatImage) {
    attachThumb.src = pendingChatImage;
    attachBar.classList.remove("hidden");
  }

  document.getElementById("chat-attach-btn").addEventListener("click", () => {
    fileInput.click();
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    readImageAsDataUrl(file, (dataUrl) => {
      pendingChatImage = dataUrl;
      attachThumb.src = dataUrl;
      attachBar.classList.remove("hidden");
    });
  });

  document.getElementById("chat-attach-cancel").addEventListener("click", () => {
    pendingChatImage = "";
    fileInput.value = "";
    attachBar.classList.add("hidden");
  });

  document.getElementById("chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("chat-text-input");
    const text = input.value.trim();
    if (!text && !pendingChatImage) return;

    if (!Array.isArray(state.chatMessages)) state.chatMessages = [];
    state.chatMessages.push({
      id: "msg-" + Date.now(),
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      text,
      imageDataUrl: pendingChatImage,
      createdAt: nowString()
    });

    pendingChatImage = "";
    fileInput.value = "";
    input.value = "";
    attachBar.classList.add("hidden");

    saveState(state);
    box.innerHTML = buildChatMessagesHtml();
    box.scrollTop = box.scrollHeight;
  });
}

async function refreshCloudData(silent = true) {
  const label = document.getElementById("cloud-sync-label");
  if (label && !silent) label.textContent = "Sync...";
  const res = await syncFromCloud();
  if (res.ok) {
    state = res.state;
    if (currentUser) {
      const updated = getUserById(currentUser.id);
      if (updated) currentUser = updated;
      if (currentPage === "chat") {
        const box = document.getElementById("chat-messages-box");
        if (box) {
          const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
          box.innerHTML = buildChatMessagesHtml();
          if (atBottom) box.scrollTop = box.scrollHeight;
        }
      } else {
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        const modalOpen = !document.getElementById("modal-overlay").classList.contains("hidden");
        if (!silent || (!modalOpen && !["INPUT", "TEXTAREA", "SELECT"].includes(activeTag))) {
          renderShell();
          renderPage();
        }
      }
    }
    if (label) label.textContent = "Online";
    if (!silent) showToast("Data terbaru berhasil disinkronkan dari server!");
  } else {
    if (label) label.textContent = "Offline";
    if (!silent) showToast("Gagal menyinkronkan dengan server, memakai data lokal.");
  }
}

// ---------- BOOTSTRAP ----------
document.addEventListener("DOMContentLoaded", async () => {
  initAuth();

  document.getElementById("logout-btn").addEventListener("click", logoutUser);
  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  document.getElementById("modal-overlay").addEventListener("click", (e) => {
    if (e.target.id === "modal-overlay") closeModal();
  });

  document.getElementById("open-sidebar-btn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.remove("hidden");
  });
  document.getElementById("close-sidebar-btn").addEventListener("click", closeMobileSidebar);
  document.getElementById("sidebar-backdrop").addEventListener("click", closeMobileSidebar);

  document.getElementById("notif-bell-btn").addEventListener("click", () => {
    navigateTo("announcements");
  });

  const syncBtn = document.getElementById("cloud-sync-btn");
  if (syncBtn) {
    syncBtn.addEventListener("click", () => refreshCloudData(false));
  }

  const savedUid = localStorage.getItem(SESSION_KEY);
  if (savedUid) {
    const user = getUserById(savedUid);
    if (user) loginUser(user);
  }

  await refreshCloudData(true);
  setInterval(() => {
    if (currentUser) refreshCloudData(true);
  }, 12000);
});
