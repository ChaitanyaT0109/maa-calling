/**
 * The cord: the line an operator plugged in to join two callers.
 * It is the product's one idea drawn as a picture, so it appears wherever
 * two people are being connected: the hero, the connecting pop-up, the reply.
 *
 * It fills the width it is given and keeps its shape, so put it in a
 * flexible box between the two people it joins.
 */
export const CORD_PATH =
  "M 10 40 C 66 -4, 118 84, 174 40 S 282 -4, 338 40 S 446 84, 502 40 S 562 16, 590 40";

interface CordProps {
  /** Colour, as a text colour class. */
  className?: string;
  /** Draw the line in when it first appears. */
  draw?: boolean;
  /** Send a small pulse along the line, over and over: a voice on its way. */
  pulse?: boolean;
  /** Seconds for one trip. */
  pulseSeconds?: number;
}

export function Cord({
  className = "text-kumkum",
  draw = false,
  pulse = false,
  pulseSeconds = 2.6,
}: CordProps) {
  return (
    <svg
      viewBox="0 0 600 80"
      className={`block h-auto w-full overflow-visible ${className}`}
      aria-hidden="true"
    >
      <path
        d={CORD_PATH}
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d={CORD_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        className={draw ? "animate-draw" : undefined}
        style={draw ? ({ "--dash": 1 } as React.CSSProperties) : undefined}
      />
      {pulse ? (
        <circle r="10" fill="currentColor" className="cord-pulse">
          <animateMotion
            dur={`${pulseSeconds}s`}
            repeatCount="indefinite"
            path={CORD_PATH}
          />
        </circle>
      ) : null}
    </svg>
  );
}
