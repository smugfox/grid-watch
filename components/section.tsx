/** A console section: title, one plain line on how to read it, content, and one source line at the bottom. */
export function Section({
  title,
  help,
  source,
  aside,
  children,
  className = "",
}: {
  title: string;
  help?: string;
  source?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-w-0 flex-col gap-3 py-8 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="text-heading">{title}</h2>
        {aside}
      </div>
      {help && <p className="max-w-prose text-pretty">{help}</p>}
      {children}
      {source && <p className="text-small">{source}</p>}
    </section>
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
