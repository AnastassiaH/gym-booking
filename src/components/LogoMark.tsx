// Значок-лого: та сама гантеля, що й у favicon (src/app/icon.svg)
export function LogoMark({ size = 24, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="32" height="32" rx="8" fill="#059669" />
      <g fill="#0a0a0a">
        <rect x="4" y="11" width="3.5" height="10" rx="1.5" />
        <rect x="8" y="7.5" width="4.5" height="17" rx="2" />
        <rect x="12" y="14.5" width="8" height="3" rx="1" />
        <rect x="19.5" y="7.5" width="4.5" height="17" rx="2" />
        <rect x="24.5" y="11" width="3.5" height="10" rx="1.5" />
      </g>
    </svg>
  );
}
