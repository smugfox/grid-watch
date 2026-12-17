import type { Interval } from "@/lib/grid/types";
import { bandPath, GUTTER, linePath, makeScale, Plot, PlotLabel } from "../chart/plot";
import { mw, time, timeRange } from "../format";
import { LoadingBlock, NoData, Section } from "../section";
import { fillsScreen, type View } from "../view";
import { eveningRamp } from "./ramp";

const HEIGHT = "h-[260px] desktop:h-[340px]";
const demandForecast = (iv: Interval) => iv.demandForecastHA ?? iv.demandForecastDA;

const HELP =
  "The top line is the power CAISO expects to have. The thick line is the power in use. The closer they get, the less there is to spare.";
const HELP_NO_CAPACITY =
  "The thick line is the power in use. The thin line is what is left to cover after solar and wind.";

/** Demand and net demand against forecast capacity, and the ramp between them. */
export function Curves({ view }: { view: View | null }) {
  if (!view) {
    return (
      <Section title="Today's curves" help={HELP}>
        <LoadingBlock className={HEIGHT} />
      </Section>
    );
  }
  const { day, now, status, alerts, mode } = view;
  const title = mode === "live" ? "Today's curves" : "The day's curves";
  const iv = day.intervals;
  const asOf = status.asOf ?? now;
  const current = iv.find((i) => i.t === asOf);
  if (!current) {
    return (
      <Section title={title}>
        <NoData className={HEIGHT}>CAISO has no demand data for today yet.</NoData>
      </Section>
    );
  }

  const onRed = fillsScreen(status);
  const color = (token: string) => (onRed ? "var(--color-on-emergency)" : `var(--color-chart-${token})`);
  const reserve = `var(--color-chart-reserve${onRed ? "-on-emergency" : ""})`;
  const future = iv.filter((i) => Date.parse(i.t) >= Date.parse(asOf));
  const values = iv
    .flatMap((i) => [i.demand, demandForecast(i), i.netDemand, i.netDemandForecast, i.raCapacity])
    .filter((v): v is number => v !== null);
  const s = makeScale(iv, values);
  const hasCapacity = iv.some((i) => i.raCapacity !== null);
  const hasNetForecast = iv.some((i) => i.netDemandForecast !== null);
  const ramp = eveningRamp(iv, asOf);

  // Names sit at the left, over the quiet night hours, where no lines cross.
  const night = iv.slice(0, Math.floor(iv.length * 0.22));
  const known = (get: (i: Interval) => number | null) => night.map(get).filter((v): v is number => v !== null);
  const demandNight = known((i) => i.demand);
  const netNight = known((i) => i.netDemand);
  const capacityNight = known((i) => i.raCapacity);

  return (
    <Section
      title={title}
      help={hasCapacity ? HELP : HELP_NO_CAPACITY}
      source={`Source: CAISO Today's Outlook, ${time(asOf)}`}
      aside={
        ramp && (
          <p className="text-small">
            <span className="font-strong">Evening ramp</span>: net demand rises {mw(ramp.rise)},{" "}
            {timeRange(ramp.from, ramp.to)}
            {ramp.forecast && " (forecast)"}
          </p>
        )
      }
    >
      <Plot
        scale={s}
        unit="MW"
        now={asOf}
        nowValue={current.demand}
        className={HEIGHT}
        onRed={onRed}
        label={`Demand is ${mw(current.demand ?? 0)} at ${time(asOf)}. ${status.reason}`}
        labels={
          <>
            {capacityNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.max(...capacityNight.slice(0, 48)))} align="left">
                <span className="tablet:hidden">Capacity</span>
                <span className="hidden tablet:inline">Forecast capacity</span>
              </PlotLabel>
            )}
            {demandNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.max(...demandNight))} align="left" className="font-strong">
                Demand
              </PlotLabel>
            )}
            {netNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.min(...netNight))} place="below" align="left">
                Net demand
              </PlotLabel>
            )}
            {ramp && (
              <PlotLabel x={(s.x(ramp.from) + s.x(ramp.to)) / 2} y={100} className="hidden tablet:block">
                Ramp
              </PlotLabel>
            )}
          </>
        }
      >
        {ramp && (
          <path
            d={`M${s.x(ramp.from) * 10} 0V1000H${s.x(ramp.to) * 10}V0Z`}
            fill="currentColor"
            fillOpacity={0.05}
          />
        )}
        <path
          d={bandPath(
            iv,
            (i) =>
              i.raCapacity !== null && i.reserveRequirement !== null
                ? [i.raCapacity, i.raCapacity - i.reserveRequirement]
                : null,
            s,
          )}
          fill={reserve}
        />
        <path
          d={linePath(iv, (i) => i.raCapacity, s)}
          stroke={color("capacity")}
          style={{ strokeWidth: "var(--stroke-width-capacity)" }}
        />
        <path
          d={linePath(iv, (i) => i.netDemand, s)}
          stroke={color("net-demand")}
          style={{ strokeWidth: "var(--stroke-width-net-demand)" }}
        />
        <path
          d={linePath(future, (i) => i.netDemandForecast, s)}
          stroke={color("net-demand")}
          strokeLinecap={onRed ? "round" : "butt"}
          style={{
            strokeWidth: "var(--stroke-width-forecast)",
            strokeDasharray: onRed ? "var(--dash-net-demand-on-emergency)" : "var(--dash-forecast)",
          }}
        />
        <path
          d={linePath(iv, (i) => i.demand, s)}
          stroke={color("demand")}
          style={{ strokeWidth: "var(--stroke-width-demand)" }}
        />
        <path
          d={linePath(future, demandForecast, s)}
          stroke={color("demand")}
          style={{ strokeWidth: "var(--stroke-width-forecast)", strokeDasharray: "var(--dash-forecast)" }}
        />
      </Plot>

      {alerts.length > 0 && (
        <div className={`${GUTTER} flex flex-col gap-3 text-axis`}>
          <h3 className="font-strong">When each alert {mode === "live" ? "is" : "was"} in effect</h3>
          {alerts.slice(0, 3).map((a) => {
            const from = s.x(a.start);
            const to = a.end ? s.x(a.end) : 100;
            // The name sits on its bar, lined up with whichever end leaves it room.
            const side = to > 50 ? { right: `${100 - to}%` } : { left: `${from}%` };
            return (
              <div key={a.id} className="relative h-8">
                <p className="absolute top-0 whitespace-nowrap" style={side}>
                  {a.label}
                  <span className="hidden tablet:inline">, {timeRange(a.start, a.end)}</span>
                </p>
                <div
                  className="absolute bottom-0 h-2 bg-current"
                  style={{ left: `${from}%`, width: `${to - from}%` }}
                />
              </div>
            );
          })}
        </div>
      )}

      <ul className="flex flex-wrap gap-x-6 gap-y-1 text-small">
        <li>Solid: measured</li>
        <li>{onRed && hasNetForecast ? "Dashed and dotted" : "Dashed"}: hour-ahead forecast</li>
        <li>{hasCapacity ? "Band under capacity: reserves CAISO must hold" : "No capacity forecast for this day"}</li>
        {!hasNetForecast && <li>No net demand forecast for this day</li>}
      </ul>
    </Section>
  );
}
