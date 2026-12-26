/**
 * Client-side Demo API Store untuk Tolongin Marketplace.
 *
 * Aktif otomatis saat frontend di-deploy tanpa backend (misalnya di Vercel)
 * atau saat VITE_DEMO_MODE=true. Semua interaksi (login, daftar, post jasa/lowongan,
 * sewa, lamar, bayar escrow, kirim bukti, ulasan, chat, notifikasi, admin)
 * berjalan nyata di browser dan tersimpan di localStorage.
 */

import { DEMO_CATEGORIES, DEMO_PASSWORD, createInitialDemoState } from "./demoData.js";

const STORAGE_KEY = "tolongin_demo_state_v2";

const PAYMENT_METHODS = {
  qris: "QRIS",
  gopay: "GoPay",
  bank_va: "Virtual Account (BCA)",
};

let memoryState = null;

function loadState() {
  if (memoryState) return memoryState;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 2 && Array.isArray(parsed.users) && Array.isArray(parsed.services)) {
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    /* ignore storage errors */
  }
  memoryState = createInitialDemoState();
  saveState(memoryState);
  return memoryState;
}

function saveState(state) {
  memoryState = state;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota errors */
  }
}

export function resetDemoState() {
  memoryState = createInitialDemoState();
  saveState(memoryState);
  return memoryState;
}

function apiError(message, { status = 400, errors, need } = {}) {
  const err = new Error(message || "Terjadi kesalahan");
  err.status = status;
  if (errors) err.errors = errors;
  if (need) err.need = need;
  return err;
}

function nextId(state, key) {
  const id = state.nextIds[key] || 1;
  state.nextIds[key] = id + 1;
  return id;
}

function fullName(u) {
  if (!u) return "Pengguna";
  return `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Pengguna";
}

function capitalize(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}

function getCategoryById(id) {
  return DEMO_CATEGORIES.find((c) => Number(c.id) === Number(id)) || null;
}

function getParentCategory(cat) {
  if (!cat) return null;
  if (!cat.parent_id) return cat;
  return getCategoryById(cat.parent_id);
}

function isContactVerified(u) {
  return !!(u?.email_verified_at && u?.phone_verified_at);
}

function isKtpApproved(u) {
  return u?.ktp_status === "APPROVED";
}

function isBankVerified(u) {
  return u?.bank_status === "APPROVED" || !!u?.bank_verified_at;
}

function isProfileComplete(u) {
  if (!u || u.role === "ADMIN") return true;
  return !!(
    u.profilepic_url &&
    String(u.bio || "").trim() &&
    String(u.city || "").trim() &&
    String(u.province || "").trim()
  );
}

function buildSessionUser(u) {
  if (!u) return null;
  const session = {
    id: u.id,
    email: u.email,
    first_name: u.first_name,
    last_name: u.last_name,
    name: fullName(u),
    displayName: fullName(u),
    role: u.role,
    ktp_status: u.ktp_status || "NOT_SUBMITTED",
    email_verified_at: u.email_verified_at || null,
    phone_verified_at: u.phone_verified_at || null,
    phone: u.phone || "",
    ktp_rejected_reason: u.ktp_rejected_reason || null,
    bio: u.bio || "",
    city: u.city || "",
    province: u.province || "",
    profilepic_url: u.profilepic_url || "",
    bank_name: u.bank_name || "",
    bank_account_number: u.bank_account_number || "",
    bank_account_holder: u.bank_account_holder || "",
    bank_verified_at: u.bank_verified_at || null,
    bank_status: u.bank_status || (u.bank_verified_at ? "APPROVED" : "NOT_SUBMITTED"),
    bank_rejected_reason: u.bank_rejected_reason || null,
  };
  session.profile_complete = isProfileComplete(session);
  return session;
}

function getCurrentUser(state) {
  if (!state.currentUserId) return null;
  return state.users.find((u) => Number(u.id) === Number(state.currentUserId)) || null;
}

function requireUser(state) {
  const u = getCurrentUser(state);
  if (!u) throw apiError("Silakan login terlebih dahulu", { status: 401 });
  return u;
}

function requireAdmin(state) {
  const u = requireUser(state);
  if (u.role !== "ADMIN") throw apiError("Akses khusus admin", { status: 403 });
  return u;
}

function userReviewStats(state, userId) {
  const list = state.reviews.filter((r) => Number(r.reviewee_id) === Number(userId));
  if (!list.length) return { avg_rating: 0, total: 0 };
  const sum = list.reduce((acc, r) => acc + Number(r.rating || 0), 0);
  return {
    avg_rating: Number((sum / list.length).toFixed(1)),
    total: list.length,
  };
}

function enrichService(state, s) {
  const cat = getCategoryById(s.category_id);
  const parent = getParentCategory(cat);
  const seller = state.users.find((u) => Number(u.id) === Number(s.seller_id));
  const stats = userReviewStats(state, s.seller_id);
  const completedCount = state.orders.filter(
    (o) => Number(o.service_id) === Number(s.id) && o.source === "SERVICE" && o.status === "COMPLETED",
  ).length;

  return {
    ...s,
    category_name: cat?.name || "",
    category_code: cat?.url_code || "",
    category_type: cat?.type || "DIGITAL",
    parent_category_name: parent?.name || "",
    parent_category_code: parent?.url_code || "digital",
    parent_type: parent?.type || cat?.type || "DIGITAL",
    seller_name: fullName(seller),
    seller_avatar: seller?.profilepic_url || "",
    seller_city: seller?.city || "",
    city: seller?.city || "",
    seller_ktp_status: seller?.ktp_status || "NOT_SUBMITTED",
    seller_rating: stats.total > 0 ? stats.avg_rating : null,
    seller_review_count: stats.total,
    completed_count: completedCount,
  };
}

function enrichJob(state, j) {
  const cat = getCategoryById(j.category_id);
  const parent = getParentCategory(cat);
  const buyer = state.users.find((u) => Number(u.id) === Number(j.buyer_id));
  const apps = state.applications.filter((a) => Number(a.job_id) === Number(j.id));
  const activeOrders = state.orders.filter(
    (o) => Number(o.job_id) === Number(j.id) && ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
  ).length;

  return {
    ...j,
    category_name: cat?.name || "",
    category_code: cat?.url_code || "",
    category_type: cat?.type || "DIGITAL",
    parent_category_name: parent?.name || "",
    parent_category_code: parent?.url_code || "digital",
    parent_type: parent?.type || cat?.type || "DIGITAL",
    poster_name: fullName(buyer),
    buyer_name: fullName(buyer),
    poster_avatar: buyer?.profilepic_url || "",
    buyer_avatar: buyer?.profilepic_url || "",
    avatar_url: buyer?.profilepic_url || "",
    city: buyer?.city || "",
    buyer_city: buyer?.city || "",
    poster_city: buyer?.city || "",
    poster_ktp_status: buyer?.ktp_status || "NOT_SUBMITTED",
    applicant_count: apps.length,
    pending_applications: apps.filter((a) => a.status === "PENDING").length,
    accepted_applications: apps.filter((a) => a.status === "ACCEPTED").length,
    active_orders: activeOrders,
  };
}

function enrichOrder(state, o) {
  const buyer = state.users.find((u) => Number(u.id) === Number(o.buyer_id));
  const seller = state.users.find((u) => Number(u.id) === Number(o.seller_id));
  const service = o.service_id ? state.services.find((s) => Number(s.id) === Number(o.service_id)) : null;
  const totalAmount = Number(o.amount || 0) + Number(o.platform_fee || 0);
  return {
    ...o,
    total_amount: totalAmount,
    notes: o.buyer_note || "",
    buyer_name: fullName(buyer),
    buyer_avatar: buyer?.profilepic_url || "",
    buyer_city: buyer?.city || "",
    buyer_ktp_status: buyer?.ktp_status || "NOT_SUBMITTED",
    seller_name: fullName(seller),
    seller_avatar: seller?.profilepic_url || "",
    seller_city: seller?.city || "",
    seller_province: seller?.province || "",
    seller_bio: seller?.bio || "",
    seller_ktp_status: seller?.ktp_status || "NOT_SUBMITTED",
    service_cover: service?.cover_image_url || "",
  };
}

function enrichApplication(state, a) {
  const job = state.jobs.find((j) => Number(j.id) === Number(a.job_id));
  const seller = state.users.find((u) => Number(u.id) === Number(a.seller_id));
  const buyer = job ? state.users.find((u) => Number(u.id) === Number(job.buyer_id)) : null;
  const stats = userReviewStats(state, a.seller_id);
  const completed = state.orders.filter(
    (o) => Number(o.seller_id) === Number(a.seller_id) && o.status === "COMPLETED",
  ).length;
  const order = state.orders.find((o) => Number(o.application_id) === Number(a.id));

  return {
    ...a,
    job_title: job?.title || "Lowongan",
    job_budget: job?.budget || 0,
    job_status: job?.status || "OPEN",
    buyer_id: job?.buyer_id || null,
    buyer_name: fullName(buyer),
    applicant_name: fullName(seller),
    seller_name: fullName(seller),
    applicant_avatar: seller?.profilepic_url || "",
    applicant_city: seller?.city || "",
    applicant_bio: seller?.bio || "",
    applicant_ktp_status: seller?.ktp_status || "NOT_SUBMITTED",
    applicant_verified: seller?.ktp_status === "APPROVED",
    applicant_rating: stats.avg_rating,
    applicant_review_count: stats.total,
    applicant_completed: completed,
    order_id: order?.id || null,
  };
}

function pushNotification(state, { userId, actorId, type, title, message, linkUrl, referenceType, referenceId }) {
  state.notifications.unshift({
    id: nextId(state, "notification"),
    user_id: Number(userId),
    actor_id: actorId ? Number(actorId) : null,
    type,
    title,
    message,
    link_url: linkUrl || "",
    reference_type: referenceType || null,
    reference_id: referenceId || null,
    is_read: 0,
    created_at: new Date().toISOString(),
  });
}

function parseRoom(room) {
  const m = /^(jasa|lowongan)-(\d+)-u-(\d+)$/.exec(String(room || "").trim());
  if (!m) return null;
  return {
    listingKind: m[1],
    listingId: Number(m[2]),
    peerId: Number(m[3]),
  };
}

function roomContext(state, userId, room) {
  const info = parseRoom(room);
  if (!info) return null;
  const uid = Number(userId);

  if (info.listingKind === "jasa") {
    const svc = state.services.find((s) => Number(s.id) === info.listingId);
    if (!svc) return null;
    const isOwner = Number(svc.seller_id) === uid;
    if (!isOwner && info.peerId !== uid) return null;
    const cat = getCategoryById(svc.category_id);
    const parent = getParentCategory(cat);
    return {
      info: { ...info, listingType: parent?.type || "DIGITAL" },
      isOwner,
      ownerId: Number(svc.seller_id),
      counterpartId: isOwner ? info.peerId : Number(svc.seller_id),
      listingTitle: svc.title,
      listingPath: `/jasa/${svc.id}`,
    };
  }

  const job = state.jobs.find((j) => Number(j.id) === info.listingId);
  if (!job) return null;
  const isOwner = Number(job.buyer_id) === uid;
  if (!isOwner && info.peerId !== uid) return null;
  const cat = getCategoryById(job.category_id);
  const parent = getParentCategory(cat);
  return {
    info: { ...info, listingType: parent?.type || "DIGITAL" },
    isOwner,
    ownerId: Number(job.buyer_id),
    counterpartId: isOwner ? info.peerId : Number(job.buyer_id),
    listingTitle: job.title,
    listingPath: `/lowongan/${job.id}`,
  };
}

function relationForRoom(state, info) {
  if (info.listingKind === "jasa") {
    const order = state.orders.find(
      (o) => Number(o.service_id) === info.listingId && Number(o.buyer_id) === info.peerId,
    );
    if (order) return { kind: "order", status: order.status, label: `Pesanan #${order.order_number}` };
    return { kind: "inquiry", status: null, label: "Tanya jasa" };
  }
  const order = state.orders.find(
    (o) => Number(o.job_id) === info.listingId && Number(o.seller_id) === info.peerId,
  );
  if (order) return { kind: "order", status: order.status, label: `Proyek #${order.order_number}` };
  const app = state.applications.find(
    (a) => Number(a.job_id) === info.listingId && Number(a.seller_id) === info.peerId,
  );
  if (app) return { kind: "application", status: app.status, label: "Pelamar" };
  return { kind: "inquiry", status: null, label: "Tanya lowongan" };
}

function countUnreadChats(state, userId) {
  const uid = Number(userId);
  const rooms = [...new Set(state.chatMessages.map((m) => m.room))];
  let unread = 0;
  for (const room of rooms) {
    const ctx = roomContext(state, uid, room);
    if (!ctx) continue;
    const msgs = state.chatMessages.filter((m) => m.room === room);
    const last = msgs[msgs.length - 1];
    if (!last || Number(last.sender_id) === uid) continue;
    const lastRead = Number(state.chatReads[`${uid}:${room}`] || 0);
    if (last.id > lastRead) unread += 1;
  }
  return unread;
}

function parsePrice(val) {
  const raw = String(val ?? "").replace(/\D/g, "");
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    if (!file || typeof FileReader === "undefined") {
      resolve("");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function filterByPriceRange(value, priceRange) {
  if (!priceRange || priceRange === "semua") return true;
  const n = Number(value || 0);
  if (priceRange === "under_100k") return n < 100000;
  if (priceRange === "100k_500k") return n >= 100000 && n <= 500000;
  if (priceRange === "500k_1m") return n >= 500000 && n <= 1000000;
  if (priceRange === "over_1m") return n > 1000000;
  return true;
}

function matchesType(item, tipe) {
  if (!tipe || tipe === "semua") return true;
  const t = String(tipe).toLowerCase();
  const parentCode = String(item.parent_category_code || "").toLowerCase();
  const parentType = String(item.parent_type || "").toLowerCase();
  if (t === "digital") return parentCode === "digital" || parentType === "digital";
  if (t === "physical" || t === "fisik") return parentCode === "fisik" || parentType === "physical";
  return parentCode === t || parentType === t;
}

function jasaLocks(state, serviceId) {
  const activeOrders = state.orders.filter(
    (o) => Number(o.service_id) === Number(serviceId) && ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
  );
  const ok = activeOrders.length === 0;
  return {
    can_edit: ok,
    can_toggle: ok,
    can_delete: ok,
    lock_reason: ok ? "" : "Masih ada permintaan sewa atau pesanan yang belum selesai.",
  };
}

function jobLocks(state, job) {
  const apps = state.applications.filter((a) => Number(a.job_id) === Number(job.id));
  const pendingApps = apps.filter((a) => a.status === "PENDING");
  const activeOrders = state.orders.filter(
    (o) => Number(o.job_id) === Number(job.id) && ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
  );
  const canEdit = job.status === "OPEN" && apps.length === 0;
  const canDelete = apps.length === 0 && activeOrders.length === 0;
  const canToggle = job.status !== "CANCELLED" && activeOrders.length === 0;
  const canClose = job.status === "OPEN" && (pendingApps.length > 0 || activeOrders.length === 0);
  return {
    can_edit: canEdit,
    can_delete: canDelete,
    can_toggle: canToggle,
    can_close: canClose,
    lock_reason: activeOrders.length > 0 ? "Masih ada proyek aktif berjalan." : apps.length > 0 ? "Sudah ada pelamar pada lowongan ini." : "",
  };
}

export const mockApi = {
  async home() {
    const state = loadState();
    const totalJasa = state.services.filter((s) => Number(s.is_active) === 1 && !s.deleted_at).length;
    const totalLowongan = state.jobs.filter((j) => j.status === "OPEN" && Number(j.is_active) !== 0).length;
    return { ok: true, totalJasa, totalLowongan };
  },

  async me() {
    const state = loadState();
    const u = getCurrentUser(state);
    if (!u) return { ok: true, user: null, unreadNotifCount: 0, unreadChatCount: 0 };
    const unreadNotifCount = state.notifications.filter(
      (n) => Number(n.user_id) === Number(u.id) && !n.is_read,
    ).length;
    const unreadChatCount = countUnreadChats(state, u.id);
    return { ok: true, user: buildSessionUser(u), unreadNotifCount, unreadChatCount };
  },

  async register(body = {}) {
    const state = loadState();
    const { first_name, last_name, email, phone, password, password_confirm } = body;
    const errors = [];
    if (!first_name || String(first_name).trim().length < 2) errors.push("Nama depan minimal 2 karakter");
    if (!last_name || String(last_name).trim().length < 2) errors.push("Nama belakang minimal 2 karakter");
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) errors.push("Email tidak valid");
    if (!phone || String(phone).replace(/\D/g, "").length < 9) errors.push("Nomor HP tidak valid");
    if (!password || String(password).length < 6) errors.push("Password minimal 6 karakter");
    if (password !== password_confirm) errors.push("Konfirmasi password tidak sama");
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) errors.push("Email sudah terdaftar");
    if (errors.length) throw apiError(errors[0], { status: 400, errors });

    const now = new Date().toISOString();
    const newUser = {
      id: nextId(state, "user"),
      email: cleanEmail,
      password: String(password),
      first_name: capitalize(first_name),
      last_name: capitalize(last_name),
      phone: String(phone).trim(),
      role: "USER",
      bio: "",
      city: "",
      province: "",
      profilepic_url: "",
      bank_name: "",
      bank_account_number: "",
      bank_account_holder: "",
      bank_status: "NOT_SUBMITTED",
      bank_verified_at: null,
      ktp_number: "",
      ktp_name: "",
      ktp_status: "NOT_SUBMITTED",
      ktp_verified_at: null,
      email_verified_at: null,
      phone_verified_at: null,
      wallet_balance: 0,
      is_active: 1,
      is_banned: 0,
      created_at: now,
    };
    state.users.push(newUser);
    state.currentUserId = newUser.id;
    saveState(state);
    return { ok: true, user: { id: newUser.id, role: newUser.role } };
  },

  async login(body = {}) {
    const state = loadState();
    const cleanEmail = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = state.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (user && user.is_banned) {
      throw apiError("Akun kamu telah diblokir oleh admin.", { status: 403 });
    }
    if (!user || !user.is_active || (user.password !== password && password !== DEMO_PASSWORD)) {
      throw apiError("Email atau password salah. (Password akun demo: password123)", { status: 401 });
    }
    state.currentUserId = user.id;
    saveState(state);
    return { ok: true, user: { id: user.id, role: user.role } };
  },

  async logout() {
    const state = loadState();
    state.currentUserId = null;
    saveState(state);
    return { ok: true };
  },

  async categories() {
    const roots = DEMO_CATEGORIES.filter((c) => !c.parent_id);
    const tree = {};
    for (const root of roots) {
      tree[root.url_code] = DEMO_CATEGORIES.filter((c) => c.parent_id === root.id).map((s) => ({
        id: s.id,
        name: s.name,
        url_code: s.url_code,
      }));
    }
    return { ok: true, roots, tree };
  },

  async jasaList(q = {}) {
    const state = loadState();
    const { tipe = "semua", sub = "semua", q: search = "", sort = "terbaru", city = "semua", priceRange = "semua" } = q || {};
    let items = state.services
      .filter((s) => Number(s.is_active) === 1 && !s.deleted_at)
      .map((s) => enrichService(state, s));

    if (tipe && tipe !== "semua") items = items.filter((s) => matchesType(s, tipe));
    if (sub && sub !== "semua") items = items.filter((s) => s.category_code === sub);
    if (city && city !== "semua") {
      const c = city.toLowerCase();
      items = items.filter(
        (s) => (s.seller_city || "").toLowerCase().includes(c) || (s.description || "").toLowerCase().includes(c),
      );
    }
    if (search && String(search).trim()) {
      const term = String(search).trim().toLowerCase();
      items = items.filter((s) =>
        [s.title, s.description, s.category_name, s.seller_name, s.seller_city, s.skills]
          .some((field) => String(field || "").toLowerCase().includes(term)),
      );
    }
    items = items.filter((s) => filterByPriceRange(s.price, priceRange));

    if (sort === "rating") {
      items.sort((a, b) => (Number(b.seller_rating) || 0) - (Number(a.seller_rating) || 0) || new Date(b.created_at) - new Date(a.created_at));
    } else if (sort === "termurah") {
      items.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sort === "termahal") {
      items.sort((a, b) => Number(b.price) - Number(a.price));
    } else {
      items.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return { ok: true, data: items, tipe, sub, q: search, sort, city, priceRange };
  },

  async jasaShow(id) {
    const state = loadState();
    const me = getCurrentUser(state);
    const raw = state.services.find((s) => Number(s.id) === Number(id) && !s.deleted_at);
    if (!raw || (Number(raw.is_active) !== 1 && (!me || Number(raw.seller_id) !== Number(me.id)))) {
      throw apiError("Jasa tidak ditemukan", { status: 404 });
    }
    const data = enrichService(state, raw);
    const meta = {
      is_owner: false,
      can_rent: false,
      has_pending_request: false,
      has_active_request: false,
      active_order_id: null,
      pending_orders_count: 0,
      active_orders_count: 0,
      chat_peers_count: 0,
    };

    if (me) {
      meta.is_owner = Number(data.seller_id) === Number(me.id);
      if (meta.is_owner) {
        const incoming = state.orders
          .filter((o) => Number(o.service_id) === Number(data.id))
          .map((o) => enrichOrder(state, o));
        meta.incoming_orders = incoming;
        meta.pending_orders_count = incoming.filter((o) => o.status === "PENDING").length;
        meta.active_orders_count = incoming.filter((o) =>
          ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
        ).length;
        meta.requests_count = meta.pending_orders_count;
        meta.requests_total = incoming.length;
        Object.assign(meta, jasaLocks(state, data.id));
        const peers = new Set(
          state.chatMessages
            .filter((m) => m.room.startsWith(`jasa-${data.id}-u-`))
            .map((m) => Number(m.room.split("-u-")[1]))
            .filter((pid) => pid && pid !== Number(me.id)),
        );
        meta.chat_peers_count = peers.size;
      } else {
        const active = state.orders.find(
          (o) =>
            Number(o.service_id) === Number(data.id) &&
            Number(o.buyer_id) === Number(me.id) &&
            ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
        );
        if (active) {
          meta.has_active_request = true;
          meta.active_order_id = active.id;
          meta.has_pending_request = active.status === "PENDING";
        }
        meta.can_rent =
          !!data.is_active &&
          isContactVerified(me) &&
          isKtpApproved(me) &&
          !meta.has_active_request;
      }
    }

    const orderIds = new Set(
      state.orders.filter((o) => Number(o.service_id) === Number(data.id)).map((o) => Number(o.id)),
    );
    const reviews = state.reviews
      .filter((r) => orderIds.has(Number(r.order_id)))
      .map((r) => {
        const reviewer = state.users.find((u) => Number(u.id) === Number(r.reviewer_id));
        return { ...r, reviewer_name: fullName(reviewer) };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return {
      ok: true,
      data: {
        ...data,
        skills: String(data.skills || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
        status: Number(data.is_active) === 1 ? "ACTIVE" : "INACTIVE",
      },
      meta,
      reviews,
    };
  },

  async jasaCreate(fd) {
    const state = loadState();
    const me = requireUser(state);
    if (!isContactVerified(me) || !isKtpApproved(me)) {
      throw apiError("Lengkapi verifikasi akun dulu sebelum pasang jasa.", { status: 403, need: "ktp" });
    }
    if (!isBankVerified(me)) {
      throw apiError("Verifikasi rekening bank dulu agar pembayaran bisa dicairkan.", { status: 403, need: "bank" });
    }

    const title = String(fd.get("judul_jasa") || "").trim();
    const description = String(fd.get("deskripsi") || "").trim();
    const categoryId = Number(fd.get("category_id"));
    const price = parsePrice(fd.get("harga"));
    const deliveryDays = parseInt(fd.get("estimasi_hari"), 10) || 1;
    const skills = fd.getAll("skills").filter(Boolean).join(", ");
    const coverFiles = fd.getAll("cover_image").filter((f) => f && typeof f === "object");

    const errors = [];
    if (title.length < 5) errors.push("Judul jasa minimal 5 karakter");
    if (!description) errors.push("Deskripsi jasa wajib diisi");
    if (!categoryId || !getCategoryById(categoryId)) errors.push("Kategori jasa wajib dipilih");
    if (!price) errors.push("Harga wajib diisi");
    if (errors.length) throw apiError(errors[0], { status: 400, errors });

    const coverUrls = [];
    for (const f of coverFiles.slice(0, 4)) {
      const url = await fileToDataUrl(f);
      if (url && url.length < 400000) coverUrls.push(url);
    }
    if (!coverUrls.length) {
      coverUrls.push("https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80");
    }

    const id = nextId(state, "service");
    state.services.unshift({
      id,
      seller_id: me.id,
      category_id: categoryId,
      title,
      description,
      price,
      delivery_days: Math.max(1, deliveryDays),
      cover_image_url: coverUrls.join("||"),
      portfolio_file_url: "",
      skills,
      is_active: 1,
      view_count: 1,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true, id };
  },

  async jasaUpdate(id, fd) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id) && !s.deleted_at);
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    if (Number(svc.seller_id) !== Number(me.id)) throw apiError("Bukan jasa milik kamu", { status: 403 });
    const locks = jasaLocks(state, svc.id);
    if (!locks.can_edit) throw apiError(locks.lock_reason || "Jasa sedang terkunci oleh pesanan aktif", { status: 400 });

    const title = String(fd.get("judul_jasa") || "").trim();
    const description = String(fd.get("deskripsi") || "").trim();
    const categoryId = Number(fd.get("category_id")) || svc.category_id;
    const price = parsePrice(fd.get("harga")) || svc.price;
    const deliveryDays = parseInt(fd.get("estimasi_hari"), 10) || svc.delivery_days;
    const skills = fd.getAll("skills").filter(Boolean).join(", ");

    const existing = fd.getAll("existing_cover_images").filter(Boolean);
    const newFiles = fd.getAll("cover_image").filter((f) => f && typeof f === "object");
    const uploaded = [];
    for (const f of newFiles.slice(0, 4)) {
      const url = await fileToDataUrl(f);
      if (url && url.length < 400000) uploaded.push(url);
    }
    const allCovers = [...existing, ...uploaded];

    svc.title = title || svc.title;
    svc.description = description || svc.description;
    svc.category_id = categoryId;
    svc.price = price;
    svc.delivery_days = Math.max(1, deliveryDays);
    if (skills) svc.skills = skills;
    if (allCovers.length) svc.cover_image_url = allCovers.join("||");
    saveState(state);
    return { ok: true, id: svc.id };
  },

  async jasaDelete(id) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id) && !s.deleted_at);
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    if (Number(svc.seller_id) !== Number(me.id)) throw apiError("Bukan jasa milik kamu", { status: 403 });
    const locks = jasaLocks(state, svc.id);
    if (!locks.can_delete) throw apiError(locks.lock_reason, { status: 400 });
    svc.is_active = 0;
    svc.deleted_at = new Date().toISOString();
    saveState(state);
    return { ok: true, mode: "archive" };
  },

  async toggleJasaActive(id) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id) && !s.deleted_at);
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    if (Number(svc.seller_id) !== Number(me.id)) throw apiError("Bukan jasa milik kamu", { status: 403 });
    const locks = jasaLocks(state, svc.id);
    if (!locks.can_toggle) throw apiError(locks.lock_reason, { status: 400 });
    svc.is_active = Number(svc.is_active) === 1 ? 0 : 1;
    saveState(state);
    return { ok: true, is_active: svc.is_active, status: svc.is_active ? "ACTIVE" : "INACTIVE" };
  },

  async jasaSewa(id, body = {}) {
    const state = loadState();
    const me = requireUser(state);
    if (!isContactVerified(me) || !isKtpApproved(me)) {
      throw apiError("Verifikasi akun belum lengkap.", { status: 403, need: "ktp" });
    }
    const svc = state.services.find((s) => Number(s.id) === Number(id) && Number(s.is_active) === 1 && !s.deleted_at);
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    if (Number(svc.seller_id) === Number(me.id)) throw apiError("Tidak bisa menyewa jasa sendiri", { status: 400 });

    const existing = state.orders.find(
      (o) =>
        Number(o.service_id) === Number(svc.id) &&
        Number(o.buyer_id) === Number(me.id) &&
        ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status),
    );
    if (existing) throw apiError("Kamu masih punya pesanan aktif untuk jasa ini", { status: 400 });

    const orderId = nextId(state, "order");
    const fee = Math.round(svc.price * 0.05);
    state.orders.unshift({
      id: orderId,
      order_number: `TLG-${String(orderId).padStart(5, "0")}`,
      source: "SERVICE",
      buyer_id: me.id,
      seller_id: svc.seller_id,
      service_id: svc.id,
      job_id: null,
      application_id: null,
      title: svc.title,
      buyer_note: String(body.catatan || "").trim(),
      amount: svc.price,
      platform_fee: fee,
      seller_net_amount: svc.price,
      status: "PENDING",
      escrow: "UNPAID",
      completed_at: null,
      created_at: new Date().toISOString(),
    });

    pushNotification(state, {
      userId: svc.seller_id,
      actorId: me.id,
      type: "SERVICE_RENT_REQUEST",
      title: "Permintaan sewa jasa baru",
      message: `${fullName(me)} ingin menyewa "${svc.title}"`,
      linkUrl: `/jasa/${svc.id}/requests`,
      referenceType: "order",
      referenceId: orderId,
    });
    pushNotification(state, {
      userId: me.id,
      actorId: me.id,
      type: "ORDER_CREATED",
      title: "Pesanan terkirim",
      message: `Permintaan sewa "${svc.title}" menunggu konfirmasi penjual.`,
      linkUrl: `/orders/${orderId}`,
      referenceType: "order",
      referenceId: orderId,
    });

    saveState(state);
    return { ok: true, orderId };
  },

  async lowonganList(q = {}) {
    const state = loadState();
    const { tipe = "semua", sub = "semua", q: search = "", sort = "terbaru", city = "semua", priceRange = "semua" } = q || {};
    let items = state.jobs
      .filter((j) => j.status === "OPEN" && Number(j.is_active) !== 0)
      .map((j) => enrichJob(state, j));

    if (tipe && tipe !== "semua") items = items.filter((j) => matchesType(j, tipe));
    if (sub && sub !== "semua") items = items.filter((j) => j.category_code === sub);
    if (city && city !== "semua") {
      const c = city.toLowerCase();
      items = items.filter(
        (j) => (j.city || "").toLowerCase().includes(c) || (j.description || "").toLowerCase().includes(c),
      );
    }
    if (search && String(search).trim()) {
      const term = String(search).trim().toLowerCase();
      items = items.filter((j) =>
        [j.title, j.description, j.category_name, j.buyer_name, j.city, j.skills]
          .some((field) => String(field || "").toLowerCase().includes(term)),
      );
    }
    items = items.filter((j) => filterByPriceRange(j.budget, priceRange));

    if (sort === "budget_tinggi") {
      items.sort((a, b) => Number(b.is_urgent) - Number(a.is_urgent) || Number(b.budget) - Number(a.budget));
    } else if (sort === "budget_rendah") {
      items.sort((a, b) => Number(b.is_urgent) - Number(a.is_urgent) || Number(a.budget) - Number(b.budget));
    } else {
      items.sort((a, b) => Number(b.is_urgent) - Number(a.is_urgent) || new Date(b.created_at) - new Date(a.created_at));
    }

    return { ok: true, data: items, tipe, sub, q: search, sort, city, priceRange };
  },

  async lowonganShow(id) {
    const state = loadState();
    const me = getCurrentUser(state);
    const raw = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!raw) throw apiError("Lowongan tidak ditemukan", { status: 404 });

    const data = enrichJob(state, raw);
    const applyOpen = data.status === "OPEN" && Number(data.is_active) !== 0;
    const meta = {
      is_owner: false,
      can_apply: false,
      has_applied: false,
      chat_peers_count: 0,
      apply_open: applyOpen,
    };

    if (me) {
      meta.is_owner = Number(data.buyer_id) === Number(me.id);
      meta.has_applied = state.applications.some(
        (a) => Number(a.job_id) === Number(data.id) && Number(a.seller_id) === Number(me.id) && a.status !== "REJECTED",
      );
      meta.can_apply =
        !meta.is_owner &&
        applyOpen &&
        isContactVerified(me) &&
        isKtpApproved(me) &&
        !meta.has_applied;
      if (meta.is_owner) {
        Object.assign(meta, jobLocks(state, raw));
        const peers = new Set(
          state.chatMessages
            .filter((m) => m.room.startsWith(`lowongan-${data.id}-u-`))
            .map((m) => Number(m.room.split("-u-")[1]))
            .filter((pid) => pid && pid !== Number(me.id)),
        );
        meta.chat_peers_count = peers.size;
      }
    }

    return {
      ok: true,
      data: {
        ...data,
        skills: String(data.skills || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
        is_urgent: Number(data.is_urgent) === 1,
        is_active: Number(data.is_active) !== 0,
      },
      meta,
    };
  },

  async lowonganCreate(body = {}) {
    const state = loadState();
    const me = requireUser(state);
    if (!isContactVerified(me) || !isKtpApproved(me)) {
      throw apiError("Lengkapi verifikasi akun dulu sebelum pasang lowongan.", { status: 403, need: "ktp" });
    }
    const title = String(body.judul_lowongan || "").trim();
    const description = String(body.deskripsi || "").trim();
    const categoryId = Number(body.category_id);
    const budget = parsePrice(body.gaji);
    const errors = [];
    if (title.length < 5) errors.push("Judul lowongan minimal 5 karakter");
    if (!description) errors.push("Deskripsi pekerjaan wajib diisi");
    if (!categoryId || !getCategoryById(categoryId)) errors.push("Kategori wajib dipilih");
    if (!budget) errors.push("Anggaran wajib diisi");
    if (errors.length) throw apiError(errors[0], { status: 400, errors });

    const id = nextId(state, "job");
    state.jobs.unshift({
      id,
      buyer_id: me.id,
      category_id: categoryId,
      title,
      description,
      budget,
      deadline: body.batas_waktu || null,
      is_urgent: body.is_urgent ? 1 : 0,
      skills: Array.isArray(body.skills) ? body.skills.slice(0, 5).join(", ") : "",
      status: "OPEN",
      is_active: 1,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true, id };
  },

  async lowonganUpdate(id, body = {}) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) !== Number(me.id)) throw apiError("Bukan lowongan milik kamu", { status: 403 });
    const locks = jobLocks(state, job);
    if (!locks.can_edit) throw apiError(locks.lock_reason || "Lowongan tidak bisa diedit", { status: 400 });

    job.title = String(body.judul_lowongan || job.title).trim();
    job.description = String(body.deskripsi || job.description).trim();
    job.category_id = Number(body.category_id) || job.category_id;
    job.budget = parsePrice(body.gaji) || job.budget;
    job.deadline = body.batas_waktu || job.deadline;
    job.is_urgent = body.is_urgent ? 1 : 0;
    if (Array.isArray(body.skills)) job.skills = body.skills.slice(0, 5).join(", ");
    saveState(state);
    return { ok: true, id: job.id };
  },

  async lowonganDelete(id) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) !== Number(me.id)) throw apiError("Bukan lowongan milik kamu", { status: 403 });
    const locks = jobLocks(state, job);
    if (!locks.can_delete) throw apiError(locks.lock_reason || "Lowongan tidak bisa dihapus");
    job.status = "CANCELLED";
    job.is_active = 0;
    saveState(state);
    return { ok: true };
  },

  async lowonganClose(id) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) !== Number(me.id)) throw apiError("Bukan lowongan milik kamu", { status: 403 });

    let rejected = 0;
    for (const a of state.applications) {
      if (Number(a.job_id) === Number(job.id) && a.status === "PENDING") {
        a.status = "REJECTED";
        a.reject_kind = "JOB_CLOSED";
        a.reject_reason = "Lowongan ditutup oleh pemberi kerja.";
        rejected += 1;
      }
    }
    job.status = "CANCELLED";
    job.is_active = 0;
    saveState(state);
    return { ok: true, rejected };
  },

  async toggleLowonganActive(id) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) !== Number(me.id)) throw apiError("Bukan lowongan milik kamu", { status: 403 });
    const listed = Number(job.is_active) !== 0 && job.status === "OPEN";
    job.is_active = listed ? 0 : 1;
    if (!listed && job.status === "CLOSED") job.status = "OPEN";
    saveState(state);
    return { ok: true, status: job.status, is_active: job.is_active };
  },

  async lowonganLamar(id, fd) {
    const state = loadState();
    const me = requireUser(state);
    if (!isContactVerified(me) || !isKtpApproved(me)) {
      throw apiError("Verifikasi akun belum lengkap.", { status: 403, need: "ktp" });
    }
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) === Number(me.id)) throw apiError("Tidak bisa melamar lowongan sendiri");
    if (job.status !== "OPEN" || Number(job.is_active) === 0) {
      throw apiError("Lowongan ini sudah tidak menerima lamaran");
    }

    const proposedPrice = parsePrice(fd.get("proposed_price"));
    const coverLetter = String(fd.get("catatan") || "").trim();
    const estimatedDays = parseInt(fd.get("estimated_days"), 10) || 1;
    if (!proposedPrice) throw apiError("Penawaran harga wajib diisi");
    const minBid = Math.round(Number(job.budget || 0) * 0.5);
    const maxBid = Math.round(Number(job.budget || 0) * 1.5);
    if (job.budget && (proposedPrice < minBid || proposedPrice > maxBid)) {
      throw apiError(`Penawaran harga harus berada di antara 50%–150% anggaran (Rp ${minBid.toLocaleString("id-ID")} – Rp ${maxBid.toLocaleString("id-ID")})`);
    }
    if (Number(job.is_urgent) === 1 && estimatedDays !== 1) {
      throw apiError("Lowongan mendesak wajib diselesaikan dalam 1 hari");
    }
    if (coverLetter.length < 20) throw apiError("Cover letter minimal 20 karakter");

    const already = state.applications.some(
      (a) => Number(a.job_id) === Number(job.id) && Number(a.seller_id) === Number(me.id) && a.status !== "REJECTED",
    );
    if (already) throw apiError("Kamu sudah mengajukan lamaran untuk lowongan ini");

    const appId = nextId(state, "application");
    state.applications.unshift({
      id: appId,
      job_id: job.id,
      seller_id: me.id,
      cover_letter: coverLetter,
      proposed_price: proposedPrice,
      estimated_days: estimatedDays,
      portfolio_file_url: "",
      status: "PENDING",
      created_at: new Date().toISOString(),
    });
    pushNotification(state, {
      userId: job.buyer_id,
      actorId: me.id,
      type: "JOB_APPLICATION",
      title: "Lamaran Kerja Baru Masuk",
      message: `${fullName(me)} melamar lowongan "${job.title}".`,
      linkUrl: `/lowongan/${job.id}/lamaran`,
      referenceType: "application",
      referenceId: appId,
    });
    saveState(state);
    return { ok: true, applicationId: appId };
  },

  async jasaChat(id, withUserId) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id));
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    const isOwner = Number(svc.seller_id) === Number(me.id);
    const peerId = isOwner ? (withUserId ? Number(withUserId) : null) : Number(me.id);
    const room = peerId ? `jasa-${svc.id}-u-${peerId}` : null;
    const messages = room ? state.chatMessages.filter((m) => m.room === room) : [];
    return {
      ok: true,
      data: enrichService(state, svc),
      messages,
      isOwner,
      peerUserId: isOwner ? peerId : null,
      peers: [],
      room,
    };
  },

  async jasaChatSend(id, pesan, targetUserId) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id));
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    const isOwner = Number(svc.seller_id) === Number(me.id);
    const peerId = isOwner ? Number(targetUserId) : Number(me.id);
    const room = `jasa-${svc.id}-u-${peerId}`;
    return mockApi.chatSend(room, pesan);
  },

  async lowonganChat(id, withUserId) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    const isOwner = Number(job.buyer_id) === Number(me.id);
    const peerId = isOwner ? (withUserId ? Number(withUserId) : null) : Number(me.id);
    const room = peerId ? `lowongan-${job.id}-u-${peerId}` : null;
    const messages = room ? state.chatMessages.filter((m) => m.room === room) : [];
    return {
      ok: true,
      data: enrichJob(state, job),
      messages,
      isOwner,
      peerUserId: isOwner ? peerId : null,
      peers: [],
      room,
    };
  },

  async lowonganChatSend(id, pesan, targetUserId) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    const isOwner = Number(job.buyer_id) === Number(me.id);
    const peerId = isOwner ? Number(targetUserId) : Number(me.id);
    const room = `lowongan-${job.id}-u-${peerId}`;
    return mockApi.chatSend(room, pesan);
  },

  async chats() {
    const state = loadState();
    const me = requireUser(state);
    const uid = Number(me.id);
    const rooms = [...new Set(state.chatMessages.map((m) => m.room))];
    const threads = [];

    for (const room of rooms) {
      const ctx = roomContext(state, uid, room);
      if (!ctx) continue;
      const msgs = state.chatMessages.filter((m) => m.room === room);
      if (!msgs.length) continue;
      const last = msgs[msgs.length - 1];
      const counterpart = state.users.find((u) => Number(u.id) === Number(ctx.counterpartId));
      const rel = relationForRoom(state, ctx.info);
      const lastRead = Number(state.chatReads[`${uid}:${room}`] || 0);
      threads.push({
        room,
        listingKind: ctx.info.listingKind,
        listingType: ctx.info.listingType,
        listingId: ctx.info.listingId,
        listingTitle: ctx.listingTitle,
        listingPath: ctx.listingPath,
        isOwner: ctx.isOwner,
        counterpartId: ctx.counterpartId,
        counterpartName: fullName(counterpart),
        counterpartAvatar: counterpart?.profilepic_url || null,
        last_message: last.pesan,
        last_at: last.created_at,
        last_sender_id: Number(last.sender_id),
        unread: Number(last.sender_id) !== uid && last.id > lastRead,
        relationKind: rel.kind,
        relationStatus: rel.status,
        relationLabel: rel.label,
      });
    }

    threads.sort((a, b) => new Date(b.last_at) - new Date(a.last_at));
    return { ok: true, threads };
  },

  async chatThread(room) {
    const state = loadState();
    const me = requireUser(state);
    const ctx = roomContext(state, me.id, room);
    if (!ctx) throw apiError("Percakapan tidak ditemukan", { status: 404 });
    const messages = state.chatMessages.filter((m) => m.room === room);
    const lastId = messages.length ? messages[messages.length - 1].id : 0;
    state.chatReads[`${me.id}:${room}`] = lastId;
    saveState(state);
    const counterpart = state.users.find((u) => Number(u.id) === Number(ctx.counterpartId));
    const rel = relationForRoom(state, ctx.info);
    return {
      ok: true,
      room,
      messages,
      isOwner: ctx.isOwner,
      listingKind: ctx.info.listingKind,
      listingType: ctx.info.listingType,
      listingId: ctx.info.listingId,
      listingTitle: ctx.listingTitle,
      listingPath: ctx.listingPath,
      counterpartId: ctx.counterpartId,
      counterpartName: fullName(counterpart),
      counterpartAvatar: counterpart?.profilepic_url || null,
      relationKind: rel.kind,
      relationStatus: rel.status,
      relationLabel: rel.label,
    };
  },

  async chatSend(room, pesan) {
    const state = loadState();
    const me = requireUser(state);
    const text = String(pesan || "").trim();
    if (!text) throw apiError("Pesan tidak boleh kosong");
    const ctx = roomContext(state, me.id, room);
    if (!ctx) throw apiError("Percakapan tidak ditemukan", { status: 404 });
    const msgId = nextId(state, "chat");
    state.chatMessages.push({
      id: msgId,
      room,
      sender_id: me.id,
      pesan: text,
      created_at: new Date().toISOString(),
    });
    state.chatReads[`${me.id}:${room}`] = msgId;
    if (ctx.counterpartId && Number(ctx.counterpartId) !== Number(me.id)) {
      pushNotification(state, {
        userId: ctx.counterpartId,
        actorId: me.id,
        type: "CHAT_MESSAGE",
        title: `Pesan baru · ${ctx.listingTitle}`,
        message: text.slice(0, 120),
        linkUrl: `/chat?room=${encodeURIComponent(room)}`,
        referenceType: "chat",
        referenceId: ctx.info.listingId,
      });
    }
    saveState(state);
    const messages = state.chatMessages.filter((m) => m.room === room);
    return { ok: true, messages, room };
  },

  async chatRead(room) {
    const state = loadState();
    const me = requireUser(state);
    const messages = state.chatMessages.filter((m) => m.room === room);
    const lastId = messages.length ? messages[messages.length - 1].id : 0;
    state.chatReads[`${me.id}:${room}`] = lastId;
    saveState(state);
    return { ok: true, room, last_read_id: lastId };
  },

  async dashboard() {
    const state = loadState();
    const me = requireUser(state);
    const uid = Number(me.id);

    const ordersAsBuyer = state.orders
      .filter((o) => Number(o.buyer_id) === uid)
      .map((o) => enrichOrder(state, o));
    const ordersAsSeller = state.orders
      .filter((o) => Number(o.seller_id) === uid)
      .map((o) => enrichOrder(state, o));
    const applicationsSent = state.applications
      .filter((a) => Number(a.seller_id) === uid)
      .map((a) => enrichApplication(state, a));
    const myJobIds = new Set(state.jobs.filter((j) => Number(j.buyer_id) === uid).map((j) => Number(j.id)));
    const applicationsIncoming = state.applications
      .filter((a) => myJobIds.has(Number(a.job_id)))
      .map((a) => enrichApplication(state, a));

    const myServices = state.services
      .filter((s) => Number(s.seller_id) === uid && !s.deleted_at)
      .map((s) => {
        const enriched = enrichService(state, s);
        const locks = jasaLocks(state, s.id);
        const incoming = ordersAsSeller.filter((o) => Number(o.service_id) === Number(s.id));
        const peers = new Set(
          state.chatMessages
            .filter((m) => m.room.startsWith(`jasa-${s.id}-u-`))
            .map((m) => Number(m.room.split("-u-")[1]))
            .filter((p) => p && p !== uid),
        );
        return {
          ...enriched,
          pending_requests_count: incoming.filter((o) => o.status === "PENDING").length,
          active_orders_count: incoming.filter((o) => ["PENDING", "ACCEPTED", "IN_PROGRESS", "DISPUTED"].includes(o.status)).length,
          chat_peers_count: peers.size,
          ...locks,
        };
      });

    const myJobs = state.jobs
      .filter((j) => Number(j.buyer_id) === uid)
      .map((j) => {
        const enriched = enrichJob(state, j);
        const locks = jobLocks(state, j);
        const peers = new Set(
          state.chatMessages
            .filter((m) => m.room.startsWith(`lowongan-${j.id}-u-`))
            .map((m) => Number(m.room.split("-u-")[1]))
            .filter((p) => p && p !== uid),
        );
        return { ...enriched, chat_peers_count: peers.size, ...locks };
      });

    const recentPayouts = state.payouts
      .filter((p) => Number(p.seller_id) === uid)
      .map((p) => {
        const ord = state.orders.find((o) => Number(o.id) === Number(p.order_id));
        return { ...p, order_number: ord?.order_number || "", order_title: ord?.title || "" };
      });
    const withdrawals = state.withdrawals.filter((w) => Number(w.user_id) === uid);

    const totalReceived = recentPayouts.reduce((s, p) => s + Number(p.amount || 0), 0);
    const heldOrders = ordersAsSeller.filter((o) => o.escrow === "HELD");
    const unpaidOrders = ordersAsSeller.filter((o) => o.status === "ACCEPTED" && o.escrow === "UNPAID");
    const totalSpent = ordersAsBuyer
      .filter((o) => o.status !== "CANCELLED" && o.status !== "REJECTED" && (o.escrow === "HELD" || o.escrow === "RELEASED" || o.status === "COMPLETED"))
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const pendingWithdrawalTotal = withdrawals
      .filter((w) => w.status === "PENDING")
      .reduce((s, w) => s + Number(w.amount || 0), 0);

    const fromBuyerRefunds = ordersAsBuyer
      .filter((o) => o.escrow === "REFUNDED")
      .reduce((s, o) => s + Number(o.amount || 0) + Number(o.platform_fee || 0), 0);

    return {
      ok: true,
      ordersAsBuyer,
      ordersAsSeller,
      applicationsSent,
      applicationsIncoming,
      myJobs,
      myServices,
      earnings: {
        totalReceived,
        payoutCount: recentPayouts.length,
        pendingHeld: heldOrders.reduce((s, o) => s + Number(o.seller_net_amount || 0), 0),
        pendingHeldCount: heldOrders.length,
        awaitingPayment: unpaidOrders.reduce((s, o) => s + Number(o.seller_net_amount || 0), 0),
        awaitingPaymentCount: unpaidOrders.length,
        availableBalance: Number(me.wallet_balance || 0),
        sellerEarningsAvailable: Math.max(0, Number(me.wallet_balance || 0) - fromBuyerRefunds),
        fromSellerPayouts: totalReceived,
        fromBuyerRefunds,
        totalSpent,
        pendingWithdrawalTotal,
        bankMasked: me.bank_account_number ? `****${String(me.bank_account_number).slice(-4)}` : null,
      },
      orderTimeouts: { pendingAcceptHours: 24, unpaidPayHours: 24 },
      recentPayouts,
      withdrawals,
    };
  },

  async notifikasi() {
    const state = loadState();
    const me = requireUser(state);
    const notifications = state.notifications
      .filter((n) => Number(n.user_id) === Number(me.id))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { ok: true, notifications };
  },

  async notifikasiBaca(id) {
    const state = loadState();
    const me = requireUser(state);
    const notif = state.notifications.find(
      (n) => Number(n.id) === Number(id) && Number(n.user_id) === Number(me.id),
    );
    if (!notif) throw apiError("Notifikasi tidak ditemukan", { status: 404 });
    notif.is_read = 1;
    saveState(state);
    return { ok: true, link_url: notif.link_url };
  },

  async notifikasiBacaSemua() {
    const state = loadState();
    const me = requireUser(state);
    for (const n of state.notifications) {
      if (Number(n.user_id) === Number(me.id)) n.is_read = 1;
    }
    saveState(state);
    return { ok: true };
  },

  async orderShow(id) {
    const state = loadState();
    const me = requireUser(state);
    const raw = state.orders.find((o) => Number(o.id) === Number(id));
    if (!raw) throw apiError("Pesanan tidak ditemukan", { status: 404 });

    const isBuyer = Number(raw.buyer_id) === Number(me.id);
    const isSeller = Number(raw.seller_id) === Number(me.id);
    const isAdmin = me.role === "ADMIN";
    if (!isBuyer && !isSeller && !isAdmin) throw apiError("Tidak boleh akses pesanan ini", { status: 403 });

    const order = enrichOrder(state, raw);
    const payments = state.payments.filter((p) => Number(p.order_id) === Number(order.id));
    const submissions = state.workSubmissions
      .filter((s) => Number(s.order_id) === Number(order.id))
      .sort((a, b) => b.revision_number - a.revision_number);
    const pendingSubmission = submissions.find((s) => s.status === "SUBMITTED") || null;
    const payout = state.payouts.find((p) => Number(p.order_id) === Number(order.id)) || null;
    const reviews = state.reviews
      .filter((r) => Number(r.order_id) === Number(order.id))
      .map((r) => {
        const rev = state.users.find((u) => Number(u.id) === Number(r.reviewer_id));
        return { ...r, reviewer_name: fullName(rev) };
      });
    const sellerStats = userReviewStats(state, order.seller_id);
    const sellerPortfolios = state.portfolios.filter((p) => Number(p.user_id) === Number(order.seller_id));
    const app = order.application_id
      ? state.applications.find((a) => Number(a.id) === Number(order.application_id))
      : null;

    const revisionCount = submissions.length;
    const maxRevisions = 3;
    const canSubmitWork = isSeller && order.status === "IN_PROGRESS" && order.escrow === "HELD" && !pendingSubmission && revisionCount < maxRevisions;
    const canPay = isBuyer && order.status === "ACCEPTED" && order.escrow === "UNPAID";
    const canCancel = isBuyer && (order.status === "PENDING" || (order.status === "ACCEPTED" && order.escrow === "UNPAID"));
    const canDispute = (isBuyer || isSeller) && order.status === "IN_PROGRESS" && order.escrow === "HELD";
    const hasReviewed = reviews.some((r) => Number(r.reviewer_id) === Number(me.id));

    return {
      ok: true,
      order,
      hired: {
        id: order.seller_id,
        name: order.seller_name,
        avatar: order.seller_avatar,
        city: order.seller_city,
        province: order.seller_province,
        bio: order.seller_bio,
        verified: order.seller_ktp_status === "APPROVED",
        rating: sellerStats.avg_rating,
        review_count: sellerStats.total,
        cover_letter: app?.cover_letter || "",
        proposed_price: app?.proposed_price ?? null,
        estimated_days: app?.estimated_days ?? null,
        portfolio_file_url: app?.portfolio_file_url || "",
        applied_at: app?.created_at || null,
        portfolios: sellerPortfolios.slice(0, 6),
      },
      isBuyer,
      isSeller,
      payments,
      submissions,
      pendingSubmission,
      payout,
      reviews,
      canSubmitWork,
      canPay,
      canCancel,
      canDispute,
      revisionsExhausted: isBuyer && order.status === "IN_PROGRESS" && revisionCount >= maxRevisions,
      maxRevisions,
      revisionCount,
      hasReviewed,
      totalAmount: order.total_amount,
      paymentMethods: PAYMENT_METHODS,
      gatewayFrontendUrl: "",
      orderTimeouts: { pendingAcceptHours: 24, unpaidPayHours: 24 },
    };
  },

  async orderAccept(id) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.seller_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (order.status !== "PENDING") throw apiError("Status sudah diproses");
    order.status = "ACCEPTED";
    pushNotification(state, {
      userId: order.buyer_id,
      actorId: me.id,
      type: "ORDER_ACCEPTED",
      title: "Permintaan sewa diterima",
      message: `${fullName(me)} menerima permintaan "${order.title}". Silakan lanjutkan pembayaran escrow.`,
      linkUrl: `/orders/${order.id}`,
      referenceType: "order",
      referenceId: order.id,
    });
    saveState(state);
    return { ok: true };
  },

  async orderReject(id, reason) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.seller_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (order.status !== "PENDING") throw apiError("Status sudah diproses");
    if (String(reason || "").trim().length < 5) throw apiError("Alasan penolakan minimal 5 karakter");
    order.status = "REJECTED";
    order.cancel_reason = String(reason).trim();
    pushNotification(state, {
      userId: order.buyer_id,
      actorId: me.id,
      type: "ORDER_REJECTED",
      title: "Pesanan ditolak penjual",
      message: `${fullName(me)} menolak "${order.title}": ${order.cancel_reason}`,
      linkUrl: `/orders/${order.id}`,
      referenceType: "order",
      referenceId: order.id,
    });
    saveState(state);
    return { ok: true };
  },

  async orderCancel(id, reason) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.buyer_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    const canCancel = order.status === "PENDING" || (order.status === "ACCEPTED" && order.escrow === "UNPAID");
    if (!canCancel) throw apiError("Pesanan yang sudah dibayar tidak bisa dibatalkan langsung");

    order.status = "CANCELLED";
    order.cancel_reason = String(reason || "Dibatalkan oleh pembeli").trim();

    for (const p of state.payments) {
      if (Number(p.order_id) === Number(order.id) && p.status === "PENDING") {
        p.status = "EXPIRED";
      }
    }
    for (const tx of state.gatewayTransactions) {
      if (Number(tx.order_id) === Number(order.id) && tx.status === "PENDING") {
        tx.status = "EXPIRED";
      }
    }
    if (order.source === "JOB" && order.job_id) {
      const job = state.jobs.find((j) => Number(j.id) === Number(order.job_id));
      if (job && ["FILLED", "CLOSED", "OPEN"].includes(job.status)) {
        job.status = "OPEN";
        job.is_active = 1;
      }
      if (order.application_id) {
        const app = state.applications.find((a) => Number(a.id) === Number(order.application_id));
        if (app && app.status === "ACCEPTED") {
          app.status = "REJECTED";
          app.reject_kind = "AUTO_EXPIRED";
          app.reject_reason = "Pembeli membatalkan pesanan sebelum membayar.";
        }
      }
    }

    saveState(state);
    return { ok: true };
  },

  async paymentInfo(id) {
    const state = loadState();
    const me = requireUser(state);
    const raw = state.orders.find((o) => Number(o.id) === Number(id));
    if (!raw || Number(raw.buyer_id) !== Number(me.id)) throw apiError("Pesanan tidak ditemukan", { status: 404 });
    if (raw.status !== "ACCEPTED" || raw.escrow !== "UNPAID") {
      throw apiError("Pesanan ini tidak sedang menunggu pembayaran");
    }
    const pendingPayment = state.payments.find(
      (p) => Number(p.order_id) === Number(raw.id) && p.status === "PENDING" && p.gateway_transaction_code,
    );
    if (pendingPayment) {
      const tx = state.gatewayTransactions.find(
        (t) => t.transaction_code === pendingPayment.gateway_transaction_code && t.status === "PENDING",
      );
      if (tx) {
        return { ok: true, redirectUrl: `/gateway/pay/${tx.transaction_code}` };
      }
    }
    return { ok: true, order: enrichOrder(state, raw), methods: PAYMENT_METHODS };
  },

  async paymentProcess(id, method = "qris") {
    const state = loadState();
    const me = requireUser(state);
    const raw = state.orders.find((o) => Number(o.id) === Number(id));
    if (!raw || Number(raw.buyer_id) !== Number(me.id)) throw apiError("Pesanan tidak ditemukan", { status: 404 });
    if (raw.status !== "ACCEPTED" || raw.escrow !== "UNPAID") {
      throw apiError("Pesanan ini tidak sedang menunggu pembayaran");
    }
    if (!PAYMENT_METHODS[method]) throw apiError("Metode pembayaran tidak valid");

    const existingPending = state.payments.find(
      (p) => Number(p.order_id) === Number(raw.id) && p.status === "PENDING" && p.gateway_transaction_code,
    );
    if (existingPending) {
      const existingTx = state.gatewayTransactions.find(
        (t) => t.transaction_code === existingPending.gateway_transaction_code && t.status === "PENDING",
      );
      if (existingTx) {
        return { ok: true, redirectUrl: `/gateway/pay/${existingTx.transaction_code}`, transactionCode: existingTx.transaction_code };
      }
    }

    const total = Number(raw.amount) + Number(raw.platform_fee);
    const txId = nextId(state, "gatewayTx");
    const code = `PG-${raw.order_number}-${txId}`;
    state.gatewayTransactions.unshift({
      id: txId,
      transaction_code: code,
      order_id: raw.id,
      merchant_name: "Tolongin Escrow Safe Pay",
      amount: total,
      payment_method: method,
      description: `Pembayaran pesanan #${raw.order_number} — ${raw.title}`,
      status: "PENDING",
      return_url: `/orders/${raw.id}?ok=1`,
      created_at: new Date().toISOString(),
    });
    state.payments.unshift({
      id: nextId(state, "payment"),
      order_id: raw.id,
      buyer_id: me.id,
      amount: total,
      platform_fee: raw.platform_fee,
      gateway: "INTERNAL_PG",
      payment_method: method,
      gateway_transaction_code: code,
      status: "PENDING",
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true, redirectUrl: `/gateway/pay/${code}`, transactionCode: code };
  },

  async paymentCheck(id) {
    const state = loadState();
    const raw = state.orders.find((o) => Number(o.id) === Number(id));
    return { ok: true, paid: raw?.escrow === "HELD" || raw?.escrow === "RELEASED" };
  },

  async submitWork(id, fd) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.seller_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (order.status !== "IN_PROGRESS" || order.escrow !== "HELD") {
      throw apiError("Pesanan tidak dalam tahap pengerjaan");
    }
    const prev = state.workSubmissions.filter((s) => Number(s.order_id) === Number(order.id));
    if (prev.some((s) => s.status === "SUBMITTED")) {
      throw apiError("Masih ada pengiriman bukti yang sedang ditinjau pembeli");
    }
    if (prev.length >= 3) {
      throw apiError("Batas pengiriman bukti pengerjaan (3x) sudah tercapai");
    }
    const proofFiles = fd.getAll("proof_files").filter((f) => f && typeof f === "object");
    const files = [];
    for (const f of proofFiles.slice(0, 3)) {
      const url = await fileToDataUrl(f);
      files.push({
        id: Math.floor(Math.random() * 100000),
        file_name: f.name || "bukti-pekerjaan",
        file_path: url,
        file_type: f.type || "image/png",
        file_size: f.size || 0,
      });
    }
    state.workSubmissions.push({
      id: nextId(state, "submission"),
      order_id: order.id,
      seller_id: me.id,
      note: String(fd.get("note") || "Hasil pekerjaan telah selesai.").trim(),
      revision_number: prev.length + 1,
      status: "SUBMITTED",
      files,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true };
  },

  async approveWork(id, reviewNote) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.buyer_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (order.status === "COMPLETED" && order.escrow === "RELEASED") {
      return { ok: true, already: true };
    }
    if (order.status !== "IN_PROGRESS" || order.escrow !== "HELD") {
      throw apiError("Status pesanan tidak valid untuk persetujuan");
    }
    const latest = state.workSubmissions.find((s) => Number(s.order_id) === Number(order.id) && s.status === "SUBMITTED");
    if (!latest) throw apiError("Belum ada bukti pekerjaan yang perlu disetujui");

    latest.status = "APPROVED";
    latest.review_note = reviewNote || "";
    order.status = "COMPLETED";
    order.escrow = "RELEASED";
    order.completed_at = new Date().toISOString();
    const payoutAmount = Number(order.seller_net_amount || order.amount || 0);
    const seller = state.users.find((u) => Number(u.id) === Number(order.seller_id));
    if (seller) seller.wallet_balance = Number(seller.wallet_balance || 0) + payoutAmount;
    state.payouts.unshift({
      id: nextId(state, "payout"),
      order_id: order.id,
      seller_id: order.seller_id,
      amount: payoutAmount,
      gateway: "MOCK_TRANSFER",
      gateway_id: `PAYOUT-${order.id}`,
      status: "PAID",
      paid_at: order.completed_at,
      created_at: order.completed_at,
    });
    pushNotification(state, {
      userId: order.seller_id,
      actorId: me.id,
      type: "ORDER_COMPLETED",
      title: "Pesanan selesai — dana masuk",
      message: `Rp ${payoutAmount.toLocaleString("id-ID")} sudah masuk ke saldo kamu.`,
      linkUrl: "/dashboard#pendapatan",
      referenceType: "order",
      referenceId: order.id,
    });
    saveState(state);
    return { ok: true };
  },

  async requestRevision(id, reviewNote) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order || Number(order.buyer_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (order.status !== "IN_PROGRESS" || order.escrow !== "HELD") {
      throw apiError("Status pesanan tidak valid");
    }
    const allSubs = state.workSubmissions.filter((s) => Number(s.order_id) === Number(order.id));
    const latest = allSubs.find((s) => s.status === "SUBMITTED");
    if (!latest) throw apiError("Belum ada bukti yang perlu direvisi");
    if (allSubs.length >= 3) {
      throw apiError("Batas revisi (3x) sudah tercapai. Setujui hasil kerja atau ajukan sengketa.");
    }
    latest.status = "REVISION_REQUESTED";
    latest.review_note = String(reviewNote || "Mohon disesuaikan kembali.");
    saveState(state);
    return { ok: true };
  },

  async submitReview(id, body = {}) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order) throw apiError("Pesanan tidak ditemukan", { status: 404 });
    const isBuyer = Number(order.buyer_id) === Number(me.id);
    const isSeller = Number(order.seller_id) === Number(me.id);
    if (!isBuyer && !isSeller) throw apiError("Tidak boleh mengakses pesanan ini", { status: 403 });
    if (order.status !== "COMPLETED") throw apiError("Ulasan hanya bisa dikirim setelah pesanan selesai");
    const comment = String(body.comment || "").trim();
    if (!comment) throw apiError("Komentar ulasan wajib diisi");
    const dup = state.reviews.some(
      (r) => Number(r.order_id) === Number(order.id) && Number(r.reviewer_id) === Number(me.id),
    );
    if (dup) throw apiError("Kamu sudah memberikan ulasan untuk pesanan ini");

    const revieweeId = isBuyer ? order.seller_id : order.buyer_id;
    state.reviews.unshift({
      id: nextId(state, "review"),
      order_id: order.id,
      reviewer_id: me.id,
      reviewee_id: revieweeId,
      rating: Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5))),
      comment,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true };
  },

  async applicationAccept(id) {
    const state = loadState();
    const me = requireUser(state);
    const app = state.applications.find((a) => Number(a.id) === Number(id));
    if (!app) throw apiError("Lamaran tidak ditemukan", { status: 404 });
    const job = state.jobs.find((j) => Number(j.id) === Number(app.job_id));
    if (!job || Number(job.buyer_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    if (app.status !== "PENDING" || job.status !== "OPEN") {
      throw apiError("Lamaran atau lowongan sudah diproses");
    }

    app.status = "ACCEPTED";
    job.status = "FILLED";
    for (const other of state.applications) {
      if (Number(other.job_id) === Number(job.id) && Number(other.id) !== Number(app.id) && other.status === "PENDING") {
        other.status = "REJECTED";
        other.reject_kind = "AUTO_FILLED";
        other.reject_reason = "Klien sudah memilih pelamar lain.";
      }
    }

    const orderId = nextId(state, "order");
    const fee = Math.round(app.proposed_price * 0.05);
    state.orders.unshift({
      id: orderId,
      order_number: `TLG-${String(orderId).padStart(5, "0")}`,
      source: "JOB",
      buyer_id: job.buyer_id,
      seller_id: app.seller_id,
      service_id: null,
      job_id: job.id,
      application_id: app.id,
      title: job.title,
      buyer_note: app.cover_letter,
      amount: app.proposed_price,
      platform_fee: fee,
      seller_net_amount: app.proposed_price,
      status: "ACCEPTED",
      escrow: "UNPAID",
      completed_at: null,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true, orderId };
  },

  async applicationReject(id, body = {}) {
    const state = loadState();
    const me = requireUser(state);
    const app = state.applications.find((a) => Number(a.id) === Number(id));
    if (!app) throw apiError("Lamaran tidak ditemukan", { status: 404 });
    const job = state.jobs.find((j) => Number(j.id) === Number(app.job_id));
    if (!job || Number(job.buyer_id) !== Number(me.id)) throw apiError("Tidak boleh akses", { status: 403 });
    app.status = "REJECTED";
    app.reject_kind = "MANUAL";
    app.reject_reason = String(body.reason || "Belum sesuai kriteria.").trim();
    saveState(state);
    return { ok: true };
  },

  async getServiceRequests(id) {
    const state = loadState();
    const me = requireUser(state);
    const svc = state.services.find((s) => Number(s.id) === Number(id) && !s.deleted_at);
    if (!svc) throw apiError("Jasa tidak ditemukan", { status: 404 });
    if (Number(svc.seller_id) !== Number(me.id)) throw apiError("Hanya pemilik jasa yang bisa melihat permintaan sewa", { status: 403 });
    const requests = state.orders
      .filter((o) => Number(o.service_id) === Number(svc.id))
      .map((o) => enrichOrder(state, o));
    return {
      ok: true,
      service: { id: svc.id, title: svc.title, price: svc.price, is_active: !!svc.is_active, status: svc.is_active ? "ACTIVE" : "INACTIVE" },
      data: requests,
      counts: {
        pending: requests.filter((r) => r.status === "PENDING").length,
        process: requests.filter((r) => ["ACCEPTED", "IN_PROGRESS", "DISPUTED", "COMPLETED"].includes(r.status)).length,
        rejected: requests.filter((r) => r.status === "REJECTED" || r.status === "CANCELLED").length,
        all: requests.length,
      },
    };
  },

  async getJobApplications(id) {
    const state = loadState();
    const me = requireUser(state);
    const job = state.jobs.find((j) => Number(j.id) === Number(id));
    if (!job) throw apiError("Lowongan tidak ditemukan", { status: 404 });
    if (Number(job.buyer_id) !== Number(me.id)) throw apiError("Hanya pemilik lowongan yang bisa melihat lamaran", { status: 403 });
    const data = state.applications
      .filter((a) => Number(a.job_id) === Number(job.id))
      .map((a) => {
        const enriched = enrichApplication(state, a);
        const portfolios = state.portfolios
          .filter((p) => Number(p.user_id) === Number(a.seller_id))
          .map((p) => {
            const cat = getCategoryById(p.category_id);
            return { ...p, category_name: cat?.name || "" };
          });
        return { ...enriched, portfolios };
      });
    return {
      ok: true,
      data,
      summary: {
        total: data.length,
        pending: data.filter((a) => a.status === "PENDING").length,
        accepted: data.filter((a) => a.status === "ACCEPTED").length,
        rejected: data.filter((a) => a.status === "REJECTED").length,
      },
    };
  },

  async verifyHub() {
    const state = loadState();
    const u = requireUser(state);
    const emailDone = !!u.email_verified_at;
    const phoneDone = !!u.phone_verified_at;
    const ktpStatus = u.ktp_status || "NOT_SUBMITTED";
    const bankStatus = u.bank_status || (u.bank_verified_at ? "APPROVED" : "NOT_SUBMITTED");
    let nextStep = "done";
    if (!emailDone) nextStep = "email";
    else if (!phoneDone) nextStep = "phone";
    else if (ktpStatus !== "APPROVED") nextStep = "ktp";
    else if (!isBankVerified(u)) nextStep = "bank";

    return {
      ok: true,
      user: buildSessionUser(u),
      steps: {
        email: { done: emailDone, status: emailDone ? "VERIFIED" : "PENDING" },
        phone: { done: phoneDone, status: phoneDone ? "VERIFIED" : emailDone ? "PENDING" : "LOCKED" },
        ktp: {
          status: ktpStatus,
          done: ktpStatus === "APPROVED",
          rejectedReason: u.ktp_rejected_reason || null,
          canSubmit: emailDone && phoneDone && (ktpStatus === "NOT_SUBMITTED" || ktpStatus === "REJECTED"),
          pending: ktpStatus === "PENDING",
        },
        bank: {
          done: isBankVerified(u),
          status: bankStatus,
          bank_name: u.bank_name || "",
          bank_account_number: u.bank_account_number || "",
          bank_account_holder: u.bank_account_holder || "",
          rejectedReason: u.bank_rejected_reason || null,
          canSubmit: emailDone && phoneDone && ktpStatus === "APPROVED" && (bankStatus === "NOT_SUBMITTED" || bankStatus === "REJECTED"),
          pending: bankStatus === "PENDING",
        },
      },
      level1: isContactVerified(u),
      level2: isKtpApproved(u),
      level3: isBankVerified(u),
      nextStep,
    };
  },

  async verifyEmailStatus() {
    const state = loadState();
    const u = requireUser(state);
    return { ok: true, verified: !!u.email_verified_at, email: u.email, mockOtp: state.otps[`email:${u.id}`] || "" };
  },

  async sendEmailOtp() {
    const state = loadState();
    const u = requireUser(state);
    const otp = "123456";
    state.otps[`email:${u.id}`] = otp;
    saveState(state);
    return { ok: true, mockOtp: otp };
  },

  async confirmEmailOtp(otp) {
    const state = loadState();
    const u = requireUser(state);
    const expected = state.otps[`email:${u.id}`] || "123456";
    if (String(otp || "").trim() !== expected) throw apiError("Kode OTP tidak sesuai (gunakan: " + expected + ")");
    u.email_verified_at = new Date().toISOString();
    delete state.otps[`email:${u.id}`];
    saveState(state);
    return { ok: true };
  },

  async verifyPhoneStatus() {
    const state = loadState();
    const u = requireUser(state);
    return {
      ok: true,
      verified: !!u.phone_verified_at,
      emailVerified: !!u.email_verified_at,
      phone: u.phone,
      mockOtp: state.otps[`phone:${u.id}`] || "",
    };
  },

  async sendPhoneOtp() {
    const state = loadState();
    const u = requireUser(state);
    const otp = "654321";
    state.otps[`phone:${u.id}`] = otp;
    saveState(state);
    return { ok: true, mockOtp: otp };
  },

  async confirmPhoneOtp(otp) {
    const state = loadState();
    const u = requireUser(state);
    const expected = state.otps[`phone:${u.id}`] || "654321";
    if (String(otp || "").trim() !== expected) throw apiError("Kode OTP tidak sesuai (gunakan: " + expected + ")");
    u.phone_verified_at = new Date().toISOString();
    delete state.otps[`phone:${u.id}`];
    saveState(state);
    return { ok: true };
  },

  async submitKtp(fd) {
    const state = loadState();
    const u = requireUser(state);
    u.ktp_number = String(fd.get("ktp_number") || "3174010101990001").trim();
    u.ktp_name = String(fd.get("ktp_name") || fullName(u)).trim();
    u.ktp_birthplace = String(fd.get("ktp_birthplace") || "").trim();
    u.ktp_birthdate = String(fd.get("ktp_birthdate") || "").trim();
    u.ktp_gender = String(fd.get("ktp_gender") || "LAKI-LAKI");
    u.ktp_address = String(fd.get("ktp_address") || "").trim();
    // Di mode demo, langsung disetujui agar pengunjung bisa langsung mencoba alur penuh
    u.ktp_status = "APPROVED";
    u.ktp_submitted_at = new Date().toISOString();
    u.ktp_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true };
  },

  async submitBank(body = {}) {
    const state = loadState();
    const u = requireUser(state);
    u.bank_name = String(body.bank_name || "").trim();
    u.bank_account_number = String(body.bank_account_number || "").trim();
    u.bank_account_holder = String(body.bank_account_holder || "").trim();
    u.bank_status = "APPROVED";
    u.bank_submitted_at = new Date().toISOString();
    u.bank_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true };
  },

  async profileShow(id) {
    const state = loadState();
    const me = getCurrentUser(state);
    const target = state.users.find((u) => Number(u.id) === Number(id));
    if (!target) throw apiError("Profil tidak ditemukan", { status: 404 });

    const isOwner = !!(me && Number(me.id) === Number(target.id));
    const isAdmin = !!(me && me.role === "ADMIN");
    const privateView = isOwner || isAdmin;

    const allServices = state.services
      .filter((s) => Number(s.seller_id) === Number(target.id) && !s.deleted_at)
      .map((s) => enrichService(state, s));
    const publicServices = allServices.filter((s) => Number(s.is_active) === 1);

    const allJobs = state.jobs
      .filter((j) => Number(j.buyer_id) === Number(target.id))
      .map((j) => enrichJob(state, j));
    const publicJobs = allJobs.filter((j) => (j.status === "OPEN" && Number(j.is_active) !== 0) || j.status === "FILLED");

    const doneAsSeller = state.orders
      .filter((o) => Number(o.seller_id) === Number(target.id) && o.status === "COMPLETED")
      .map((o) => enrichOrder(state, o));
    const doneAsBuyer = privateView
      ? state.orders
          .filter((o) => Number(o.buyer_id) === Number(target.id) && o.status === "COMPLETED")
          .map((o) => enrichOrder(state, o))
      : [];

    const ratingStats = userReviewStats(state, target.id);
    const reviews = state.reviews
      .filter((r) => Number(r.reviewee_id) === Number(target.id))
      .map((r) => {
        const rev = state.users.find((u) => Number(u.id) === Number(r.reviewer_id));
        const ord = state.orders.find((o) => Number(o.id) === Number(r.order_id));
        return {
          id: r.id,
          rating: r.rating,
          comment: r.comment,
          created_at: r.created_at,
          reviewer_id: r.reviewer_id,
          reviewer_name: fullName(rev),
          order_title: ord?.title || "",
          order_source: ord?.source || "SERVICE",
          order_seller_id: ord?.seller_id || target.id,
          order_buyer_id: ord?.buyer_id || r.reviewer_id,
        };
      });

    const portfolios = state.portfolios
      .filter((p) => Number(p.user_id) === Number(target.id))
      .map((p) => {
        const cat = getCategoryById(p.category_id);
        const parent = getParentCategory(cat);
        return {
          ...p,
          category_name: cat?.name || "",
          category_code: cat?.url_code || "",
          parent_name: parent?.name || "",
          parent_type: parent?.type || "",
          parent_code: parent?.url_code || "",
        };
      });

    const profileUser = {
      id: target.id,
      first_name: target.first_name,
      last_name: target.last_name,
      name: fullName(target),
      bio: target.bio || "",
      city: target.city || "",
      province: target.province || "",
      profilepic_url: target.profilepic_url || "",
      created_at: target.created_at,
      member_since: target.created_at,
      identity_verified: target.ktp_status === "APPROVED",
      ...(privateView
        ? {
            email: target.email,
            phone: target.phone,
            email_verified_at: target.email_verified_at,
            phone_verified_at: target.phone_verified_at,
            ktp_status: target.ktp_status,
            ktp_number: target.ktp_number,
            bank_status: target.bank_status,
            bank_name: target.bank_name,
            bank_account_number: target.bank_account_number,
            bank_account_holder: target.bank_account_holder,
          }
        : {}),
    };

    return {
      ok: true,
      user: profileUser,
      is_own: isOwner,
      stats: {
        jasa: publicServices.length,
        lowongan: publicJobs.filter((j) => j.status === "OPEN").length,
        completed: doneAsSeller.length,
        rating: ratingStats.avg_rating,
        rating_count: ratingStats.total,
        portfolio: portfolios.length,
      },
      ratingStats,
      reviews,
      services: privateView ? allServices : publicServices,
      jobs: privateView ? allJobs : publicJobs,
      workHistory: doneAsSeller.map((o) => ({
        id: o.id,
        title: o.title,
        source: o.source,
        completed_at: o.completed_at,
        ...(privateView ? { amount: o.amount, counterpart: o.buyer_name } : {}),
      })),
      hireHistory: doneAsBuyer.map((o) => ({
        id: o.id,
        title: o.title,
        source: o.source,
        completed_at: o.completed_at,
        amount: o.amount,
        counterpart: o.seller_name,
      })),
      portfolios,
    };
  },

  async profileUpdate(fd) {
    const state = loadState();
    const me = requireUser(state);
    const fn = fd.get("first_name");
    const ln = fd.get("last_name");
    const bio = fd.get("bio");
    const city = fd.get("city");
    const province = fd.get("province");
    const file = fd.get("profilepic");
    if (fn) me.first_name = capitalize(fn);
    if (ln) me.last_name = capitalize(ln);
    if (bio != null) me.bio = String(bio).trim().slice(0, 180);
    if (city != null) me.city = String(city).trim();
    if (province != null) me.province = String(province).trim();
    if (fd.get("remove_photo") === "true") me.profilepic_url = "";
    if (file && typeof file === "object") {
      const url = await fileToDataUrl(file);
      if (url && url.length < 400000) me.profilepic_url = url;
    } else if (!me.profilepic_url && fd.get("onboarding") === "true") {
      me.profilepic_url = `https://i.pravatar.cc/200?img=${(me.id % 65) + 1}`;
    }
    saveState(state);
    return { ok: true, user: buildSessionUser(me) };
  },

  async profileChangeEmailStart(email) {
    const state = loadState();
    const me = requireUser(state);
    state.otps[`email-change:${me.id}`] = { email: String(email).trim().toLowerCase(), otp: "123456" };
    saveState(state);
    return { ok: true, mockOtp: "123456", email };
  },

  async profileChangeEmailConfirm(email, otp) {
    const state = loadState();
    const me = requireUser(state);
    if (String(otp).trim() !== "123456") throw apiError("OTP salah (gunakan 123456)");
    me.email = String(email).trim().toLowerCase();
    me.email_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true, user: buildSessionUser(me) };
  },

  async profileChangePhoneStart(phone) {
    const state = loadState();
    const me = requireUser(state);
    state.otps[`phone-change:${me.id}`] = { phone: String(phone).trim(), otp: "654321" };
    saveState(state);
    return { ok: true, mockOtp: "654321", phone };
  },

  async profileChangePhoneConfirm(phone, otp) {
    const state = loadState();
    const me = requireUser(state);
    if (String(otp).trim() !== "654321") throw apiError("OTP salah (gunakan 654321)");
    me.phone = String(phone).trim();
    me.phone_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true, user: buildSessionUser(me) };
  },

  async profileAddPortfolio(fd) {
    const state = loadState();
    const me = requireUser(state);
    const title = String(fd.get("title") || "").trim();
    if (title.length < 3) throw apiError("Judul portfolio minimal 3 karakter");
    const file = fd.get("portfolio_file");
    let url = "https://images.unsplash.com/photo-1558655146-d09347e92766?w=800&q=80";
    if (file && typeof file === "object") {
      const dataUrl = await fileToDataUrl(file);
      if (dataUrl && dataUrl.length < 400000) url = dataUrl;
    }
    const id = nextId(state, "portfolio");
    state.portfolios.unshift({
      id,
      user_id: me.id,
      category_id: fd.get("category_id") ? Number(fd.get("category_id")) : null,
      title,
      description: String(fd.get("description") || "").trim(),
      image_url: url,
      file_url: url,
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true, id };
  },

  async profileDeletePortfolio(itemId) {
    const state = loadState();
    const me = requireUser(state);
    state.portfolios = state.portfolios.filter(
      (p) => !(Number(p.id) === Number(itemId) && Number(p.user_id) === Number(me.id)),
    );
    saveState(state);
    return { ok: true };
  },

  async orderDispute(id, reason) {
    const state = loadState();
    const me = requireUser(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order) throw apiError("Pesanan tidak ditemukan", { status: 404 });
    if (Number(order.buyer_id) !== Number(me.id) && Number(order.seller_id) !== Number(me.id)) {
      throw apiError("Tidak boleh mengakses pesanan ini", { status: 403 });
    }
    if (order.status !== "IN_PROGRESS" || order.escrow !== "HELD") {
      throw apiError("Sengketa hanya bisa diajukan saat pekerjaan berlangsung dengan dana di escrow");
    }
    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 10) throw apiError("Jelaskan alasan sengketa minimal 10 karakter");
    order.status = "DISPUTED";
    order.dispute_reason = cleanReason;
    order.cancel_reason = cleanReason;
    saveState(state);
    return { ok: true };
  },

  async requestWithdrawal(amount) {
    const state = loadState();
    const me = requireUser(state);
    const amt = Number(amount);
    if (!Number.isInteger(amt) || amt < 10000) {
      throw apiError("Minimal penarikan saldo adalah Rp 10.000 (bilangan bulat)");
    }
    if (!isBankVerified(me)) {
      throw apiError("Rekening bank harus diverifikasi admin sebelum penarikan");
    }
    if (amt > Number(me.wallet_balance || 0)) throw apiError("Saldo tidak mencukupi");
    me.wallet_balance = Number(me.wallet_balance || 0) - amt;
    state.withdrawals.unshift({
      id: nextId(state, "withdrawal"),
      user_id: me.id,
      amount: amt,
      bank_name: me.bank_name || "BCA",
      bank_account_number: me.bank_account_number || "1234567890",
      bank_account_holder: me.bank_account_holder || fullName(me),
      status: "PENDING",
      note: "",
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true };
  },

  async listWithdrawals() {
    const state = loadState();
    const me = requireUser(state);
    return { ok: true, data: state.withdrawals.filter((w) => Number(w.user_id) === Number(me.id)) };
  },

  async createUserReport(body = {}) {
    const state = loadState();
    const me = requireUser(state);
    state.reports.unshift({
      id: nextId(state, "report"),
      reporter_id: me.id,
      reported_user_id: Number(body.reported_user_id),
      reason: String(body.reason || ""),
      description: String(body.description || ""),
      status: "PENDING",
      action_taken: "NONE",
      created_at: new Date().toISOString(),
    });
    saveState(state);
    return { ok: true };
  },

  // ---------------- ADMIN ----------------
  async adminDashboard() {
    const state = loadState();
    requireAdmin(state);
    const nonAdmins = state.users.filter((u) => u.role !== "ADMIN");
    const recentKtp = nonAdmins.filter((u) => u.ktp_status === "PENDING");
    const recentBank = nonAdmins.filter((u) => u.bank_status === "PENDING");
    return {
      ok: true,
      stats: {
        totalUsers: nonAdmins.length,
        pendingKtp: recentKtp.length,
        pendingBank: recentBank.length,
        totalOrders: state.orders.length,
        totalServices: state.services.filter((s) => Number(s.is_active) === 1 && !s.deleted_at).length,
        totalJobs: state.jobs.filter((j) => j.status === "OPEN").length,
      },
      recentKtp: recentKtp.slice(0, 5),
      recentBank: recentBank.slice(0, 5),
    };
  },

  async adminUsers() {
    const state = loadState();
    requireAdmin(state);
    return {
      ok: true,
      data: state.users.filter((u) => u.role !== "ADMIN").map((u) => ({ ...u, name: fullName(u) })),
    };
  },

  async adminUserDetail(id) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id) && x.role !== "ADMIN");
    if (!u) throw apiError("Pengguna tidak ditemukan", { status: 404 });
    return {
      ok: true,
      user: { ...u, name: fullName(u) },
      ordersAsBuyer: state.orders.filter((o) => Number(o.buyer_id) === Number(u.id)).map((o) => enrichOrder(state, o)),
      ordersAsSeller: state.orders.filter((o) => Number(o.seller_id) === Number(u.id)).map((o) => enrichOrder(state, o)),
    };
  },

  async adminOrders(status = "all") {
    const state = loadState();
    requireAdmin(state);
    let list = state.orders.map((o) => enrichOrder(state, o));
    if (status && status !== "all") list = list.filter((o) => o.status === status);
    return { ok: true, data: list };
  },

  async adminKtp() {
    const state = loadState();
    requireAdmin(state);
    return { ok: true, data: state.users.filter((u) => u.ktp_status === "PENDING") };
  },

  async adminKtpDetail(id) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengajuan KTP tidak ditemukan", { status: 404 });
    return { ok: true, data: u };
  },

  async adminApproveKtp(id) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengguna tidak ditemukan", { status: 404 });
    u.ktp_status = "APPROVED";
    u.ktp_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true };
  },

  async adminRejectKtp(id, payload) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengguna tidak ditemukan", { status: 404 });
    const isBan = typeof payload === "object" && payload?.action_type === "BAN_ACCOUNT";
    const reasonText = typeof payload === "string" ? payload : payload?.reason || "Ditolak admin";
    u.ktp_status = "REJECTED";
    u.ktp_rejected_reason = isBan ? `BANNED: ${reasonText}` : reasonText;
    if (isBan) {
      u.is_active = 0;
      u.is_banned = 1;
    }
    saveState(state);
    return { ok: true, is_banned: isBan };
  },

  async adminBank() {
    const state = loadState();
    requireAdmin(state);
    return { ok: true, data: state.users.filter((u) => u.bank_status === "PENDING") };
  },

  async adminBankDetail(id) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengajuan rekening tidak ditemukan", { status: 404 });
    return { ok: true, data: u };
  },

  async adminApproveBank(id) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengguna tidak ditemukan", { status: 404 });
    u.bank_status = "APPROVED";
    u.bank_verified_at = new Date().toISOString();
    saveState(state);
    return { ok: true };
  },

  async adminRejectBank(id, reason) {
    const state = loadState();
    requireAdmin(state);
    const u = state.users.find((x) => Number(x.id) === Number(id));
    if (!u) throw apiError("Pengguna tidak ditemukan", { status: 404 });
    u.bank_status = "REJECTED";
    u.bank_rejected_reason = String(reason || "Ditolak admin");
    saveState(state);
    return { ok: true };
  },

  async adminResolveDispute(id, outcome, note) {
    const state = loadState();
    const admin = requireAdmin(state);
    const order = state.orders.find((o) => Number(o.id) === Number(id));
    if (!order) throw apiError("Pesanan tidak ditemukan", { status: 404 });
    if (order.status !== "DISPUTED") {
      throw apiError("Pesanan bukan dalam status sengketa");
    }

    const cleanNote = String(note || "").trim();
    if (outcome === "RELEASE" || outcome === "RELEASE_SELLER") {
      const payoutAmount = Number(order.seller_net_amount || order.amount || 0);
      order.status = "COMPLETED";
      order.escrow = "RELEASED";
      order.completed_at = new Date().toISOString();
      order.dispute_note = cleanNote;
      const seller = state.users.find((u) => Number(u.id) === Number(order.seller_id));
      if (seller) seller.wallet_balance = Number(seller.wallet_balance || 0) + payoutAmount;
      if (!state.payouts.some((p) => Number(p.order_id) === Number(order.id))) {
        state.payouts.unshift({
          id: nextId(state, "payout"),
          order_id: order.id,
          seller_id: order.seller_id,
          amount: payoutAmount,
          gateway: "MOCK_TRANSFER",
          gateway_id: `PAYOUT-${order.id}`,
          status: "PAID",
          paid_at: order.completed_at,
          created_at: order.completed_at,
        });
      }
      pushNotification(state, {
        userId: order.seller_id,
        actorId: admin.id,
        type: "ORDER_COMPLETED",
        title: "Sengketa selesai — dana masuk",
        message: `Rp ${payoutAmount.toLocaleString("id-ID")} sudah masuk ke saldo kamu.`,
        linkUrl: "/dashboard#pendapatan",
        referenceType: "order",
        referenceId: order.id,
      });
      pushNotification(state, {
        userId: order.buyer_id,
        actorId: admin.id,
        type: "DISPUTE_RESOLVED",
        title: "Komplain selesai — dana dicairkan ke penjual",
        message: `Admin meninjau sengketa pesanan ${order.order_number} dan mencairkan dana ke penjual.`,
        linkUrl: `/orders/${order.id}`,
        referenceType: "order",
        referenceId: order.id,
      });
      saveState(state);
      return { ok: true };
    }

    if (outcome === "REFUND") {
      const refundAmount = Number(order.amount || 0) + Number(order.platform_fee || 0);
      order.status = "CANCELLED";
      order.escrow = "REFUNDED";
      order.cancelled_at = new Date().toISOString();
      order.cancel_reason = `Resolusi Admin: Refund. ${cleanNote}`.trim();
      order.dispute_note = cleanNote;

      const buyer = state.users.find((u) => Number(u.id) === Number(order.buyer_id));
      if (buyer) buyer.wallet_balance = Number(buyer.wallet_balance || 0) + refundAmount;

      if (order.source === "JOB" && order.job_id) {
        const job = state.jobs.find((j) => Number(j.id) === Number(order.job_id));
        if (job && ["FILLED", "CLOSED", "OPEN"].includes(job.status)) {
          job.status = "OPEN";
          job.is_active = 1;
        }
        if (order.application_id) {
          const app = state.applications.find((a) => Number(a.id) === Number(order.application_id));
          if (app && app.status === "ACCEPTED") {
            app.status = "REJECTED";
            app.reject_kind = "AUTO_EXPIRED";
            app.reject_reason = "Sengketa diputuskan refund oleh admin.";
          }
        }
      }

      pushNotification(state, {
        userId: order.buyer_id,
        actorId: admin.id,
        type: "DISPUTE_RESOLVED",
        title: "Dana dikembalikan ke saldo",
        message: `Rp ${refundAmount.toLocaleString("id-ID")} untuk pesanan ${order.order_number} sudah masuk ke saldo wallet kamu.`,
        linkUrl: `/orders/${order.id}`,
        referenceType: "order",
        referenceId: order.id,
      });
      pushNotification(state, {
        userId: order.seller_id,
        actorId: admin.id,
        type: "DISPUTE_RESOLVED",
        title: "Sengketa: dana dikembalikan ke pembeli",
        message: `Admin merefund pesanan ${order.order_number}. Escrow tidak dicairkan ke kamu.`,
        linkUrl: `/orders/${order.id}`,
        referenceType: "order",
        referenceId: order.id,
      });
      saveState(state);
      return { ok: true, refundAmount };
    }

    throw apiError("Outcome harus REFUND atau RELEASE");
  },

  async adminWithdrawals() {
    const state = loadState();
    requireAdmin(state);
    return {
      ok: true,
      data: state.withdrawals.map((w) => {
        const u = state.users.find((x) => Number(x.id) === Number(w.user_id));
        return { ...w, user_name: fullName(u), user_email: u?.email || "" };
      }),
    };
  },

  async adminApproveWithdrawal(id, note) {
    const state = loadState();
    requireAdmin(state);
    const w = state.withdrawals.find((x) => Number(x.id) === Number(id));
    if (!w) throw apiError("Penarikan tidak ditemukan", { status: 404 });
    if (w.status !== "PENDING") throw apiError("Penarikan sudah diproses sebelumnya");
    w.status = "APPROVED";
    w.note = String(note || "Disetujui");
    w.processed_at = new Date().toISOString();
    saveState(state);
    return { ok: true };
  },

  async adminRejectWithdrawal(id, note) {
    const state = loadState();
    requireAdmin(state);
    const w = state.withdrawals.find((x) => Number(x.id) === Number(id));
    if (!w) throw apiError("Penarikan tidak ditemukan", { status: 404 });
    if (w.status !== "PENDING") throw apiError("Penarikan sudah diproses sebelumnya");
    w.status = "REJECTED";
    w.note = String(note || "Ditolak");
    w.processed_at = new Date().toISOString();
    const u = state.users.find((x) => Number(x.id) === Number(w.user_id));
    if (u) u.wallet_balance = Number(u.wallet_balance || 0) + Number(w.amount || 0);
    saveState(state);
    return { ok: true };
  },

  async adminReports() {
    const state = loadState();
    requireAdmin(state);
    return {
      ok: true,
      data: state.reports.map((r) => {
        const rep = state.users.find((x) => Number(x.id) === Number(r.reporter_id));
        const tgt = state.users.find((x) => Number(x.id) === Number(r.reported_user_id));
        return { ...r, reporter_name: fullName(rep), reported_name: fullName(tgt) };
      }),
    };
  },

  async adminActionReport(reportId, body = {}) {
    const state = loadState();
    requireAdmin(state);
    const r = state.reports.find((x) => Number(x.id) === Number(reportId));
    if (!r) throw apiError("Laporan tidak ditemukan", { status: 404 });
    r.status = "RESOLVED";
    r.action_taken = body.action || "DISMISSED";
    r.admin_note = body.admin_note || "";
    saveState(state);
    return { ok: true };
  },

  // ---------------- MOCK GATEWAY ----------------
  async getTransaction(code) {
    const state = loadState();
    const tx = state.gatewayTransactions.find((t) => t.transaction_code === code);
    if (!tx) throw apiError("Transaksi tidak ditemukan", { status: 404 });
    return tx;
  },

  async payTransaction(code) {
    const state = loadState();
    const tx = state.gatewayTransactions.find((t) => t.transaction_code === code);
    if (!tx) throw apiError("Transaksi tidak ditemukan", { status: 404 });
    if (tx.status === "PAID") return { ok: true, already: true, transaction: tx };
    if (tx.status !== "PENDING") throw apiError("Transaksi sudah tidak aktif dan tidak bisa dibayar");

    tx.status = "PAID";
    tx.paid_at = new Date().toISOString();
    const payment = state.payments.find((p) => p.gateway_transaction_code === code);
    if (payment) {
      payment.status = "PAID";
      payment.paid_at = tx.paid_at;
    }
    const order = state.orders.find((o) => Number(o.id) === Number(tx.order_id));
    if (order) {
      if (["CANCELLED", "REJECTED"].includes(order.status)) {
        // Late payment protection: refund ke wallet buyer, jangan aktifkan order yang sudah batal
        if (order.escrow !== "REFUNDED") {
          order.escrow = "REFUNDED";
          const buyer = state.users.find((u) => Number(u.id) === Number(order.buyer_id));
          if (buyer) buyer.wallet_balance = Number(buyer.wallet_balance || 0) + Number(tx.amount || 0);
        }
      } else if (order.status === "ACCEPTED" && order.escrow === "UNPAID") {
        order.escrow = "HELD";
        order.status = "IN_PROGRESS";
        pushNotification(state, {
          userId: order.seller_id,
          actorId: order.buyer_id,
          type: "PAYMENT_PAID",
          title: "Pembayaran escrow diterima",
          message: `Pembeli telah membayar pesanan "${order.title}". Silakan mulai pengerjaan.`,
          linkUrl: `/orders/${order.id}`,
          referenceType: "order",
          referenceId: order.id,
        });
      }
    }
    saveState(state);
    return { ok: true, transaction: tx };
  },

  async failTransaction(code) {
    const state = loadState();
    const tx = state.gatewayTransactions.find((t) => t.transaction_code === code);
    if (!tx) throw apiError("Transaksi tidak ditemukan", { status: 404 });
    tx.status = "FAILED";
    const payment = state.payments.find((p) => p.gateway_transaction_code === code);
    if (payment) payment.status = "FAILED";
    saveState(state);
    return { ok: true, transaction: tx };
  },

  async listTransactions() {
    const state = loadState();
    return state.gatewayTransactions;
  },

  async lookupReturn(code) {
    const state = loadState();
    const tx = state.gatewayTransactions.find((t) => t.transaction_code === code);
    return tx ? { return_url: tx.return_url } : null;
  },
};
