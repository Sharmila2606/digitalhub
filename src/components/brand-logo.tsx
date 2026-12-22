type BrandLogoProps = {
  inverse?: boolean;
  compact?: boolean;
  showName?: boolean;
  className?: string;
};

export function BrandLogo({
  inverse = false,
  compact = false,
  showName = true,
  className = "",
}: BrandLogoProps) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 40 40"
        className="size-9 shrink-0"
        fill="none"
      >
        <defs>
          <linearGradient
            id="digitalhub-mark-gradient"
            x1="5"
            y1="4"
            x2="35"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#2563EB" />
            <stop offset="1" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <path
          d="M20 3.5 34.3 11.75v16.5L20 36.5 5.7 28.25v-16.5L20 3.5Z"
          stroke="url(#digitalhub-mark-gradient)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M13 20h14M20 13v14"
          stroke="url(#digitalhub-mark-gradient)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="13" cy="20" r="3" fill="#2563EB" />
        <circle cx="27" cy="20" r="3" fill="#4F46E5" />
        <circle cx="20" cy="13" r="3" fill="#3B5FEA" />
        <circle cx="20" cy="27" r="3" fill="#4F46E5" />
        <circle cx="20" cy="20" r="2.2" fill={inverse ? "#0F172A" : "white"} />
      </svg>
      {showName && (
        <span
          className={`${compact ? "text-[15px]" : "text-xl"} font-bold tracking-tight ${inverse ? "text-white" : "text-slate-900"}`}
        >
          DigitalHub
        </span>
      )}
    </div>
  );
}
