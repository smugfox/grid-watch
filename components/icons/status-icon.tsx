import type { StatusLevel } from "@/lib/status";

/**
 * The four status icons. Each has its own outline shape, so the level reads
 * without color. Always place next to the level's word: the icon is hidden
 * from screen readers. `currentColor` draws it; the emergency mark is cut out.
 */
export function StatusIcon({ level, className }: { level: StatusLevel; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className} aria-hidden="true">
      {SHAPES[level]}
    </svg>
  );
}

const SHAPES: Record<StatusLevel, React.ReactNode> = {
  normal: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.3l2.8 2.7L16 9.6" />
    </>
  ),
  tight: (
    <>
      <path d="M12 3L22 21H2Z" strokeLinejoin="round" />
      <path d="M12 10v5M12 17v1.6" />
    </>
  ),
  emergency: (
    <path
      fill="currentColor"
      stroke="none"
      fillRule="evenodd"
      d="M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9ZM10.7 6.5v7h2.6v-7ZM10.7 15.5v2.3h2.6v-2.3Z"
    />
  ),
  delayed: (
    <>
      <circle cx="12" cy="12" r="9" strokeDasharray="3.6 2.2" />
      <path d="M12 7v5.5l3.5 2" />
    </>
  ),
};
