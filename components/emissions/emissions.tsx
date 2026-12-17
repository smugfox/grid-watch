import type { Co2Source } from "@/lib/grid/types";
import { linePath, makeScale, Plot } from "../chart/plot";
import { num, time } from "../format";
import { LoadingBlock, NoData, Section } from "../section";
import type { View } from "../view";

const HEIGHT = "h-[260px]";

/** Fixed order, usually largest first. */
const SOURCES: { key: Co2Source; name: string }[] = [
  { key: "naturalGas", name: "Natural gas" },
  { key: "imports", name: "Imports" },
  { key: "biomass", name: "Biomass" },
  { key: "biogas", name: "Biogas" },
  { key: "geothermal", name: "Geothermal" },
  { key: "coal", name: "Coal" },
];

const HELP = "CO2 released to make this power. It climbs when more natural gas is burned.";

/** The CO2 rate that comes with the current supply mix. */
export function Emissions({ view }: { view: View | null }) {
  if (!view) {
    return (
      <Section title="Emissions" help={HELP}>
        <LoadingBlock className={HEIGHT} />
      </Section>
    );
  }
  const iv = view.day.intervals.filter((i) => i.co2Total !== null);
  const latest = iv.at(-1);
  if (!latest || latest.co2Total === null) {
    return (
      <Section title="Emissions" help={HELP}>
        <NoData className={HEIGHT}>CAISO&apos;s emissions report is missing. We check again every 5 minutes.</NoData>
      </Section>
    );
  }
  const s = makeScale(
    view.day.intervals,
    iv.flatMap((i) => [0, i.co2Total ?? 0]),
    5_000,
  );
  return (
    <Section title="Emissions" help={HELP} source={`Source: CAISO Today's Outlook, ${time(latest.t)}`}>
      <div>
        <p className="text-figure stretch-figure">{num(latest.co2Total)} mTCO2/h</p>
        <p>metric tons of CO2 per hour</p>
      </div>
      <Plot
        scale={s}
        unit=""
        now={latest.t}
        nowValue={latest.co2Total}
        className={HEIGHT}
        label={`CO2 rate across the day, ${num(latest.co2Total)} metric tons per hour at ${time(latest.t)}`}
      >
        <path
          d={linePath(iv, (i) => i.co2Total, s)}
          stroke="currentColor"
          style={{ strokeWidth: "var(--stroke-width-net-demand)" }}
        />
      </Plot>
      <dl>
        {SOURCES.map(({ key, name }) => {
          const v = latest.co2[key];
          return (
            <div key={key} className="flex h-row items-center justify-between border-t border-line">
              <dt>{name}</dt>
              <dd>
                {key === "imports" && v !== null && v < 0 && "Exporting, "}
                {v === null ? "No data" : num(v)}
              </dd>
            </div>
          );
        })}
      </dl>
    </Section>
  );
}
