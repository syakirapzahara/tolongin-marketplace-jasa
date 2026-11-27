/**
 * Seed data dummy realistis untuk Tolongin marketplace.
 *
 * Idempotent: menghapus semua data demo (ditandai lewat email @demo.tolongin
 * dan entitas turunannya) lalu menanam ulang. Akun admin, kategori, dan
 * pg_merchants dari schema.sql TIDAK disentuh.
 *
 * Jalankan dari folder backend:
 *   node scripts/seed.js
 *
 * Login semua akun demo: password "password123".
 */
import "../src/config/loadEnv.js";
import bcrypt from "bcryptjs";
import { pool } from "../src/config/db.js";
import { generateOrderNumber } from "../src/services/order/orderNumber.js";

const DEMO_DOMAIN = "@demo.tolongin";
const PASSWORD = "password123";

// Cover jasa (Unsplash, dioptimalkan 800px) supaya thumbnail kartu terlihat nyata.
const COVER = {
  logo: "https://images.unsplash.com/photo-1626785774573-4b799315345d?w=800&q=80",
  web: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80",
  tulis: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&q=80",
  bersih: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&q=80",
  cat: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?w=800&q=80",
  kurir: "https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&q=80",
  video: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&q=80",
  sosmed: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&q=80",
};
// Avatar (pravatar, deterministik per angka).
const avatar = (n) => `https://i.pravatar.cc/200?img=${n}`;

function hash(pw) {
  return bcrypt.hashSync(pw, 10);
}

/* ------------------------------------------------------------------ */
/* Data definitions                                                    */
/* ------------------------------------------------------------------ */

// cat id dari schema: 3 Desain Grafis, 4 Penulisan, 5 Pemrograman Web,
// 6 Kebersihan, 7 Renovasi, 8 Kurir
const FREELANCERS = [
  { fn: "Rizky", ln: "Pratama", city: "Jakarta Selatan", prov: "DKI Jakarta", pic: 12, bio: "Desainer grafis 5 tahun, fokus brand identity & logo." },
  { fn: "Nadia", ln: "Lestari", city: "Bandung", prov: "Jawa Barat", pic: 5, bio: "Copywriter & content writer, SEO friendly." },
  { fn: "Fajar", ln: "Nugroho", city: "Yogyakarta", prov: "DI Yogyakarta", pic: 13, bio: "Fullstack web developer — React, Node, Laravel." },
  { fn: "Siti", ln: "Rahmawati", city: "Surabaya", prov: "Jawa Timur", pic: 9, bio: "Jasa bersih rumah & kantor, tim berpengalaman." },
  { fn: "Andi", ln: "Saputra", city: "Jakarta Timur", prov: "DKI Jakarta", pic: 15, bio: "Tukang cat & renovasi interior, rapi dan tepat waktu." },
  { fn: "Dewi", ln: "Anggraini", city: "Depok", prov: "Jawa Barat", pic: 20, bio: "Video editor & motion graphic untuk UMKM." },
  { fn: "Bagus", ln: "Wibowo", city: "Tangerang", prov: "Banten", pic: 33, bio: "Kurir & jasa angkut pindahan area Jabodetabek." },
  { fn: "Putri", ln: "Maharani", city: "Semarang", prov: "Jawa Tengah", pic: 24, bio: "Social media manager & admin, bikin konten konsisten." },
];

const CLIENTS = [
  { fn: "Budi", ln: "Santoso", city: "Jakarta Pusat", prov: "DKI Jakarta", pic: 51 },
  { fn: "Maya", ln: "Kusuma", city: "Bekasi", prov: "Jawa Barat", pic: 45 },
  { fn: "Hendra", ln: "Gunawan", city: "Malang", prov: "Jawa Timur", pic: 60 },
  { fn: "Rina", ln: "Permata", city: "Bogor", prov: "Jawa Barat", pic: 47 },
];

// seller index (0-based di FREELANCERS) → daftar jasa
const SERVICES = [
  { s: 0, cat: 3, title: "Desain Logo Profesional + Brand Guideline", price: 450000, days: 4, cover: COVER.logo, skills: ["Logo", "Branding", "Illustrator"], desc: "Logo custom sesuai karakter brand kamu. Dapat 3 konsep awal, revisi unlimited sampai cocok, file final AI/PNG/SVG, plus mini brand guideline (warna & font)." },
  { s: 0, cat: 3, title: "Desain Feed Instagram 12 Template", price: 350000, days: 3, cover: COVER.sosmed, skills: ["Instagram", "Canva", "Social Media"], desc: "12 template feed Instagram estetik, editable di Canva. Cocok untuk UMKM yang mau tampil konsisten dan profesional." },
  { s: 1, cat: 4, title: "Penulisan Artikel SEO 1000 Kata", price: 150000, days: 2, cover: COVER.tulis, skills: ["SEO", "Artikel", "Copywriting"], desc: "Artikel blog 1000 kata ramah SEO, riset kata kunci, struktur heading rapi, bebas plagiarisme. Cocok untuk company blog." },
  { s: 1, cat: 4, title: "Copywriting Landing Page yang Menjual", price: 500000, days: 3, cover: COVER.tulis, skills: ["Copywriting", "Sales", "Landing Page"], desc: "Naskah landing page dengan formula AIDA, headline kuat, dan CTA yang jelas. Tingkatkan konversi halaman kamu." },
  { s: 2, cat: 5, title: "Pembuatan Website Company Profile", price: 2500000, days: 10, cover: COVER.web, skills: ["React", "Node.js", "Responsive"], desc: "Website company profile modern, responsive, cepat, dan SEO ready. Sudah termasuk form kontak dan integrasi WhatsApp." },
  { s: 2, cat: 5, title: "Fix Bug & Optimasi Website", price: 400000, days: 2, cover: COVER.web, skills: ["Debugging", "Performance", "JavaScript"], desc: "Website error atau lambat? Saya bantu perbaiki bug dan optimasi kecepatan loading. Laporan sebelum/sesudah disertakan." },
  { s: 3, cat: 6, title: "Jasa Bersih Rumah Harian / Mingguan", price: 120000, days: 1, cover: COVER.bersih, skills: ["Cleaning", "Rumah", "Rutin"], desc: "Bersih-bersih rumah menyeluruh: sapu, pel, lap kaca, dapur, kamar mandi. Alat & cairan pembersih dibawa sendiri." },
  { s: 3, cat: 6, title: "Deep Cleaning Kantor / Ruko", price: 650000, days: 1, cover: COVER.bersih, skills: ["Deep Cleaning", "Kantor", "Tim"], desc: "Pembersihan menyeluruh kantor atau ruko oleh tim. Cocok sebelum grand opening atau setelah renovasi." },
  { s: 4, cat: 7, title: "Jasa Cat Dinding Interior per Meter", price: 85000, days: 3, cover: COVER.cat, skills: ["Cat", "Interior", "Rapi"], desc: "Pengecatan dinding interior rumah, hasil rapi tanpa belang. Harga per meter persegi, sudah termasuk tenaga (cat terpisah)." },
  { s: 4, cat: 7, title: "Renovasi Kamar Mandi Minimalis", price: 4500000, days: 14, cover: COVER.cat, skills: ["Renovasi", "Kamar Mandi", "Tukang"], desc: "Renovasi kamar mandi dari pasang keramik, sanitary, hingga finishing. Konsultasi desain gratis sebelum mulai." },
  { s: 5, cat: 3, title: "Video Editing Reels / TikTok 30 Detik", price: 200000, days: 2, cover: COVER.video, skills: ["Video Editing", "Reels", "CapCut"], desc: "Edit video pendek untuk Reels/TikTok: transisi dinamis, subtitle, musik, color grading. Bikin konten kamu lebih engaging." },
  { s: 5, cat: 3, title: "Motion Graphic Logo Intro Animasi", price: 300000, days: 3, cover: COVER.video, skills: ["Motion", "After Effects", "Animasi"], desc: "Logo intro beranimasi untuk pembuka video YouTube atau presentasi. Format MP4 transparan tersedia." },
  { s: 6, cat: 8, title: "Jasa Angkut Pindahan Jabodetabek", price: 550000, days: 1, cover: COVER.kurir, skills: ["Pindahan", "Angkut", "Jabodetabek"], desc: "Pindahan rumah atau kos dengan mobil box. Termasuk tenaga angkut dan bubble wrap untuk barang pecah belah." },
  { s: 7, cat: 4, title: "Admin Social Media 1 Bulan", price: 800000, days: 30, cover: COVER.sosmed, skills: ["Social Media", "Admin", "Konten"], desc: "Kelola akun Instagram/TikTok selama 1 bulan: jadwal posting, caption, balas komentar, dan laporan performa mingguan." },
];

// buyer index (0-based CLIENTS) → lowongan
const JOBS = [
  { b: 0, cat: 5, title: "Butuh Developer untuk Aplikasi Kasir Sederhana", budget: 3000000, days: 21, urgent: 0, skills: ["Web App", "Database", "POS"], desc: "Cari developer bikin aplikasi kasir berbasis web untuk toko kelontong. Fitur: produk, transaksi, laporan harian. Boleh pakai framework apa saja." },
  { b: 1, cat: 3, title: "Desain Kemasan Produk Makanan Ringan", budget: 600000, days: 7, urgent: 1, skills: ["Packaging", "Desain", "Food"], desc: "Butuh desain kemasan keripik singkong, ukuran 100gr. Ingin tampilan modern kekinian, target anak muda. Deadline mepet." },
  { b: 2, cat: 4, title: "Penulis Konten Blog Travel Rutin", budget: 1200000, days: 30, urgent: 0, skills: ["Travel", "Blog", "SEO"], desc: "Cari penulis untuk 8 artikel travel/bulan, masing-masing 800 kata. Tema wisata Jawa Timur. Kerja sama jangka panjang diutamakan." },
  { b: 3, cat: 6, title: "Jasa Bersih Rumah Setelah Renovasi", budget: 500000, days: 3, urgent: 1, skills: ["Cleaning", "Pasca Renovasi"], desc: "Rumah 2 lantai habis renovasi, banyak debu semen. Butuh tim bersih-bersih menyeluruh termasuk kaca jendela." },
  { b: 0, cat: 7, title: "Tukang Cat Pagar & Teras Rumah", budget: 900000, days: 5, urgent: 0, skills: ["Cat", "Eksterior"], desc: "Cat ulang pagar besi dan teras rumah. Luas total sekitar 40 meter. Cat sudah tersedia, butuh tenaga yang rapi." },
  { b: 1, cat: 8, title: "Kurir Antar Dokumen Harian Area Jaksel", budget: 750000, days: 14, urgent: 0, skills: ["Kurir", "Dokumen", "Motor"], desc: "Butuh kurir motor untuk antar dokumen kantor area Jakarta Selatan, 2 minggu. Punya kendaraan sendiri dan HP aktif." },
  { b: 2, cat: 3, title: "Editor Video Company Profile Perusahaan", budget: 1500000, days: 10, urgent: 0, skills: ["Video", "Corporate", "Editing"], desc: "Butuh editor video company profile durasi 3 menit dari footage yang sudah ada. Butuh color grading dan subtitle bilingual." },
  { b: 3, cat: 4, title: "Copywriter Caption Iklan Facebook Ads", budget: 450000, days: 4, urgent: 1, skills: ["Copywriting", "Ads", "Facebook"], desc: "Butuh 10 variasi caption iklan Facebook untuk produk skincare. Harus persuasif dan sesuai kebijakan iklan FB." },
];

// Order COMPLETED + review supaya kartu punya rating & "X selesai".
// { svc: index di SERVICES, buyer: index di CLIENTS, rating, comment }
const COMPLETED = [
  { svc: 0, buyer: 0, rating: 5, comment: "Logonya keren banget, revisinya cepat dan sabar. Recommended!" },
  { svc: 0, buyer: 1, rating: 5, comment: "Hasil melebihi ekspektasi, brand guideline-nya sangat membantu." },
  { svc: 2, buyer: 2, rating: 4, comment: "Artikelnya rapi dan sesuai brief, sedikit telat tapi oke." },
  { svc: 4, buyer: 3, rating: 5, comment: "Website cepat dan responsif, komunikasi lancar. Mantap!" },
  { svc: 6, buyer: 0, rating: 5, comment: "Rumah jadi kinclong, tim ramah dan on time." },
  { svc: 6, buyer: 1, rating: 4, comment: "Bersih dan teliti, cuma datang agak molor 15 menit." },
  { svc: 8, buyer: 2, rating: 5, comment: "Hasil cat rapi tanpa belang, harga sesuai. Puas banget." },
  { svc: 10, buyer: 3, rating: 5, comment: "Editingnya dinamis, Reels jadi banyak yang nonton. Thanks!" },
  { svc: 2, buyer: 3, rating: 5, comment: "Penulisan SEO-nya jago, ranking artikel naik." },
  { svc: 12, buyer: 0, rating: 4, comment: "Pindahan lancar, barang aman. Tenaganya sigap." },
];

// Lamaran PENDING supaya lowongan punya "N pelamar".
// { job: index di JOBS, seller: index di FREELANCERS, price, days }
const APPLICATIONS = [
  { job: 0, seller: 2, price: 2800000, days: 20, letter: "Saya berpengalaman bikin aplikasi POS. Bisa demo dulu kalau perlu." },
  { job: 0, seller: 5, price: 3200000, days: 25, letter: "Bisa saya kerjakan dengan React + Node, lengkap dengan laporan." },
  { job: 1, seller: 0, price: 580000, days: 6, letter: "Portfolio desain kemasan saya ada di profil, siap deadline mepet." },
  { job: 2, seller: 1, price: 1100000, days: 30, letter: "Saya biasa nulis konten travel, bisa commit jangka panjang." },
  { job: 3, seller: 3, price: 480000, days: 2, letter: "Tim saya biasa handle bersih pasca renovasi, alat lengkap." },
  { job: 6, seller: 5, price: 1400000, days: 9, letter: "Saya editor video corporate, bisa color grading + subtitle." },
  { job: 7, seller: 1, price: 420000, days: 3, letter: "Copywriter ads berpengalaman, paham policy FB Ads." },
];

/* ------------------------------------------------------------------ */
/* Seed runner                                                         */
/* ------------------------------------------------------------------ */

async function clearDemo(conn) {
  // Ambil id user demo
  const [users] = await conn.query(
    `SELECT id FROM users WHERE email LIKE ?`,
    [`%${DEMO_DOMAIN}`],
  );
  const ids = users.map((u) => u.id);
  if (!ids.length) return;
  const list = ids.join(",");

  // Hapus turunan dengan urutan aman terhadap FK.
  await conn.query(`DELETE FROM wallet_ledger WHERE user_id IN (${list})`);
  await conn.query(`DELETE FROM reviews WHERE reviewer_id IN (${list}) OR reviewee_id IN (${list})`);
  await conn.query(`DELETE FROM payouts WHERE seller_id IN (${list})`);
  await conn.query(
    `DELETE FROM work_submission_files WHERE submission_id IN
       (SELECT id FROM work_submissions WHERE seller_id IN (${list}))`,
  );
  await conn.query(`DELETE FROM work_submissions WHERE seller_id IN (${list})`);
  await conn.query(
    `DELETE pt FROM pg_transactions pt
       JOIN payments p ON p.gateway_transaction_code = pt.transaction_code
      WHERE p.buyer_id IN (${list})`,
  );
  await conn.query(`DELETE FROM payments WHERE buyer_id IN (${list})`);
  await conn.query(`DELETE FROM orders WHERE buyer_id IN (${list}) OR seller_id IN (${list})`);
  await conn.query(`DELETE FROM applications WHERE seller_id IN (${list})`);
  await conn.query(`DELETE FROM jobs WHERE buyer_id IN (${list})`);
  await conn.query(`DELETE FROM services WHERE seller_id IN (${list})`);
  await conn.query(`DELETE FROM user_portfolios WHERE user_id IN (${list})`);
  await conn.query(`DELETE FROM withdrawals WHERE user_id IN (${list})`);
  await conn.query(`DELETE FROM notifications WHERE user_id IN (${list}) OR actor_id IN (${list})`);
  await conn.query(`DELETE FROM chat_messages WHERE sender_id IN (${list})`);
  await conn.query(`DELETE FROM chat_reads WHERE user_id IN (${list})`);
  await conn.query(`DELETE FROM user_reports WHERE reporter_id IN (${list}) OR reported_user_id IN (${list})`);
  await conn.query(`DELETE FROM users WHERE id IN (${list})`);
}

async function seedUsers(conn) {
  const pwHash = hash(PASSWORD);
  const freelancerIds = [];
  const clientIds = [];

  const insertUser = async (u, idx, kind) => {
    const email = `${u.fn}.${u.ln}${idx}${DEMO_DOMAIN}`.toLowerCase();
    const [res] = await conn.query(
      `INSERT INTO users
         (email, password_hash, first_name, last_name, phone, role, bio, city, province,
          bank_name, bank_account_number, bank_account_holder, bank_status, bank_verified_at,
          profilepic_url, ktp_number, ktp_name, ktp_status, ktp_verified_at,
          email_verified_at, phone_verified_at, wallet_balance)
       VALUES (?, ?, ?, ?, ?, 'USER', ?, ?, ?, 'BCA', ?, ?, 'APPROVED', NOW(),
               ?, ?, ?, 'APPROVED', NOW(), NOW(), NOW(), ?)`,
      [
        email, pwHash, u.fn, u.ln,
        `08${(1300000000 + idx * 111111).toString().slice(0, 10)}`,
        u.bio || "", u.city, u.prov,
        `12345${String(idx).padStart(5, "0")}`,
        `${u.fn} ${u.ln}`,
        avatar(u.pic),
        `31740${String(100000000000 + idx).slice(-11)}`,
        `${u.fn} ${u.ln}`,
        kind === "freelancer" ? 850000 : 0,
      ],
    );
    return res.insertId;
  };

  for (let i = 0; i < FREELANCERS.length; i++) {
    freelancerIds.push(await insertUser(FREELANCERS[i], i, "freelancer"));
  }
  for (let i = 0; i < CLIENTS.length; i++) {
    clientIds.push(await insertUser(CLIENTS[i], i + 100, "client"));
  }
  return { freelancerIds, clientIds };
}

async function seedServices(conn, freelancerIds) {
  const ids = [];
  for (const s of SERVICES) {
    const [res] = await conn.query(
      `INSERT INTO services
         (seller_id, category_id, title, description, price, delivery_days,
          cover_image_url, skills, is_active, view_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      [
        freelancerIds[s.s], s.cat, s.title, s.desc, s.price, s.days,
        s.cover, s.skills.join(", "),
        Math.floor(Math.random() * 400) + 40,
        daysAgo(Math.floor(Math.random() * 40) + 1),
      ],
    );
    ids.push(res.insertId);
  }
  return ids;
}

async function seedJobs(conn, clientIds) {
  const ids = [];
  for (const j of JOBS) {
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + j.days);
    const [res] = await conn.query(
      `INSERT INTO jobs
         (buyer_id, category_id, title, description, budget, deadline, is_urgent,
          skills, status, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'OPEN', 1, ?)`,
      [
        clientIds[j.b], j.cat, j.title, j.desc, j.budget,
        deadline.toISOString().slice(0, 10), j.urgent,
        j.skills.join(", "),
        daysAgo(Math.floor(Math.random() * 15) + 1),
      ],
    );
    ids.push(res.insertId);
  }
  return ids;
}

async function seedApplications(conn, jobIds, freelancerIds) {
  for (const a of APPLICATIONS) {
    await conn.query(
      `INSERT INTO applications
         (job_id, seller_id, cover_letter, proposed_price, estimated_days, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'PENDING', ?)`,
      [
        jobIds[a.job], freelancerIds[a.seller], a.letter, a.price, a.days,
        daysAgo(Math.floor(Math.random() * 5)),
      ],
    );
  }
}

async function seedCompletedOrders(conn, serviceIds, freelancerIds, clientIds) {
  // Nomor order global, lanjut dari yang sudah ada.
  const [[{ maxId }]] = await conn.query("SELECT COALESCE(MAX(id), 0) AS maxId FROM orders");
  let seq = Number(maxId);

  for (const c of COMPLETED) {
    const svc = SERVICES[c.svc];
    const serviceId = serviceIds[c.svc];
    const sellerId = freelancerIds[svc.s];
    const buyerId = clientIds[c.buyer];
    const amount = svc.price;
    const platformFee = Math.round(amount * 0.05);
    const net = amount - platformFee;
    seq += 1;
    const createdAt = daysAgo(Math.floor(Math.random() * 30) + 10);
    const completedAt = daysAgo(Math.floor(Math.random() * 8) + 1);

    const [res] = await conn.query(
      `INSERT INTO orders
         (order_number, source, buyer_id, seller_id, service_id, title, amount,
          platform_fee, seller_net_amount, status, escrow, completed_at, created_at)
       VALUES (?, 'SERVICE', ?, ?, ?, ?, ?, ?, ?, 'COMPLETED', 'RELEASED', ?, ?)`,
      [
        generateOrderNumber(seq), buyerId, sellerId, serviceId, svc.title,
        amount, platformFee, net, completedAt, createdAt,
      ],
    );
    const orderId = res.insertId;

    // payment PAID
    await conn.query(
      `INSERT INTO payments
         (order_id, buyer_id, amount, platform_fee, gateway, payment_method, status, paid_at, created_at)
       VALUES (?, ?, ?, ?, 'INTERNAL_PG', 'VA_BCA', 'PAID', ?, ?)`,
      [orderId, buyerId, amount + platformFee, platformFee, completedAt, createdAt],
    );

    // payout + ledger (seller net)
    await conn.query(
      `INSERT INTO payouts (order_id, seller_id, amount, gateway, gateway_id, status, paid_at)
       VALUES (?, ?, ?, 'MOCK_TRANSFER', ?, 'PAID', ?)`,
      [orderId, sellerId, net, `PAYOUT-${orderId}`, completedAt],
    );

    // review buyer → seller
    await conn.query(
      `INSERT INTO reviews (order_id, reviewer_id, reviewee_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [orderId, buyerId, sellerId, c.rating, c.comment, completedAt],
    );
  }
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

async function main() {
  const conn = await pool.getConnection();
  try {
    console.log("→ Menghapus data demo lama…");
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    await clearDemo(conn);
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");

    console.log("→ Menanam user…");
    const { freelancerIds, clientIds } = await seedUsers(conn);
    console.log(`   ${freelancerIds.length} freelancer, ${clientIds.length} klien`);

    console.log("→ Menanam jasa…");
    const serviceIds = await seedServices(conn, freelancerIds);
    console.log(`   ${serviceIds.length} jasa`);

    console.log("→ Menanam lowongan…");
    const jobIds = await seedJobs(conn, clientIds);
    console.log(`   ${jobIds.length} lowongan`);

    console.log("→ Menanam lamaran…");
    await seedApplications(conn, jobIds, freelancerIds);
    console.log(`   ${APPLICATIONS.length} lamaran`);

    console.log("→ Menanam order selesai + review…");
    await seedCompletedOrders(conn, serviceIds, freelancerIds, clientIds);
    console.log(`   ${COMPLETED.length} order selesai (rating & "x selesai" aktif)`);

    console.log("\n✓ Seed selesai.");
    console.log(`  Login akun demo apa pun dengan password: ${PASSWORD}`);
    console.log(`  Contoh freelancer: rizky.pratama0${DEMO_DOMAIN}`);
    console.log(`  Contoh klien     : budi.santoso100${DEMO_DOMAIN}`);
  } catch (e) {
    console.error("✗ Seed gagal:", e.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

main();
