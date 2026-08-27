// Vector re-creations of the two brand marks used across the app (login
// screen, sidebar header, printed invoices). Using inline SVG instead of
// raster files keeps them pixel-sharp at any size — crucial for print — and
// avoids shipping large image assets.

export function UmmaLogo({ size = 48, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-label="Umma Dental Bureau"
    >
      <circle cx="50" cy="50" r="48" fill="#0f2148" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="#ffffff" strokeWidth="1.4" />
      <path
        d="M50 27c-4.2 0-7 2.4-9.3 2.4-2.3 0-4.6-1.7-7.4-1.7-5.2 0-9.8 4.3-9.8 11.4 0 8.7 6.4 20.6 10.6 20.6 2.3 0 3.4-1.6 6.6-1.6 3.2 0 4 1.6 6.6 1.6 2.3 0 4-1.9 5.6-4.4-3.9-1.9-6-5.7-6-9.9 0-3.5 1.7-6.2 4.2-7.9-1.4-2-3.6-3.4-6.1-3.4-1.1 0-1.1.5-2 .5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(1 3) scale(1.05)"
      />
      <path
        d="M32 40c0-6 4-10.5 9-10.5 2.4 0 4.4 1.5 6.6 1.5 1.8 0 4-1.5 8-1.5 5.4 0 9.6 4.6 9.6 11 0 9-6.6 22-11 22-2.4 0-3.4-1.6-6.7-1.6-3.2 0-4.3 1.6-6.6 1.6-4.5 0-9-13-9-22.5z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M62 32c3-2 6.5-3 9.5-1"
        fill="none"
        stroke="#c0455a"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <text
        x="50"
        y="72"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="15.5"
        fontWeight="700"
        fill="#ffffff"
        letterSpacing="1.5"
      >
        UMMA
      </text>
      <text
        x="50"
        y="82"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontSize="6.4"
        fontWeight="600"
        fill="#ffffff"
        letterSpacing="2"
      >
        DENTAL BUREAU
      </text>
    </svg>
  );
}

export function MonoImplantLogo({
  size = 48,
  variant = "iraq",
  className,
}: {
  size?: number;
  variant?: "plain" | "iraq";
  className?: string;
}) {
  const width = size * (variant === "iraq" ? 3.4 : 2.6);
  return (
    <svg
      width={width}
      height={size}
      viewBox={`0 0 ${variant === "iraq" ? 340 : 260} 100`}
      className={className}
      role="img"
      aria-label="Mono Implant Iraq"
    >
      {/* tooth outline */}
      <path
        d="M40 18c-8 0-14 5-14 13 0 4 1.4 7 1.4 11 0 9 3 22 7.6 22 3 0 3.6-4.4 5-4.4s2 4.4 5 4.4c4.6 0 7.6-13 7.6-22 0-4 1.4-7 1.4-11 0-8-6-13-14-13z"
        fill="none"
        stroke="#a9b0b6"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* red swoosh */}
      <path
        d="M20 34c6 10 24 14 38 6"
        fill="none"
        stroke="#d3273e"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* clover / four-leaf mark */}
      <g fill="#1f7a4c">
        <circle cx="34" cy="32" r="5.2" />
        <circle cx="45" cy="32" r="5.2" />
        <circle cx="34" cy="42" r="5.2" />
        <circle cx="45" cy="42" r="5.2" />
      </g>
      {/* implant screw */}
      <path
        d="M39.5 46v9M35 48h9M35 51.5h9M35.5 55h8M36 58.5h7M36.5 62h6M37 66h5"
        stroke="#7d8790"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M40 66l-2 8h4l-2-8z" fill="#7d8790" />

      <text
        x="72"
        y="42"
        fontFamily="Arial, sans-serif"
        fontSize="30"
        fontWeight="700"
        fill="#1f7a4c"
        letterSpacing="1"
      >
        MONO
      </text>
      <text
        x="72"
        y="68"
        fontFamily="Arial, sans-serif"
        fontSize="21"
        fontWeight="600"
        fill="#5b6670"
        letterSpacing="2"
      >
        IMPLANT
        {variant === "iraq" && (
          <tspan fill="#d3273e" dx="6">
            IRAQ
          </tspan>
        )}
      </text>
    </svg>
  );
}

export function BrandLockup({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className ?? ""}`}>
      <UmmaLogo size={size} />
      <div className="h-8 w-px bg-slate-300" />
      <MonoImplantLogo size={size * 0.6} />
    </div>
  );
}
