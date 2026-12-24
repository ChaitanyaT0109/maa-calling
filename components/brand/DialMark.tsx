/**
 * The rotary dial: the brand mark, the loader, and the elder's one button.
 * Ten finger holes run anticlockwise from just above three o'clock, leaving
 * the gap at the lower right where the finger stop sits on a real phone.
 */
interface DialMarkProps {
  size?: number;
  className?: string;
  /** Colour of the holes; set it to whatever is behind the dial. */
  holeColor?: string;
  title?: string;
}

const HOLES = Array.from({ length: 10 }, (_, i) => {
  const angle = ((-15 - i * 30) * Math.PI) / 180;
  return {
    cx: Math.round((32 + 20.5 * Math.cos(angle)) * 100) / 100,
    cy: Math.round((32 + 20.5 * Math.sin(angle)) * 100) / 100,
  };
});

export function DialMark({
  size = 32,
  className,
  holeColor = "var(--color-paper)",
  title,
}: DialMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="32" cy="32" r="31" fill="currentColor" />
      {HOLES.map((hole) => (
        <circle
          key={`${hole.cx}-${hole.cy}`}
          cx={hole.cx}
          cy={hole.cy}
          r="4.4"
          fill={holeColor}
        />
      ))}
      <circle cx="32" cy="32" r="9.5" fill={holeColor} opacity="0.92" />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
      {/* Finger stop */}
      <rect
        x="48.5"
        y="41"
        width="9"
        height="3.6"
        rx="1.8"
        transform="rotate(32 53 42.8)"
        fill={holeColor}
      />
    </svg>
  );
}
