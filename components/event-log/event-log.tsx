import { time } from "../format";
import { LoadingBlock, Section } from "../section";
import { StatusChip } from "../status-chip";
import type { Moment, View } from "../view";

const HELP = "What has happened so far, newest first.";

/** What has happened so far, newest first. Never anything after the clock. */
export function EventLog({ view }: { view: View | null }) {
  if (!view) {
    return (
      <Section side title="Event log" help={HELP}>
        <LoadingBlock className="h-24" />
      </Section>
    );
  }
  const alertSource = view.mode === "live" ? "CAISO alerts" : "CAISO Grid Emergencies History Report";
  // Things that happened together share one time.
  const groups: { t: string; moments: Moment[] }[] = [];
  for (const m of view.moments.toReversed()) {
    const last = groups.at(-1);
    if (last?.t === m.t) last.moments.push(m);
    else groups.push({ t: m.t, moments: [m] });
  }
  return (
    <Section
      side
      title="Event log"
      help={HELP}
      source={`${view.alertsInDay > 0 ? `Source for alerts: ${alertSource}. The rest is` : "Source:"} worked out from CAISO Today's Outlook.`}
    >
      {groups.length === 0 ? (
        <p>Nothing notable yet today.</p>
      ) : (
        <ol className="border-b border-line">
          {groups.map((g) => (
            <li key={g.t} className="grid gap-x-6 border-t border-line py-3 tablet:grid-cols-[6.5rem_1fr]">
              <time dateTime={g.t} className="text-small whitespace-nowrap tablet:text-body">
                {time(g.t)}
              </time>
              <ul className="flex flex-col gap-2">
                {g.moments.map((m) => (
                  <li key={m.text} className="grid gap-x-6 tablet:grid-cols-2">
                    <p className={m.alert ? "font-strong" : ""}>
                      {m.text}
                      {m.level && (
                        <>
                          {" "}
                          <StatusChip level={m.level} />
                        </>
                      )}
                      {m.value && <>, {m.value}</>}
                    </p>
                    {m.note && <p className="text-ink-muted">{m.note}</p>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Section>
  );
}
