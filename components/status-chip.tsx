import type { StatusLevel } from "@/lib/status";
import { StatusIcon } from "./icons/status-icon";

export const LEVEL_WORDS: Record<StatusLevel, string> = {
  normal: "Normal",
  tight: "Tight",
  emergency: "Emergency",
  delayed: "Delayed",
};

const FIELDS: Record<StatusLevel, string> = {
  normal: "bg-page",
  tight: "bg-tight text-on-tight",
  emergency: "bg-emergency text-on-emergency",
  delayed: "bg-delayed-stripes",
};

/** A level inside running text: its color, its icon and its word. A small piece of the flag. */
export function StatusChip({ level }: { level: StatusLevel }) {
  return (
    <span className={`inline-flex items-center gap-1 border align-middle border-ink px-2 font-strong ${FIELDS[level]}`}>
      <StatusIcon level={level} className="size-[1em] shrink-0" />
      {LEVEL_WORDS[level]}
    </span>
  );
}
