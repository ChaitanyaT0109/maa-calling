import type { Member, Tone } from "@/lib/domain/types";

const tones: Record<Tone, string> = {
  kumkum: "bg-kumkum-tint text-kumkum-deep ring-kumkum/25",
  leaf: "bg-leaf-tint text-leaf ring-leaf/25",
  marigold: "bg-marigold-tint text-marigold-deep ring-marigold/40",
  ink: "bg-paper-deep text-ink ring-ink/15",
};

const sizes = {
  sm: "size-9 text-sm",
  md: "size-12 text-lg",
  lg: "size-16 text-2xl",
  xl: "size-24 text-4xl",
} as const;

/**
 * A person, shown by the first letters of what the family calls them,
 * in their own script. No photographs: nobody's face is needed to feel
 * who "అ" is.
 */
export function Avatar({
  member,
  size = "md",
  pulse = false,
  label,
  className = "",
}: {
  member: Member;
  size?: keyof typeof sizes;
  /** A soft ring that breathes outward, used while a line is open. */
  pulse?: boolean;
  /** Name for screen readers, in the reader's language. */
  label?: string;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {pulse ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ring rounded-full bg-current opacity-40"
        />
      ) : null}
      <span
        className={`relative inline-flex items-center justify-center rounded-full font-display font-semibold !leading-none ring-1 ${tones[member.tone]} ${sizes[size]}`}
        role="img"
        aria-label={label ?? member.name.en}
      >
        {member.initial}
      </span>
    </span>
  );
}
