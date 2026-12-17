import type { Metadata } from "next";
import { pacificToUtc } from "@/lib/caiso/time";
import { dayLevels } from "@/lib/grid/moments";
import { getReplayDay } from "@/lib/grid/replay-store";
import { num, time } from "@/components/format";
import { StatusIcon } from "@/components/icons/status-icon";

/**
 * The link preview card, 1200 by 630. Not linked from the site: scripts/og-image.sh opens it in
 * headless Chrome and saves app/opengraph-image.png, so the card uses the site's own fonts.
 *
 * It shows a real, dated moment so it can't pass for live data: Sep 6, 2022 at 6:05 pm, when
 * demand ran furthest over CAISO's capacity forecast during the EEA 3.
 */
export const metadata: Metadata = { robots: { index: false } };

const DATE = "2022-09-06";
const AT = pacificToUtc(DATE, "18:05")!;
const DAY_MS = 24 * 60 * 60 * 1000;

export default async function OgCard() {
  const stored = await getReplayDay(DATE);
  if (!stored) throw new Error(`${DATE} isn't stored`);
  const iv = stored.day.intervals.find((i) => i.t === AT);
  if (iv?.demand == null || iv.raCapacity == null) throw new Error(`no reading at ${AT}`);
  const over = iv.demand - iv.raCapacity;
  const at = Date.parse(AT);
  const step = stored.alerts.some((a) => a.level === "eea_3" && Date.parse(a.start) <= at && (!a.end || Date.parse(a.end) > at))
    ? 3
    : null;
  if (step !== 3) throw new Error("expected the EEA 3 to be in effect");

  const start = Date.parse(pacificToUtc(DATE, "00:00")!);
  const x = (iso: string) => Math.min(100, Math.max(0, ((Date.parse(iso) - start) / DAY_MS) * 100));
  const { stretches } = dayLevels(stored.day, stored.alerts);

  return (
    <div className="flex h-[630px] w-[1200px] flex-col overflow-hidden bg-emergency text-page">
      <div className="flex grow flex-col px-16 pt-12">
        <div className="flex items-baseline justify-between text-[26px]">
          <p className="font-strong">Grid Watch</p>
          <p>Replay, Sep 6, 2022, {time(AT)}</p>
        </div>
        <p className="mt-8 flex items-center gap-4 text-[56px] leading-none font-strong">
          <StatusIcon level="emergency" className="size-[1em]" />
          Emergency
          <span className="text-[30px]">step {step} of 3</span>
        </p>
        <p className="mt-2 flex items-end gap-6">
          <span className="text-[260px] leading-[0.9] font-[750] stretch-glance">{num(over)}</span>
          <span className="pb-6 text-[44px] leading-[1.05] font-strong stretch-glance">
            MW over
            <br />
            forecast capacity
          </span>
        </p>
      </div>
      <div className="flex items-center gap-12 bg-page px-16 py-8 text-ink">
        <div className="grow">
          <div className="relative h-6">
            <div className="absolute inset-x-0 top-1/2 border-t border-ink" />
            {stretches.map((s) =>
              s.level === "tight" || s.level === "emergency" ? (
                <div
                  key={s.from}
                  className={`absolute top-1/2 -translate-y-1/2 border border-ink ${s.level === "tight" ? "h-2 bg-tight" : "h-4 bg-emergency"}`}
                  style={{ left: `${x(s.from)}%`, width: `${x(s.to) - x(s.from)}%` }}
                />
              ) : null,
            )}
            <div
              className="absolute top-1/2 size-6 -translate-1/2 rounded-round border-2 border-ink bg-page"
              style={{ left: `${x(AT)}%` }}
            />
          </div>
          <div className="relative mt-1 flex justify-between text-[18px]">
            <span>12 am</span>
            <span className="absolute -translate-x-1/2 font-strong" style={{ left: `${x(AT)}%` }}>
              {time(AT)}
            </span>
            <span>12 am</span>
          </div>
        </div>
        <p className="text-right text-[22px] leading-snug">
          California&apos;s power grid, live and replayed
          <br />
          <span className="font-strong">gridwatch.mrkitsune.com</span>
        </p>
      </div>
    </div>
  );
}
