import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../../layouts/Layout.jsx";
import { CatalogJasaCard, CatalogKerjaCard, TypeIconMark, VerifiedMark } from "../../components/CatalogCards.jsx";
import { api } from "../../services/api.js";
import { rupiah } from "../../utils/format.js";
import { getFirstCoverUrl, JASA_COVER_FALLBACK, resolveUploadUrl } from "../../utils/media.js";

function Ico({ d, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d}
    </svg>
  );
}

const CATS = [
  { name: "Pemrograman Web", code: "DIGITAL", sub: "pemrograman-web", tone: "jasa", d: <><rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" /></> },
  { name: "Desain Grafis", code: "DIGITAL", sub: "desain-grafis", tone: "jasa", d: <><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /></> },
  { name: "Penulisan & Konten", code: "DIGITAL", sub: "penulisan-konten", tone: "jasa", d: <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></> },
  { name: "Kebersihan", code: "PHYSICAL", sub: "kebersihan", tone: "kerja", d: <><path d="M3 21h18" /><path d="M7 21V10l5-6 5 6v11" /><path d="M9 14h6" /></> },
  { name: "Renovasi Rumah", code: "PHYSICAL", sub: "renovasi-rumah", tone: "kerja", d: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /> },
  { name: "Kurir & Angkut", code: "PHYSICAL", sub: "kurir-angkut", tone: "kerja", d: <><rect x="1" y="7" width="15" height="10" rx="1" /><path d="M16 10h4l3 4v3h-7" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="19" r="2" /></> },
];

const POPULAR_QUERIES = [
  { label: "Desain Logo", to: "/jasa?q=Logo" },
  { label: "Website Company Profile", to: "/jasa?q=Website" },
  { label: "Bersih Rumah", to: "/jasa?q=Bersih" },
  { label: "Video Reels", to: "/jasa?q=Video" },
];

function nfmt(n) {
  return Number(n || 0).toLocaleString("id-ID");
}

export default function HomePage() {
  const nav = useNavigate();
  const [stats, setStats] = useState({ totalJasa: 0, totalLowongan: 0 });
  const [featuredJasa, setFeaturedJasa] = useState([]);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("jasa");

  useEffect(() => {
    let active = true;
    Promise.all([
      api.home().catch(() => ({ totalJasa: 0, totalLowongan: 0 })),
      api.jasaList({ sort: "rating" }).catch(() => ({ data: [] })),
      api.lowonganList({ sort: "terbaru" }).catch(() => ({ data: [] })),
    ]).then(([h, jl, ll]) => {
      if (!active) return;
      setStats({ totalJasa: h.totalJasa || 0, totalLowongan: h.totalLowongan || 0 });
      setFeaturedJasa(Array.isArray(jl.data) ? jl.data.slice(0, 4) : []);
      setFeaturedJobs(Array.isArray(ll.data) ? ll.data.slice(0, 3) : []);
    });
    return () => { active = false; };
  }, []);

  function onSearch(e) {
    e.preventDefault();
    const path = mode === "kerja" ? "/lowongan" : "/jasa";
    const query = q.trim();
    nav(query ? `${path}?q=${encodeURIComponent(query)}` : path);
  }

  const spotlightJasa = featuredJasa[0] || null;
  const spotlightJob = featuredJobs[0] || null;

  return (
    <Layout wide compact bgClass="app-dash-bg">
      <div className="lp">
        {/* HERO */}
        <section className="lp-hero">
          <div className="lp-hero-copy">
            <h1 className="lp-h1">
              Cari jasa. Cari kerja.<br />
              Tolong<span>in</span> aja.
            </h1>
            <p className="lp-lead">
              Marketplace dua sisi untuk layanan digital maupun fisik di Indonesia. Pembayaran diamankan escrow dan penyedia terverifikasi KTP.
            </p>

            <form onSubmit={onSearch} className={`lp-search is-${mode}`}>
              <div className="lp-search-mode" role="group" aria-label="Mode pencarian">
                <button type="button" className={mode === "jasa" ? "is-on" : ""} onClick={() => setMode("jasa")}>
                  Jasa
                </button>
                <button type="button" className={mode === "kerja" ? "is-on" : ""} onClick={() => setMode("kerja")}>
                  Kerja
                </button>
              </div>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={mode === "kerja" ? "Cari lowongan: developer, editor video..." : "Cari jasa: desain logo, bersih rumah..."}
                aria-label="Kata kunci pencarian"
              />
              <button type="submit" className="lp-search-btn">Cari</button>
            </form>

            <div className="lp-popular">
              <span>Populer:</span>
              {POPULAR_QUERIES.map((p) => (
                <Link key={p.label} to={p.to}>{p.label}</Link>
              ))}
            </div>

            <div className="lp-metrics">
              <Link to="/jasa" className="lp-metric is-jasa">
                <strong>{nfmt(stats.totalJasa)}</strong>
                <span>Jasa aktif siap pesan</span>
              </Link>
              <Link to="/lowongan" className="lp-metric is-kerja">
                <strong>{nfmt(stats.totalLowongan)}</strong>
                <span>Lowongan terbuka</span>
              </Link>
              <div className="lp-metric is-escrow">
                <strong>100%</strong>
                <span>Proteksi escrow</span>
              </div>
            </div>
          </div>

          {/* LIVE VISUAL BENTO SHOWCASE */}
          <div className="lp-showcase">
            {spotlightJasa ? (
              <Link to={`/jasa/${spotlightJasa.id}`} className="lp-spot-jasa">
                <div className="lp-spot-media">
                  <img
                    src={getFirstCoverUrl(spotlightJasa.cover_image_url) || JASA_COVER_FALLBACK}
                    alt={spotlightJasa.title}
                    decoding="async"
                  />
                  <TypeIconMark type={spotlightJasa.parent_type} variant="overlay" size={14} />
                  <span className="lp-spot-rating">
                    ★ {Number(spotlightJasa.seller_rating || 5).toFixed(1)}
                  </span>
                </div>
                <div className="lp-spot-body">
                  <div className="lp-spot-cat">{spotlightJasa.category_name}</div>
                  <h3>{spotlightJasa.title}</h3>
                  <div className="lp-spot-foot">
                    <div className="lp-spot-person">
                      {spotlightJasa.seller_avatar ? (
                        <img src={resolveUploadUrl(spotlightJasa.seller_avatar)} alt="" decoding="async" />
                      ) : null}
                      <span>{spotlightJasa.seller_name}</span>
                      <VerifiedMark />
                    </div>
                    <strong>{rupiah(spotlightJasa.price)}</strong>
                  </div>
                </div>
              </Link>
            ) : null}

            <div className="lp-spot-row">
              {spotlightJob ? (
                <Link to={`/lowongan/${spotlightJob.id}`} className="lp-spot-job">
                  <div className="lp-spot-job-top">
                    <TypeIconMark type={spotlightJob.parent_type} variant="subtle" size={12} />
                    <span>{spotlightJob.category_name}</span>
                  </div>
                  <h4>{spotlightJob.title}</h4>
                  <div className="lp-spot-job-foot">
                    <strong>{rupiah(spotlightJob.budget)}</strong>
                    <span>{spotlightJob.applicant_count || 0} pelamar</span>
                  </div>
                </Link>
              ) : null}

              <div className="lp-spot-escrow">
                <span className="lp-spot-shield">
                  <Ico size={18} d={<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />} />
                </span>
                <div>
                  <strong>Dana aman di escrow</strong>
                  <p>Cair ke penyedia hanya setelah hasil kamu setujui.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CATEGORIES */}
        <section className="lp-section">
          <header className="lp-head">
            <div>
              <h2>Telusuri berdasarkan kategori</h2>
              <p>Layanan digital remote dan jasa fisik di kotamu.</p>
            </div>
            <Link to="/jasa" className="lp-more is-jasa">Semua kategori →</Link>
          </header>
          <div className="lp-cats">
            {CATS.map((c) => (
              <Link key={c.name} to={`/jasa?tipe=${c.code}&sub=${c.sub}`} className={`lp-cat is-${c.tone}`}>
                <div className="lp-cat-top">
                  <span className="lp-cat-ico"><Ico d={c.d} size={18} /></span>
                  <TypeIconMark type={c.code} variant="subtle" size={12} />
                </div>
                <strong>{c.name}</strong>
              </Link>
            ))}
          </div>
        </section>

        {/* LIVE FEATURED JASA */}
        {featuredJasa.length > 0 && (
          <section className="lp-section">
            <header className="lp-head">
              <div>
                <h2>Jasa pilihan rating tertinggi</h2>
                <p>Siap dipesan langsung dengan estimasi waktu dan harga transparan.</p>
              </div>
              <Link to="/jasa" className="lp-more is-jasa">
                Lihat semua {nfmt(stats.totalJasa)} jasa →
              </Link>
            </header>
            <div className="catalog-grid is-jasa lp-grid">
              {featuredJasa.map((item) => (
                <CatalogJasaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* LIVE FEATURED LOWONGAN */}
        {featuredJobs.length > 0 && (
          <section className="lp-section">
            <header className="lp-head">
              <div>
                <h2>Lowongan terbaru yang sedang dibuka</h2>
                <p>Ajukan penawaran terbaikmu langsung ke klien terverifikasi.</p>
              </div>
              <Link to="/lowongan" className="lp-more is-kerja">
                Lihat semua {nfmt(stats.totalLowongan)} lowongan →
              </Link>
            </header>
            <div className="catalog-grid is-kerja lp-grid">
              {featuredJobs.map((item) => (
                <CatalogKerjaCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}

        {/* ESCROW & DUAL-ROLE BAND (replaces repetitive 4-feature + 3-step template grids) */}
        <section className="lp-band">
          <div className="lp-band-escrow">
            <span className="lp-band-tag">Sistem Rekening Bersama</span>
            <h2>Transaksi tenang untuk klien maupun freelancer</h2>
            <p>
              Setiap pesanan dilindungi alur escrow otomatis, verifikasi KTP &amp; rekening berlapis, serta ruang chat khusus per listing agar brief dan revisi tetap jelas.
            </p>
            <div className="lp-flow">
              <div><em>1</em><span>Pesan / Lamar</span></div>
              <div><em>2</em><span>Dana ditahan escrow</span></div>
              <div><em>3</em><span>Disetujui &amp; cair</span></div>
            </div>
          </div>

          <div className="lp-band-actions">
            <Link to="/jasa" className="lp-action-card is-jasa">
              <span>Cari Jasa</span>
              <strong>Butuh proyek selesai cepat?</strong>
              <p>Temukan freelancer terverifikasi dengan ulasan nyata.</p>
              <em>Mulai cari jasa →</em>
            </Link>
            <Link to="/lowongan" className="lp-action-card is-kerja">
              <span>Cari Kerja</span>
              <strong>Punya keahlian untuk ditawarkan?</strong>
              <p>Lamar proyek sesuai keahlianmu dengan anggaran terbuka.</p>
              <em>Lihat lowongan terbuka →</em>
            </Link>
          </div>
        </section>

        <p className="lp-foot-note">Tolongin · Marketplace Jasa &amp; Kerja Indonesia</p>
      </div>
    </Layout>
  );
}
