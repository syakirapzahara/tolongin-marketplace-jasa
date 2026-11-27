# Tolongin — Marketplace Jasa Fullstack

Marketplace dua sisi untuk jasa digital & fisik di Indonesia: freelancer menjual
jasa, klien memasang lowongan, dan transaksi diamankan lewat sistem **escrow**
dengan wallet ledger yang idempotent. Dibangun dari nol — frontend, backend,
skema database, dan mock payment gateway.

> Login demo (setelah seeding): email akun demo mana pun, password `password123`.
> Admin: `admin@mail.com` (lihat `backend/database/schema.sql`).

---

## Kenapa proyek ini

Bukan CRUD biasa. Bagian yang menantang dan sudah selesai:

- **Escrow + wallet ledger idempotent.** Dana pembeli ditahan (`HELD`) sampai
  pekerjaan disetujui, lalu dicairkan (`RELEASED`) ke saldo penjual. Setiap
  mutasi saldo lewat `wallet_ledger` dengan `idempotency_key` unik +
  `SELECT ... FOR UPDATE`, jadi retry/double-click tidak pernah menggandakan dana.
- **Mesin status order.** `PENDING → ACCEPTED → IN_PROGRESS → COMPLETED`, plus
  jalur `REJECTED / CANCELLED / DISPUTED`. Refund mengembalikan dana ke wallet
  pembeli dan membuka kembali lowongan + lamaran terkait.
- **Mock payment gateway terpisah.** Tabel `pg_*` meniru payment aggregator
  nyata (merchant + API key + webhook secret). Pembayaran dikonfirmasi lewat
  webhook, bukan panggilan langsung — mendekati integrasi produksi.
- **Verifikasi berlapis.** Email OTP, telepon OTP, KTP (dengan antrean review
  admin), dan rekening bank. Guard middleware memaksa level verifikasi per aksi.
- **Admin panel.** Antrean KTP/bank, resolusi sengketa, approval penarikan dana,
  dan laporan pengguna.

Integritas data dijaga di level skema: `CHECK` constraint, foreign key dengan
`ON DELETE` yang dipikirkan, dan **generated column** untuk mencegah dua
pembayaran `PAID`/`PENDING` pada satu order.

---

## Tech stack

| Lapisan   | Teknologi                                                        |
|-----------|------------------------------------------------------------------|
| Frontend  | React 18, React Router 6, Vite 6 (tanpa UI library — CSS sendiri) |
| Backend   | Node.js, Express 4, arsitektur berlapis (route → controller → service → model) |
| Database  | MySQL 8 (mysql2), skema relasional + migrasi                     |
| Auth      | JWT (httpOnly cookie), bcrypt                                    |
| Upload    | Multer (foto profil, KTP, bukti kerja, portofolio)              |

---

## Arsitektur

```
backend/
  src/
    routes/        Definisi endpoint (marketplace, payment, webhook, gateway)
    controllers/   Handler HTTP, tipis — delegasi ke service
    services/      Logika bisnis: escrow, payment, order lifecycle, verifikasi
    models/        Akses data (SQL), dikelompokkan per domain
    middleware/    Auth guard, upload, logger, error handler
    config/        DB pool, env loader, JWT, path
    utils/         money, otp, token, validator
  database/        schema.sql + migrasi bernomor
  scripts/         seed.js, ensureFrontendBuild.js

frontend/
  src/
    features/      Halaman per domain (auth, catalog, orders, admin, verification)
    components/    Komponen UI reusable (kartu katalog, modal, stepper, dll)
    context/       AuthContext
    services/      Klien API
    utils/         format, media, lokasi Indonesia
    styles/        Design system (satu file, token CSS)
```

Alur transaksi inti (order dari jasa):

```
Buyer sewa jasa  →  order PENDING
Seller terima    →  order ACCEPTED, buyer diminta bayar
Buyer bayar      →  webhook gateway → payment PAID → escrow HELD → order IN_PROGRESS
Seller kirim     →  work submission (maks 3 revisi)
Buyer setujui    →  escrow RELEASED → saldo seller bertambah (ledger) → order COMPLETED → review
             atau →  buyer ajukan dispute → admin refund/release
```

---

## Menjalankan secara lokal

**Prasyarat:** Node.js 20+, MySQL 8 berjalan.

### 1. Database

```bash
# import skema + seed awal (admin, kategori, merchant gateway)
mysql -u root -p < backend/database/schema.sql
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env     # lalu isi DB_PASSWORD sesuai MySQL kamu
npm run dev              # http://localhost:3000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

### 4. Isi data dummy (opsional, untuk demo)

```bash
cd backend
node scripts/seed.js
```

Seed menanam ~8 freelancer terverifikasi, ~14 jasa dengan gambar nyata,
~8 lowongan, lamaran, serta order selesai + review — sehingga kartu katalog
tampil hidup (rating bintang, jumlah "x selesai", badge terverifikasi).
Aman dijalankan berulang (idempotent): data demo lama dihapus lebih dulu, akun
admin & kategori tidak tersentuh.

---

## Deploy

- **Frontend** → Netlify (lihat `netlify.toml`), publish `frontend/dist`.
- **Backend + MySQL** → Railway / Render (butuh host yang menjalankan Node + DB;
  Netlify hanya untuk statis). Set env backend sesuai `.env.example`.
- Arahkan frontend ke API produksi lewat env `VITE_API_BASE`.

---

## Catatan

Payment gateway bersifat **mock** (simulasi) untuk tujuan demo — tidak ada uang
nyata. Data seed juga fiktif. Fokus proyek ada pada arsitektur transaksi,
keamanan escrow, dan integritas data, bukan pada integrasi pembayaran komersial.
