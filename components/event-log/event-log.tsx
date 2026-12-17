import { time } from "../format";
import { LoadingBlock, Section } from "../section";
import type { View } from "../view";

const HELP = "What has happened so far, newest first.";

/** What has happened so far, newest first. Never anything after the clock. */
export function EventLog({ view }: { view: View | null }) {
  if (!view) {
    return (
      <Section title="Event log" help={HELP}>
        <LoadingBlock className="h-24" />
      </Section>
    );
  }
  const alertSource = view.mode === "live" ? "CAISO alerts" : "CAISO history report";
  return (
    <Section title="Event log" help={HELP} source="Rows without a source are worked out from CAISO Today's Outlook.">
      {view.moments.length === 0 ? (
        <p>Nothing notable yet today.</p>
      ) : (
        <ol>
          {view.moments.toReversed().map((m) => (
            <li
              key={m.t + m.text}
              className="grid gap-x-6 border-t border-line py-2 tablet:grid-cols-[96px_1fr_auto]"
            >
              <time dateTime={m.t} className="text-small tablet:text-body">
                {time(m.t)}
              </time>
              <span className={m.alert ? "font-strong" : ""}>
                {m.text}
                {m.value && <span className="font-regular">, {m.value}</span>}
              </span>
              <span className="text-small text-ink-muted">{m.alert && alertSource}</span>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
