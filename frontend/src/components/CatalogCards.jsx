import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { rupiah, timeAgo, applyWindowLabel, isJobUrgent, stripJobSkills, jobStatusLabel } from "../utils/format.js";
import { getFirstCoverUrl, JASA_COVER_FALLBACK, resolveUploadUrl } from "../utils/media.js";

export function TypeIconMark({ type, variant = "inline", size = 13 }) {
  const isDigital = String(type || "").toUpperCase() === "DIGITAL";
  const label = isDigital ? "Digital (Remote)" : "Fisik (Di Lokasi)";

  return (
    <span
      className={`type-icon-mark is-${variant} ${isDigital ? "is-digital" : "is-physical"}`}
      title={label}
      aria-label={label}
    >
      {isDigital ? (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ) : (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      )}
    </span>
  );
}

export function VerifiedMark({ tone = "jasa" }) {
  return (
    <svg
      className="catalog-verified"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      aria-label="Terverifikasi"
      style={tone === "kerja" ? { color: "#7c3aed" } : undefined}
    >
      <path fill="currentColor" d="M12 2l2.4 2.1 3.2-.4.9 3.1 2.9 1.5-1.3 3L22 14l-2 2.7.4 3.2-3.1.9-1.5 2.9-3-.9L12 22l-1.8-2.2-3 .9-1.5-2.9-3.1-.9.4-3.2L1 14l1.9-2.7-1.3-3 2.9-1.5.9-3.1 3.2.4L12 2zm-1.2 13.3l5.7-5.7-1.4-1.4-4.3 4.3-2.1-2.1-1.4 1.4 3.5 3.5z" />
    </svg>
  );
}

export function CatalogJasaCard({ item }) {
  const { user } = useAuth() || {};
  const isMine = user && Number(item.seller_id) === Number(user.id);
  const sellerName = item.seller_name || item.name || "Freelancer";
  const coverSrc = getFirstCoverUrl(item.cover_image_url) || JASA_COVER_FALLBACK;
  const rating = Number(item.seller_rating);
  const reviewCount = Number(item.seller_review_count) || 0;
  const doneCount = Number(item.completed_count) || 0;
  const location = item.seller_city || item.city || (item.parent_type === "DIGITAL" ? "Remote" : "Indonesia");
  const verified = item.seller_ktp_status === "APPROVED";

  return (
    <div className="catalog-card-link">
      <article className="jasa-card-futuristic catalog-card-shell">
        <Link to={`/jasa/${item.id}`} className="catalog-card-stretch" aria-label={item.title} />
        <div className="jasa-card-thumb-wrap">
          <img
            src={coverSrc}
            alt={item.title}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              if (e.currentTarget.src !== JASA_COVER_FALLBACK) {
                e.currentTarget.src = JASA_COVER_FALLBACK;
              }
            }}
          />
          <TypeIconMark type={item.parent_type} variant="overlay" size={13} />
          {item.is_active === false || item.is_active === 0 ? (
            <span className="catalog-inactive-overlay">Disembunyikan</span>
          ) : null}
        </div>
        <div className="catalog-card-body">
          <div className="catalog-card-topline">
            <span>{item.category_name || "Jasa"}</span>
            <span>{item.delivery_days || 1} hari</span>
          </div>
          <h3 className="catalog-card-title">{item.title}</h3>
          <Link to={`/profile/${item.seller_id}`} className="catalog-seller-row catalog-seller-link">
            {item.seller_avatar ? (
              <img src={resolveUploadUrl(item.seller_avatar)} alt="" className="catalog-avatar" />
            ) : (
              <span className="catalog-avatar-fallback is-jasa">{sellerName[0]?.toUpperCase() || "F"}</span>
            )}
            <span className="catalog-seller-name">{sellerName}</span>
            {verified && <VerifiedMark />}
            {isMine && <span className="catalog-mine-pill is-jasa">Milik saya</span>}
          </Link>
          <div className="catalog-meta-row">
            <span className="catalog-meta-item">{location}</span>
            <span className="catalog-meta-dot" aria-hidden="true">·</span>
            <span className="catalog-meta-item">
              {doneCount > 0 ? `${doneCount} selesai` : timeAgo(item.created_at)}
            </span>
          </div>
        </div>
        <div className="catalog-card-footer">
          <div className="catalog-rating">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="#eab308" aria-hidden="true">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            {rating > 0 ? rating.toFixed(1) : "Baru"}
            {reviewCount > 0 ? <em>({reviewCount})</em> : null}
          </div>
          <div className="catalog-price-block">
            <strong className="catalog-price">{rupiah(item.price)}</strong>
          </div>
        </div>
      </article>
    </div>
  );
}

export function CatalogKerjaCard({ item }) {
  const { user } = useAuth() || {};
  const isMine = user && Number(item.buyer_id) === Number(user.id);
  const posterName = item.buyer_name || item.poster_name || "Klien";
  const location = item.city || item.buyer_city || (item.parent_type === "DIGITAL" ? "Remote" : "Indonesia");
  const verified = item.poster_ktp_status === "APPROVED";
  const snippet = stripJobSkills(item.description || "").replace(/\s+/g, " ").trim();
  const jobClosed = item.status && item.status !== "OPEN";
  const hidden = item.is_active === false || item.is_active === 0;
  const urgent = isJobUrgent(item);
  const deadlineText = applyWindowLabel(item.deadline, urgent);

  return (
    <div className="catalog-card-link">
      <article className="kerja-card-futuristic catalog-card-shell">
        <Link to={`/lowongan/${item.id}`} className="catalog-card-stretch" aria-label={item.title} />
        <div className="catalog-card-body">
          <div className="catalog-kerja-top">
            <span className="catalog-kerja-kicker">
              <TypeIconMark type={item.parent_type} variant="subtle" size={12} />
              <span>{item.category_name || "Lowongan"}</span>
            </span>
            <div className="catalog-kerja-badges">
              {urgent ? <span className="tag-pill-urgent">Urgent</span> : null}
              {hidden ? <span className="tag-pill-sub">Disembunyikan</span> : null}
              {jobClosed ? <span className="tag-pill-sub">{jobStatusLabel(item.status)}</span> : null}
            </div>
          </div>

          <h3 className="catalog-card-title">{item.title}</h3>
          {snippet ? <p className="catalog-snippet is-kerja">{snippet}</p> : null}

          <Link to={`/profile/${item.buyer_id}`} className="catalog-seller-row catalog-seller-link">
            {item.poster_avatar ? (
              <img src={resolveUploadUrl(item.poster_avatar)} alt="" className="catalog-avatar" />
            ) : (
              <span className="catalog-avatar-fallback is-kerja">{posterName[0]?.toUpperCase() || "K"}</span>
            )}
            <span className="catalog-seller-name">{posterName}</span>
            {verified && <VerifiedMark tone="kerja" />}
            {isMine && <span className="catalog-mine-pill is-kerja">Milik saya</span>}
          </Link>

          <div className="catalog-meta-row">
            <span className="catalog-meta-item">{location}</span>
            <span className="catalog-meta-dot" aria-hidden="true">·</span>
            <span className="catalog-meta-item">{timeAgo(item.created_at)}</span>
          </div>
        </div>
        <div className="catalog-card-footer is-kerja">
          <div className="catalog-price-block">
            <span className="catalog-price-label">Anggaran</span>
            <strong className="catalog-price is-kerja">{rupiah(item.budget)}</strong>
          </div>
          <div className="catalog-kerja-meta">
            <span>{Number(item.applicant_count) || 0} pelamar</span>
            {deadlineText ? (
              <span className={urgent ? "is-urgent" : "is-subtle"}>{deadlineText}</span>
            ) : null}
          </div>
        </div>
      </article>
    </div>
  );
}
