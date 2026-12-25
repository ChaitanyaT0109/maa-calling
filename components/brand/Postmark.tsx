import { useId } from "react";

/**
 * A postmark, as on a letter from home: where the word came from, and when.
 */
export function Postmark({
  place,
  date,
  size = 92,
  className = "",
}: {
  place: string;
  date: string;
  size?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <svg
      width={size * 1.45}
      height={size}
      viewBox="0 0 174 120"
      className={className}
      role="img"
      aria-label={`Postmark: ${place}, ${date}`}
    >
      <defs>
        <path id={`${id}-top`} d="M 16 60 A 44 44 0 0 1 104 60" />
        <path id={`${id}-bottom`} d="M 20 60 A 40 40 0 0 0 100 60" />
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="60" cy="60" r="54" />
        <circle cx="60" cy="60" r="33" strokeWidth="1.2" />
        {/* Cancellation waves running off the edge */}
        {[38, 49, 60, 71, 82].map((y) => (
          <path
            key={y}
            d={`M 118 ${y} q 7 -5 14 0 t 14 0 t 14 0 t 14 0`}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        ))}
      </g>
      <g
        fill="currentColor"
        fontFamily="var(--font-figtree), system-ui, sans-serif"
        fontWeight="700"
      >
        <text fontSize="9.5" letterSpacing="2.2">
          <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">
            {place}
          </textPath>
        </text>
        <text fontSize="7.5" letterSpacing="2">
          <textPath
            href={`#${id}-bottom`}
            startOffset="50%"
            textAnchor="middle"
            dominantBaseline="hanging"
          >
            MAA CALLING
          </textPath>
        </text>
        <text x="60" y="58" fontSize="9" textAnchor="middle" letterSpacing="0.6">
          {date.split(" ").slice(0, 2).join(" ")}
        </text>
        <text x="60" y="70" fontSize="9" textAnchor="middle" letterSpacing="0.6">
          {date.split(" ").slice(2).join(" ")}
        </text>
      </g>
    </svg>
  );
}
