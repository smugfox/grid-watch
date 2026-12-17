"use client";

import type { Co2Source } from "@/lib/grid/types";
import { linePath, makeScale, Plot } from "../chart/plot";
import { num, time } from "../format";
import { Figure, LoadingBlock, NoData, Section } from "../section";
import { Ticking } from "../ticking";
import type { View } from "../view";

const HEIGHT = "h-[260px]";

/** Everything but gas and imports. Together they stay small. */
const OTHERS: Co2Source[] = ["biomass", "biogas", "geothermal", "coal"];

const HELP = "The CO2 released to make this power. It climbs when more natural gas is burned.";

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
  const high = iv.reduce((a, b) => ((b.co2Total ?? 0) > (a.co2Total ?? 0) ? b : a));
  const others = OTHERS.map((k) => latest.co2[k]).filter((v) => v !== null);
  return (
    <Section title="Emissions" help={HELP} source={`Source: CAISO Today's Outlook, ${time(latest.t)}`}>
      <Figure value={<Ticking value={latest.co2Total} />}>metric tons of CO2 per hour</Figure>
      <Plot
        scale={s}
        unit="tons"
        gutter="ml-[88px]"
        now={latest.t}
        nowValue={latest.co2Total}
        className={HEIGHT}
        label={`CO2 rate across the day, ${num(latest.co2Total)} metric tons per hour at ${time(latest.t)}`}
        sofar={
          <path
            d={linePath(iv, (i) => i.co2Total, s)}
            stroke="currentColor"
            style={{ strokeWidth: "var(--stroke-width-net-demand)" }}
          />
        }
      />
      <dl>
        <Row name="Natural gas" value={latest.co2.naturalGas} />
        <Row name="Imports" value={latest.co2.imports} word="Exporting" />
        <Row name="Everything else" value={others.length > 0 ? others.reduce((a, b) => a + b, 0) : null} />
        <Row name={`High so far, ${time(high.t)}`} value={high.co2Total} />
      </dl>
    </Section>
  );
}

function Row({ name, value, word }: { name: string; value: number | null; word?: string }) {
  return (
    <div className="flex min-h-row items-center justify-between gap-x-4 border-t border-line">
      <dt>{name}</dt>
      <dd className="text-right whitespace-nowrap">
        {word && value !== null && value < 0 && `${word}, `}
        {value === null ? "No data" : `${num(value)} tons`}
      </dd>
    </div>
  );
}
