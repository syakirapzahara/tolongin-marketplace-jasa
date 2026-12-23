import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../../layouts/Layout.jsx";
import { TypeIconMark } from "../../components/CatalogCards.jsx";
import { api } from "../../services/api.js";

function Ico({ d, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

const CATS = [
  { name: "Pemrograman Web", code: "DIGITAL", sub: "pemrograman-web", tone: "jasa", kind: "Digital", d: <><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></> },
  { name: "Desain Grafis", code: "DIGITAL", sub: "desain-grafis", tone: "jasa", kind: "Digital", d: <><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /></> },
  { name: "Penulisan & Konten", code: "DIGITAL", sub: "penulisan-konten", tone: "jasa", kind: "Digital", d: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></> },
  { name: "Kebersihan", code: "PHYSICAL", sub: "kebersihan", tone: "kerja", kind: "Fisik", d: <><path d="M3 21h18" /><path d="M7 21V10l5-6 5 6v11" /><path d="M9 14h6" /></> },
  { name: "Renovasi Rumah", code: "PHYSICAL", sub: "renovasi-rumah", tone: "kerja", kind: "Fisik", d: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /> },
  { name: "Kurir & Angkut", code: "PHYSICAL", sub: "kurir-angkut", tone: "kerja", kind: "Fisik", d: <><rect x="1" y="7" width="15" height="10" rx="1" /><path d="M16 10h4l3 4v3h-7" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></> },
];

const FEATURES = [
  { title: "Escrow aman", text: "Dana pembeli ditahan sistem sampai hasil pekerjaan disetujui.", d: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /> },
  { title: "Identitas terverifikasi", text: "Kontak, KTP, dan rekening dicek sebelum transaksi penuh.", d: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></> },
  { title: "Satu akun, dua peran", text: "Jual keahlian sebagai freelancer atau buka lowongan sebagai klien.", d: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></> },
  { title: "Chat per listing", text: "Diskusi, brief, dan revisi tersimpan rapi di ruang kerja masing-masing.", d: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
];

const STEPS = [
  { n: "01", title: "Daftar & verifikasi", text: "Lengkapi profil, OTP kontak, dan KTP untuk membuka akses transaksi." },
  { n: "02", title: "Pilih jasa atau lowongan", text: "Pesan jasa langsung, atau buka lowongan dan pilih pelamar terbaik." },
  { n: "03", title: "Bayar aman lewat escrow", text: "Dana tersimpan di rekening bersama hingga pekerjaan dinyatakan selesai." },
];

function nfmt(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

export default function HomePage() {
  const nav = useNavigate();
  const [stats, setStats] = useState({ totalJasa: 0, totalLowongan: 0 });
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("jasa");

  useEffect(() => {
    api.home()
      .then((d) => setStats({ totalJasa: d.totalJasa || 0, totalLowongan: d.totalLowongan || 0 }))
      .catch(() => {});
  }, []);

  function onSearch(e) {
    e.preventDefault();
    const path = mode === "kerja" ? "/lowongan" : "/jasa";
    const query = q.trim();
    nav(query ? `${path}?q=${encodeURIComponent(query)}` : path);
  }

  return (
    <Layout wide compact bgClass="app-dash-bg">
      <div className="home-page">
        <div className="home-stage">
          <section className="home-hero">
            <div className="home-hero-copy">
              <p className="home-kicker">Marketplace jasa &amp; kerja · Indonesia</p>
              <h1>
                Cari jasa. Cari kerja.<br />
                Tolong<span>in</span> aja.
              </h1>
              <p className="home-lead">
                Dari desain dan web remote hingga layanan fisik di kotamu — dengan penyedia terverifikasi dan pembayaran escrow.
              </p>

              <form onSubmit={onSearch} className={`home-search is-${mode}`}>
                <div className="home-mode" role="group" aria-label="Mode pencarian">
                  <button type="button" className={mode === "jasa" ? "is-on" : ""} onClick={() => setMode("jasa")}>Cari Jasa</button>
                  <button type="button" className={mode === "kerja" ? "is-on" : ""} onClick={() => setMode("kerja")}>Cari Kerja</button>
                </div>
                <div className="home-search-row">
                  <span className="home-search-ico">
                    <Ico d={<><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>} />
                  </span>
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={mode === "kerja" ? "Cari lowongan: developer, editor video..." : "Cari jasa: desain logo, bersih rumah..."}
                    aria-label="Cari"
                  />
                  <button type="submit" className="home-search-go">Cari</button>
                </div>
              </form>

              <div className="home-shortcuts">
                <Link to="/jasa" className="home-shortcut is-jasa">
                  <span className="home-shortcut-dot" />
                  Jelajahi {nfmt(stats.totalJasa)} jasa aktif
                  <span className="home-shortcut-arrow">→</span>
                </Link>
                <Link to="/lowongan" className="home-shortcut is-kerja">
                  <span className="home-shortcut-dot" />
                  Lihat {nfmt(stats.totalLowongan)} lowongan terbuka
                  <span className="home-shortcut-arrow">→</span>
                </Link>
              </div>

              <ul className="home-trust">
                <li><Ico size={14} d={<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />} /> Escrow aman</li>
                <li><Ico size={14} d={<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></>} /> Terverifikasi KTP</li>
                <li><Ico size={14} d={<><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>} /> Digital &amp; fisik</li>
              </ul>
            </div>

            <aside className="home-hero-side">
              <Link to="/jasa/1" className="home-preview is-jasa">
                <div className="home-preview-top">
                  <span className="home-preview-badge">
                    <TypeIconMark type="DIGITAL" variant="subtle" size={12} />
                    Desain Grafis
                  </span>
                  <span className="home-preview-rating">★ 5.0</span>
                </div>
                <strong>Desain Logo Profesional + Brand Guideline</strong>
                <div className="home-preview-foot">
                  <em>Rp 450.000</em>
                  <small>Rizky Pratama · Terverifikasi</small>
                </div>
              </Link>
              <Link to="/lowongan/1" className="home-preview is-kerja">
                <div className="home-preview-top">
                  <span className="home-preview-badge">
                    <TypeIconMark type="DIGITAL" variant="subtle" size={12} />
                    Pemrograman Web
                  </span>
                  <span className="home-preview-meta">2 pelamar</span>
                </div>
                <strong>Butuh Developer untuk Aplikasi Kasir Sederhana</strong>
                <div className="home-preview-foot">
                  <em>Rp 3.000.000</em>
                  <small>Remote · Budget transparan</small>
                </div>
              </Link>
              <p className="home-cities">Jakarta · Bandung · Surabaya · Yogyakarta · Remote</p>
            </aside>
          </section>
        </div>

        <div className="home-rest">
          <section className="home-block">
            <header className="home-block-head">
              <div>
                <h2>Kategori populer</h2>
                <p>Layanan digital remote dan jasa fisik di kotamu, dalam satu tempat.</p>
              </div>
              <Link to="/jasa" className="home-more">Lihat semua jasa →</Link>
            </header>
            <div className="home-cats">
              {CATS.map((c) => (
                <Link key={c.name} to={`/jasa?tipe=${c.code}&sub=${c.sub}`} className={`home-cat is-${c.tone}`}>
                  <div className="home-cat-top">
                    <span className="home-cat-ico"><Ico d={c.d} size={16} /></span>
                    <TypeIconMark type={c.code} variant="subtle" size={12} />
                  </div>
                  <strong>{c.name}</strong>
                </Link>
              ))}
            </div>
          </section>

          <section className="home-block">
            <header className="home-block-head is-center">
              <div>
                <h2>Dirancang untuk transaksi yang tenang</h2>
                <p>Keamanan dana, kejelasan identitas, dan komunikasi terstruktur di setiap proyek.</p>
              </div>
            </header>
            <div className="home-feats">
              {FEATURES.map((f) => (
                <article key={f.title} className="home-feat">
                  <span className="home-feat-ico"><Ico d={f.d} /></span>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="home-block">
            <header className="home-block-head is-center">
              <div>
                <h2>Cara kerja dalam tiga langkah</h2>
                <p>Alur sederhana yang sama untuk menyewa jasa maupun membuka lowongan.</p>
              </div>
            </header>
            <ol className="home-steps">
              {STEPS.map((s) => (
                <li key={s.n}>
                  <span>{s.n}</span>
                  <strong>{s.title}</strong>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="home-split">
            <Link to="/jasa" className="home-split-card is-jasa">
              <small>Untuk Klien</small>
              <strong>Butuh bantuan profesional?</strong>
              <p>Pilih layanan siap pesan dari freelancer terverifikasi dengan harga dan estimasi jelas.</p>
              <em>Jelajahi Cari Jasa →</em>
            </Link>
            <Link to="/lowongan" className="home-split-card is-kerja">
              <small>Untuk Freelancer</small>
              <strong>Cari proyek baru?</strong>
              <p>Ajukan penawaran ke lowongan terbuka dengan anggaran transparan dan perlindungan escrow.</p>
              <em>Jelajahi Cari Kerja →</em>
            </Link>
          </section>

          <p className="home-end">Tolongin · Marketplace jasa &amp; kerja Indonesia</p>
        </div>
      </div>
    </Layout>
  );
}
