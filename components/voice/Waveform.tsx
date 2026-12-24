/**
 * A drawn waveform. The bars come from a seed, so one clip always looks the
 * same, and they rise and fall in phrases the way speech does.
 */
export function waveBars(seed: number, count: number): number[] {
  let state = (seed * 2654435761) >>> 0 || 1;
  const next = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const bars: number[] = [];
  let phrase = 0.6;
  for (let i = 0; i < count; i++) {
    // A new phrase every few bars, with a breath between phrases.
    if (i % 7 === 0) phrase = 0.35 + next() * 0.65;
    const breath = i % 7 === 6 ? 0.35 : 1;
    const height = (0.25 + next() * 0.75) * phrase * breath;
    bars.push(Math.max(0.12, Math.min(1, height)));
  }
  return bars;
}

export function Waveform({
  seed,
  bars = 44,
  progress = 0,
  playing = false,
  className = "",
  playedClass = "bg-kumkum",
  restClass = "bg-ink/20",
}: {
  seed: number;
  bars?: number;
  /** 0 to 1: how much of the clip has been heard. */
  progress?: number;
  playing?: boolean;
  className?: string;
  playedClass?: string;
  restClass?: string;
}) {
  const heights = waveBars(seed, bars);
  const playedUpTo = Math.round(progress * bars);
  return (
    <div
      // On a phone every other bar is dropped, so the clip never forces the
      // page wider than the screen.
      className={`flex h-10 min-w-0 items-center gap-[3px] overflow-hidden [&>span:nth-child(even)]:hidden sm:[&>span:nth-child(even)]:block ${className}`}
      aria-hidden="true"
    >
      {heights.map((height, i) => {
        const played = i < playedUpTo;
        const head = playing && Math.abs(i - playedUpTo) <= 2;
        return (
          <span
            key={i}
            className={`min-w-[2px] max-w-[4px] flex-1 origin-center rounded-full transition-colors duration-200 ${played ? playedClass : restClass} ${head ? "animate-wave" : ""}`}
            style={{
              height: `${Math.round(height * 100)}%`,
              animationDelay: head ? `${(i % 5) * 90}ms` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
