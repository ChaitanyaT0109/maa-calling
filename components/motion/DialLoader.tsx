import { DialMark } from "@/components/brand/DialMark";

/**
 * The waiting state: a rotary dial turning, the way one did while a trunk
 * call was being put through.
 */
export function DialLoader({
  label = "Putting you through",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-5 py-24 ${className}`}
    >
      <DialMark
        size={72}
        className="animate-[spin_2.4s_cubic-bezier(0.5,0.1,0.3,0.9)_infinite] text-kumkum"
      />
      <p className="font-display text-xl text-ink-soft">{label}</p>
    </div>
  );
}
