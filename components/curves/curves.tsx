"use client";

import type { Interval } from "@/lib/grid/types";
import { alertMeaning, alertSource } from "../alerts";
import type { Glide } from "../chart/glide";
import { bandPath, GUTTER, linePath, makeScale, Plot, PlotLabel } from "../chart/plot";
import { mw, time, timeRange } from "../format";
import { LoadingBlock, NoData, Section } from "../section";
import { fillsScreen, type View } from "../view";
import { eveningRamp } from "@/lib/grid/ramp";

const RAMP_OPACITY = 0.18;
/** On a phone, the words above an alert's track use the full width. An alert can last days, and its dates are long. */
const WIDE = "-ml-[76px] tablet:ml-0";
const HEIGHT = "h-[280px] desktop:h-[400px]";
const demandForecast = (iv: Interval) => iv.demandForecastHA ?? iv.demandForecastDA;

const HELP =
  "The top line is the power CAISO expects to have. The thick line is the power in use. The gap between them is the power to spare.";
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
  // Room above the highest line for the margin's text, so it never reaches the time at the top.
  const top = Math.max(...values);
  const s = makeScale(iv, [...values, top + (top - Math.min(...values)) * 0.16]);
  const hasCapacity = iv.some((i) => i.raCapacity !== null);
  const hasNetForecast = iv.some((i) => i.netDemandForecast !== null);
  const ramp = eveningRamp(iv, asOf);
  // The ramp is drawn as the climb itself: the area between net demand and where the climb began.
  const netAt = (i: Interval) => (Date.parse(i.t) <= Date.parse(asOf) ? i.netDemand : i.netDemandForecast);
  const climb = ramp ? iv.filter((i) => i.t >= ramp.from && i.t <= ramp.to && netAt(i) !== null) : [];
  const rampFloor = climb.length > 0 ? (netAt(climb[0]) ?? 0) : 0;
  const nowInTheWay = ramp !== null && asOf >= ramp.to && s.x(asOf) - s.x(ramp.to) < 12;
  const spare = status.headroom;
  // The margin's text runs right of now in the first half of the day, and left of it after.
  const textRight = s.x(asOf) < 50;
  const highest = Math.max(
    ...iv
      .filter((i) => textRight || i.t <= asOf)
      .flatMap((i) => [i.raCapacity, i.demand, demandForecast(i)].map((v) => v ?? -Infinity)),
  );
  const rows = Math.min(3, view.alertsInDay);
  const demandDash = { strokeWidth: "var(--stroke-width-forecast)", strokeDasharray: "var(--dash-forecast)" };
  const netDash = {
    strokeWidth: "var(--stroke-width-forecast)",
    strokeDasharray: onRed ? "var(--dash-net-demand-on-emergency)" : "var(--dash-forecast)",
  };

  // Names sit at the left, over the quiet night hours, where no lines cross.
  const night = iv.slice(0, Math.floor(iv.length * 0.22));
  const known = (get: (i: Interval) => number | null) => night.map(get).filter((v): v is number => v !== null);
  const demandNight = known((i) => i.demand);
  const netNight = known((i) => i.netDemand);
  const capacityNight = known((i) => i.raCapacity);
  // Early in a replay the margin is drawn right there, so the names step aside. The key still has them.
  // A phone has less room, so they wait longer, and capacity longest: the margin's text can sit on its line.
  const at = s.x(asOf);
  const hideName = (phoneUntil: number) => (at < 12 ? "hidden" : at < phoneUntil ? "hidden tablet:block" : "");

  return (
    <Section
      title={title}
      help={hasCapacity ? HELP : HELP_NO_CAPACITY}
      source={`Source: CAISO Today's Outlook, ${time(asOf)}${rows > 0 ? `. Alerts: ${alertSource(mode)}` : ""}`}
      aside={
        <p className="min-h-[2lh] basis-full text-small tablet:min-h-0 desktop:basis-auto">
          <span className="font-strong">Evening ramp</span>:{" "}
          {ramp ? (
            <>
              net demand rises {mw(ramp.rise)}, {timeRange(ramp.from, ramp.to)}
              {ramp.forecast && " (forecast)"}
            </>
          ) : (
            "no forecast for this day"
          )}
        </p>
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
        sofar={
          <>
            <path
              d={linePath(iv, (i) => i.netDemand, s)}
              stroke={color("net-demand")}
              style={{ strokeWidth: "var(--stroke-width-net-demand)" }}
            />
            <path
              d={linePath(iv, (i) => i.demand, s)}
              stroke={color("demand")}
              style={{ strokeWidth: "var(--stroke-width-demand)" }}
            />
          </>
        }
        labels={
          <>
            {capacityNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.max(...capacityNight.slice(0, 48)))} align="left" className={hideName(80)}>
                <span className="tablet:hidden">Capacity</span>
                <span className="hidden tablet:inline">Forecast capacity</span>
              </PlotLabel>
            )}
            {demandNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.max(...demandNight))} align="left" className={`font-strong ${hideName(25)}`}>
                Demand
              </PlotLabel>
            )}
            {netNight.length > 0 && (
              <PlotLabel x={0} y={s.y(Math.min(...netNight))} place="below" align="left" className={hideName(25)}>
                Net demand
              </PlotLabel>
            )}
            {ramp && (
              <PlotLabel
                x={s.x(ramp.to)}
                y={s.y(rampFloor)}
                place={nowInTheWay ? "below" : "middle"}
                align={nowInTheWay ? "right" : "left"}
                className={`hidden tablet:block ${nowInTheWay ? "" : "pl-2"}`}
              >
                Evening ramp
              </PlotLabel>
            )}
            {spare !== null && current.demand !== null && current.raCapacity !== null && (
              <Spare
                x={s.x(asOf)}
                top={s.y(Math.max(current.demand, current.raCapacity))}
                bottom={s.y(Math.min(current.demand, current.raCapacity))}
                clear={s.y(highest)}
                textRight={textRight}
              >
                {mw(Math.abs(spare))}
                {/* A phone has no room for "to spare" around noon. The big number above says it. */}
                {spare >= 0 ? <span className="hidden tablet:inline"> to spare</span> : " over"}
              </Spare>
            )}
          </>
        }
      >
        {ramp && (
          <path
            d={bandPath(climb, (i) => [netAt(i) ?? 0, rampFloor], s)}
            fill={color("net-demand")}
            fillOpacity={RAMP_OPACITY}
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
          d={linePath(future, (i) => i.netDemandForecast, s)}
          stroke={color("net-demand")}
          strokeLinecap={onRed ? "round" : "butt"}
          style={netDash}
        />
        <path
          d={linePath(future, demandForecast, s)}
          stroke={color("demand")}
          style={demandDash}
        />
      </Plot>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-small tablet:flex tablet:flex-wrap tablet:gap-x-6">
        <Key name="Demand">
          <path d="M0 8H32" stroke={color("demand")} style={{ strokeWidth: "var(--stroke-width-demand)" }} />
        </Key>
        <Key name="Demand forecast">
          <path d="M0 8H32" stroke={color("demand")} style={demandDash} />
        </Key>
        <Key name="Net demand">
          <path d="M0 8H32" stroke={color("net-demand")} style={{ strokeWidth: "var(--stroke-width-net-demand)" }} />
        </Key>
        {hasNetForecast && (
          <Key name="Net demand forecast">
            <path d="M0 8H32" stroke={color("net-demand")} strokeLinecap={onRed ? "round" : "butt"} style={netDash} />
          </Key>
        )}
        {hasCapacity && (
          <>
            <Key name="Forecast capacity">
              <path d="M0 8H32" stroke={color("capacity")} style={{ strokeWidth: "var(--stroke-width-capacity)" }} />
            </Key>
            <Key name="Reserves to keep">
              <path d="M0 2H32V14H0Z" fill={reserve} />
            </Key>
          </>
        )}
        <Key name="Evening ramp">
          <path d="M0 14L32 2V14Z" fill={color("net-demand")} fillOpacity={RAMP_OPACITY * 2} />
        </Key>
      </ul>
      {!hasCapacity && <p className="text-small">No capacity or net demand forecast for this day.</p>}

      {rows > 0 && (
        <div className={`${GUTTER} mt-3 text-small`}>
          <h3 className={`font-strong ${WIDE}`}>When each alert {mode === "live" ? "is" : "was"} in effect</h3>
          {/* One slot per alert, filled or not, so the page stays put as alerts start. */}
          {Array.from({ length: rows }, (_, n) => {
            const a = alerts[n];
            return (
              <div key={a?.id ?? n} className="pt-3">
                {a ? (
                  <>
                    <div className={`tablet:flex tablet:justify-between tablet:gap-x-6 ${WIDE}`}>
                      <p className="truncate">
                        <span className="font-strong">{a.label}</span>
                        {alertMeaning(a) && <span className="hidden tablet:inline">. {alertMeaning(a)}</span>}
                      </p>
                      <p className="tablet:whitespace-nowrap">{timeRange(a.start, a.end)}</p>
                    </div>
                    {/* The track is the whole day, under the same hours as the chart. */}
                    <div
                      className="relative mt-1 h-2"
                      style={{ background: onRed ? "var(--color-chart-reserve-on-emergency)" : "var(--color-line)" }}
                    >
                      <div
                        className="absolute inset-y-0 bg-current"
                        style={{ left: `${s.x(a.start)}%`, width: `${(a.end ? s.x(a.end) : 100) - s.x(a.start)}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <p className={`min-h-[2lh] tablet:min-h-[1lh] ${WIDE}`}>{n === 0 && "None yet"}</p>
                    <div className="mt-1 h-2" />
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}

/**
 * The big number, drawn where it comes from: the gap between demand and
 * capacity at this moment. When the gap is too small to hold the text, the
 * text moves up to `clear`, above every line it could cross.
 */
function Spare({
  x,
  top,
  bottom,
  clear,
  textRight,
  children,
}: {
  x: number;
  top: number;
  bottom: number;
  clear: number;
  textRight: boolean;
  children: React.ReactNode;
}) {
  const roomy = bottom - top > 25;
  return (
    <>
      <div
        data-glide={"along" satisfies Glide}
        className="absolute w-3 -translate-x-1/2 border-y-2 border-current"
        style={{ left: `${x}%`, top: `${top}%`, height: `${bottom - top}%` }}
      >
        <div className="mx-auto h-full w-1 bg-current" />
      </div>
      <PlotLabel
        x={x}
        y={roomy ? (top + bottom) / 2 : clear}
        place={roomy ? "middle" : "above"}
        align={textRight ? "left" : "right"}
        glide="along"
        className="px-2 font-strong tablet:px-3 tablet:text-body"
      >
        {children}
      </PlotLabel>
    </>
  );
}

/** One entry of the chart key: a small sample of the mark, then its name. */
function Key({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 32 16" fill="none" className="h-4 w-8 shrink-0" aria-hidden="true">
        {children}
      </svg>
      {name}
    </li>
  );
}
