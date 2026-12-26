/**
 * The one idea, drawn: a telephone line from her door to yours. A word
 * leaves her house as a light on the wire and a window lights up in the
 * city. Where motion is unwelcome the light rests half way along.
 */

/** The wire, from her eave over three poles to the flats. */
const WIRE = "M96 72 Q 130 84 170 46 Q 230 80 290 46 Q 345 78 400 46 Q 424 62 446 54";
const TIME = "5s";

export function TrunkLine({
  from,
  to,
  className = "",
}: {
  from: string;
  to: string;
  className?: string;
}) {
  return (
    <figure className={className}>
      <svg
        viewBox="0 0 520 168"
        role="img"
        aria-label={`A telephone line from a house in ${from} to a block of flats in ${to}. A light travels along the wire.`}
        className="block h-auto w-full"
      >
        {/* The ground, and the road between the two places. */}
        <path d="M0 146 H520" className="stroke-line" strokeWidth="2" />
        <path d="M0 158 H520" className="stroke-line" strokeWidth="1" strokeDasharray="10 12" />

        {/* Her house: tiled roof, a lit window, a muggu at the door. */}
        <g>
          <path d="M28 146 V88 H104 V146 Z" className="fill-card stroke-ink" strokeWidth="1.6" />
          <path d="M18 90 L66 54 L114 90" className="fill-none stroke-kumkum" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="56" y="110" width="20" height="36" rx="2" className="fill-leaf" />
          <circle cx="71" cy="129" r="1.6" className="fill-marigold" />
          <rect x="36" y="102" width="14" height="14" rx="1.5" className="fill-marigold-tint stroke-ink" strokeWidth="1.2" />
          <rect x="84" y="102" width="14" height="14" rx="1.5" className="fill-marigold stroke-ink" strokeWidth="1.2" />
          <g className="fill-none stroke-kumkum" strokeWidth="1.2" strokeLinecap="round">
            <path d="M58 156 Q66 150 74 156 Q66 162 58 156 Z" />
            <path d="M66 151 V161 M60 156 H72" />
          </g>
        </g>

        {/* Three poles carry the line. */}
        <g className="stroke-ink" strokeWidth="2.4" strokeLinecap="round">
          <path d="M170 146 V40 M160 46 H180" />
          <path d="M290 146 V40 M280 46 H300" />
          <path d="M400 146 V40 M390 46 H410" />
        </g>

        {/* The flats in the city. One window is yours. */}
        <g>
          <rect x="446" y="22" width="60" height="124" rx="2" className="fill-card stroke-ink" strokeWidth="1.6" />
          <g className="fill-paper-deep">
            <rect x="454" y="32" width="12" height="12" /><rect x="486" y="32" width="12" height="12" />
            <rect x="470" y="52" width="12" height="12" /><rect x="486" y="52" width="12" height="12" />
            <rect x="454" y="72" width="12" height="12" /><rect x="470" y="72" width="12" height="12" />
            <rect x="454" y="92" width="12" height="12" /><rect x="486" y="92" width="12" height="12" />
            <rect x="470" y="112" width="12" height="12" />
          </g>
          <g className="fill-marigold-tint">
            <rect x="470" y="32" width="12" height="12" /><rect x="486" y="72" width="12" height="12" />
            <rect x="470" y="92" width="12" height="12" />
          </g>
          {/* Your window: it lights when her word arrives. */}
          <rect x="454" y="52" width="12" height="12" className="fill-paper-deep" />
          <rect x="454" y="52" width="12" height="12" className="fill-marigold motion-reduce:hidden">
            <animate attributeName="opacity" dur={TIME} repeatCount="indefinite" values="0;0;1;1;0" keyTimes="0;0.6;0.68;0.94;1" />
          </rect>
          <rect x="454" y="52" width="12" height="12" className="hidden fill-marigold motion-reduce:block" />
        </g>

        {/* The line itself. */}
        <path d={WIRE} className="trunk-wire fill-none stroke-ink" strokeWidth="1.6" strokeLinecap="round" pathLength={1} />

        {/* Two birds on the wire. One shifts now and then. */}
        <g className="fill-ink">
          <g>
            <ellipse cx="218" cy="57" rx="6.5" ry="4.2" />
            <circle cx="223.5" cy="53" r="2.8" />
            <path d="M226 53 l4 1 l-4 1.4 Z" />
            <path d="M212 58 l-6 3 l6 0 Z" />
          </g>
          <g className="trunk-bird">
            <ellipse cx="244" cy="56.6" rx="6.5" ry="4.2" />
            <circle cx="238.5" cy="52.6" r="2.8" />
            <path d="M236 52.6 l-4 1 l4 1.4 Z" />
            <path d="M250 57.6 l6 3 l-6 0 Z" />
          </g>
        </g>

        {/* Her word, on its way. */}
        <g className="motion-reduce:hidden">
          <circle r="9" className="fill-marigold/30">
            <animateMotion dur={TIME} repeatCount="indefinite" path={WIRE} keyPoints="0;1;1" keyTimes="0;0.62;1" calcMode="linear" />
            <animate attributeName="opacity" dur={TIME} repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.06;0.58;0.64;1" />
          </circle>
          <circle r="4.5" className="fill-marigold stroke-ink" strokeWidth="1">
            <animateMotion dur={TIME} repeatCount="indefinite" path={WIRE} keyPoints="0;1;1" keyTimes="0;0.62;1" calcMode="linear" />
            <animate attributeName="opacity" dur={TIME} repeatCount="indefinite" values="0;1;1;0;0" keyTimes="0;0.06;0.58;0.64;1" />
          </circle>
        </g>
        <circle cx="290" cy="46" r="4.5" className="hidden fill-marigold stroke-ink motion-reduce:block" strokeWidth="1" />
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs font-medium text-ink-faint">
        <span>{from}</span>
        <span>{to}</span>
      </figcaption>
    </figure>
  );
}
