/**
 * The dial as plain shapes with fixed colours, for pictures made on the
 * server (the link preview and the phone home-screen icon), where the
 * page's stylesheet is not there to colour it.
 */
const HOLES = Array.from({ length: 10 }, (_, i) => {
  const angle = ((-15 - i * 30) * Math.PI) / 180;
  return {
    cx: Math.round((32 + 20.5 * Math.cos(angle)) * 100) / 100,
    cy: Math.round((32 + 20.5 * Math.sin(angle)) * 100) / 100,
  };
});

export const KUMKUM = "#bf3520";
export const PAPER = "#f7efdc";
export const INK = "#2a211b";
export const INK_SOFT = "#5a4f41";
export const MARIGOLD_DEEP = "#8a4f00";

export function DialArt({ size, face = KUMKUM, holes = PAPER }: { size: number; face?: string; holes?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <circle cx="32" cy="32" r="31" fill={face} />
      {HOLES.map((hole) => (
        <circle key={`${hole.cx}-${hole.cy}`} cx={hole.cx} cy={hole.cy} r="4.4" fill={holes} />
      ))}
      <circle cx="32" cy="32" r="9.5" fill={holes} />
      <circle cx="32" cy="32" r="3" fill={face} />
      <rect x="48.5" y="41" width="9" height="3.6" rx="1.8" transform="rotate(32 53 42.8)" fill={holes} />
    </svg>
  );
}
