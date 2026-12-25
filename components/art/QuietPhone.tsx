/**
 * A telephone at rest on a table, drawn in the app's own colours. It stands
 * in wherever nothing has happened yet: no word from home, no call counted.
 */
export function QuietPhone({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 150 96"
      width="150"
      height="96"
      aria-hidden="true"
      className={className}
    >
      <rect x="14" y="78" width="122" height="5" rx="2.5" fill="var(--color-line)" />
      <rect x="28" y="83" width="5" height="11" fill="var(--color-line)" />
      <rect x="117" y="83" width="5" height="11" fill="var(--color-line)" />
      <path d="M38 78 46 46q2-6 8-6h42q6 0 8 6l8 32Z" fill="var(--color-leaf)" />
      <circle cx="75" cy="60" r="13" fill="var(--color-paper)" />
      <circle cx="75" cy="60" r="4" fill="var(--color-kumkum)" />
      <g fill="var(--color-leaf)">
        <circle cx="75" cy="51" r="1.8" />
        <circle cx="82.8" cy="55.5" r="1.8" />
        <circle cx="82.8" cy="64.5" r="1.8" />
        <circle cx="75" cy="69" r="1.8" />
        <circle cx="67.2" cy="64.5" r="1.8" />
        <circle cx="67.2" cy="55.5" r="1.8" />
      </g>
      <path
        className="quiet-ring"
        d="M34 34q0-12 14-12h54q14 0 14 12v6q0 3-3 3h-10q-3 0-3-3v-4q0-3-4-3H54q-4 0-4 3v4q0 3-3 3H37q-3 0-3-3Z"
        fill="var(--color-kumkum)"
      />
      <path
        d="M112 74q14 4 12-8-2-10 8-8"
        fill="none"
        stroke="var(--color-leaf)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
