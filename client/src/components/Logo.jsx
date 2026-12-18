export default function Logo({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="brand__logo"
    >
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path
        d="M5 17H9.5L12.5 10L16.5 22L20 14L22.5 17H27"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="25.5" cy="7.5" r="2.5" fill="#34D399" />
    </svg>
  );
}
