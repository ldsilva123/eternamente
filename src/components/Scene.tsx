export default function Scene() {
  return (
    <svg
      viewBox="0 0 1200 420"
      style={{ width: "100%", display: "block", marginTop: 40 }}
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f5f5f7" stopOpacity="0" />
          <stop offset="1" stopColor="#dfe9e2" />
        </linearGradient>
        <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9cdbf" />
          <stop offset="1" stopColor="#a5bdad" />
        </linearGradient>
        <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fae9b" />
          <stop offset="1" stopColor="#7c9c88" />
        </linearGradient>
      </defs>
      <rect width="1200" height="420" fill="url(#sky)" />
      <circle cx="880" cy="120" r="46" fill="#f3e3bd" opacity=".85" />
      <path
        d="M0 260 Q 250 190 520 250 T 1200 230 V420 H0Z"
        fill="url(#hill1)"
      />
      <path
        d="M0 330 Q 300 270 600 320 T 1200 300 V420 H0Z"
        fill="url(#hill2)"
      />
      <g fill="#6f8f7b">
        <rect x="170" y="250" width="8" height="60" rx="3" />
        <ellipse cx="174" cy="232" rx="34" ry="46" />
        <rect x="1010" y="240" width="8" height="70" rx="3" />
        <ellipse cx="1014" cy="220" rx="40" ry="54" />
      </g>
      <g fill="#fff" opacity=".9">
        <ellipse cx="560" cy="330" rx="9" ry="3" />
        <circle cx="560" cy="326" r="4" fill="#e8c4c8" />
        <circle cx="640" cy="338" r="4" fill="#f3e3bd" />
        <circle cx="720" cy="328" r="4" fill="#e8c4c8" />
      </g>
    </svg>
  );
}
