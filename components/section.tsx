/**
 * A console section: title, one plain line on how to read it, content, and one source line.
 * `side` puts the words in the left third on desktop, for sections that are lists.
 */
export function Section({
  title,
  help,
  source,
  aside,
  side = false,
  children,
  className = "",
}: {
  title: string;
  help?: string;
  source?: string;
  aside?: React.ReactNode;
  side?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  if (side) {
    return (
      <section
        className={`flex min-w-0 flex-col gap-3 py-8 desktop:grid desktop:grid-cols-12 desktop:grid-rows-[auto_1fr] desktop:gap-x-6 ${className}`}
      >
        <div className="flex flex-col gap-3 desktop:col-span-4 desktop:pr-6">
          <h2 className="text-heading">{title}</h2>
          {help && <p className="max-w-prose text-pretty">{help}</p>}
        </div>
        <div className="min-w-0 desktop:col-span-8 desktop:row-span-2">{children}</div>
        {source && <Source text={source} className="desktop:col-span-4 desktop:pr-6" />}
      </section>
    );
  }
  return (
    <section className={`flex min-w-0 flex-col gap-3 py-8 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-heading">{title}</h2>
        {aside}
      </div>
      {help && <p className="max-w-prose text-pretty">{help}</p>}
      {children}
      {source && <Source text={source} />}
    </section>
  );
}

/** Keeps room for the longest time of day, so the line never wraps differently as the clock moves. */
function Source({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`grid text-small ${className}`}>
      <p className="[grid-area:1/1]">{text}</p>
      <p aria-hidden="true" className="invisible [grid-area:1/1]">
        {text.replace(/\b\d:\d\d/, "12:00")}
      </p>
    </div>
  );
}

/** The one number a section leads with, and what it counts. */
export function Figure({ value, children }: { value: React.ReactNode; children: React.ReactNode }) {
  return (
    <p>
      <span className="block text-figure stretch-figure">{value}</span>
      {children}
    </p>
  );
}

/** Holds a section's place while loading. No fake values and no shimmer. */
export function LoadingBlock({ className }: { className: string }) {
  return <div className={`flex items-center justify-center border border-line text-ink-muted ${className}`}>Loading</div>;
}

export function NoData({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col justify-center gap-1 border border-line bg-delayed-stripes p-4 ${className}`}>
      <p className="text-figure stretch-figure">No data</p>
      <p>{children}</p>
    </div>
  );
}

/** Page width and side margins for content inside a full-width field. */
export const CONTENT = "mx-auto w-full max-w-content px-4 tablet:px-8 desktop:px-16";
