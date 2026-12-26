import { useId } from "react";

export default function TolonginLogo({ size = 32, className = "", style }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `tlg-bg-${uid}`;
  const sheenId = `tlg-sheen-${uid}`;
  const linkBId = `tlg-linkb-${uid}`;
  const maskAId = `tlg-maska-${uid}`;
  const maskBId = `tlg-maskb-${uid}`;
  const clipTopId = `tlg-cliptop-${uid}`;
  const clipBotId = `tlg-clipbot-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={{ flexShrink: 0, display: "block", ...style }}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="52%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id={sheenId} x1="10" y1="6" x2="48" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={linkBId} x1="20" y1="12" x2="52" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
        <clipPath id={clipTopId}>
          <rect x="-32" y="-32" width="64" height="32" />
        </clipPath>
        <clipPath id={clipBotId}>
          <rect x="-32" y="0" width="64" height="32" />
        </clipPath>
        <mask id={maskAId} maskUnits="userSpaceOnUse" x="-32" y="-32" width="64" height="64">
          <rect x="-32" y="-32" width="64" height="64" fill="white" />
          <rect x="-7" y="-9.2" width="28" height="18.4" rx="9.2" stroke="black" strokeWidth="9.4" fill="none" clipPath={`url(#${clipTopId})`} />
        </mask>
        <mask id={maskBId} maskUnits="userSpaceOnUse" x="-32" y="-32" width="64" height="64">
          <rect x="-32" y="-32" width="64" height="64" fill="white" />
          <rect x="-21" y="-9.2" width="28" height="18.4" rx="9.2" stroke="black" strokeWidth="9.4" fill="none" clipPath={`url(#${clipBotId})`} />
        </mask>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${sheenId})`} />

      <g transform="translate(32 32) rotate(-42)">
        <rect
          x="-7"
          y="-9.2"
          width="28"
          height="18.4"
          rx="9.2"
          stroke={`url(#${linkBId})`}
          strokeWidth="5.6"
          mask={`url(#${maskBId})`}
        />
        <rect
          x="-21"
          y="-9.2"
          width="28"
          height="18.4"
          rx="9.2"
          stroke="#ffffff"
          strokeWidth="5.6"
          mask={`url(#${maskAId})`}
        />
        <circle cx="0" cy="0" r="2.75" fill="#ffffff" />
      </g>
    </svg>
  );
}
