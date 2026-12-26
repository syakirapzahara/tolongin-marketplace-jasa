import { useId } from "react";

export default function TolonginLogo({ size = 32, className = "", style }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `tlg-bg-${uid}`;
  const sheenId = `tlg-sheen-${uid}`;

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
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${sheenId})`} />
      <path
        d="M17 22.5C22.5 18.2 41.5 18.2 47 22.5"
        stroke="#ffffff"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M32 20.5V45.5"
        stroke="#ffffff"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <circle cx="44.5" cy="39.5" r="4.5" fill="#bae6fd" />
    </svg>
  );
}
