import { StatusIcon } from "../icons/status-icon";
import { Section } from "../section";

const LEVELS = [
  { level: "normal", name: "Normal", text: "There is enough power, with room to spare." },
  {
    level: "tight",
    name: "Tight",
    text: "Spare power is running low, or will be within 2 hours, or CAISO has put out an early warning.",
  },
  { level: "emergency", name: "Emergency", text: "CAISO has declared an energy emergency: EEA 1, 2 or 3." },
  { level: "delayed", name: "Delayed", text: "CAISO's numbers are over 15 minutes old. The grid itself may be fine." },
] as const;

const WORDS = [
  { name: "CAISO", text: "The California Independent System Operator. It runs the power grid for most of California." },
  {
    name: "Megawatt (MW)",
    text: "A measure of power. Demand on this grid peaked at 32,274 MW on Jul 23, 2025, a normal summer day, and at 51,426 MW on Sep 6, 2022, in a record heat wave.",
  },
  { name: "Demand", text: "How much power people are using at that moment." },
  { name: "Forecast capacity", text: "How much power CAISO expects to have lined up for that hour." },
  { name: "Reserves", text: "Extra power CAISO must keep ready in case a plant or power line fails." },
  {
    name: "Net demand",
    text: "Demand minus solar and wind. It is what every other source has to cover, such as gas, water, batteries and imports.",
  },
  {
    name: "Evening ramp",
    text: "The climb in net demand as the sun sets. Solar fades while people are still using power, so other sources have to rise fast.",
  },
  {
    name: "Replay",
    text: "Plays back a past day. Press Play, or drag the circle to any time. Fast plays an hour in 4 seconds, Medium in 12, Slow in a minute. Yellow on the line is when the grid was tight. The taller red part is an emergency.",
  },
];

/** Plain versions of CAISO's Emergency Notifications fact sheet (Aug 2023). */
const ALERTS = [
  { name: "Flex Alert", text: "A call for people to use less power by choice, so things don't get worse." },
  {
    name: "Restricted Maintenance Operations",
    text: "Power plants and lines are asked to put off routine repairs. Nothing for the public to do.",
  },
  { name: "EEA Watch", text: "A shortage is expected, as early as the next day. EEA is short for Energy Emergency Alert." },
  { name: "EEA 1", text: "All power is in use or spoken for, and a shortage is expected." },
  { name: "EEA 2", text: "CAISO asks every source for emergency power and turns on emergency programs." },
  {
    name: "EEA 3",
    text: "CAISO can't keep enough reserves. Utilities get ready for rotating outages, and may be told to start them.",
  },
  { name: "Transmission Emergency", text: "Something threatens the power lines, such as an overload or an outage." },
  {
    name: "Alert, Warning, Stage 1 to 3",
    text: "Names CAISO used before May 2022. Stage 3 was the most serious, roughly like EEA 3.",
  },
];

/** What the page means, for someone new to the grid. Always open, so it can be searched and linked to. */
export function Guide() {
  return (
    <div id="guide" className="scroll-mt-24">
      <Section
        title="How to read this page"
        source="Alert meanings are simplified from CAISO's Emergency Notifications fact sheet, August 2023."
      >
        <p className="max-w-prose">
          Power has to be made at the moment it is used. This page shows how close California is to running short, and
          why. If you only read one thing, read the big number at the top: it is the power left to spare. Days in 2020 have no
          capacity forecast, so there it is the power in use.
        </p>
        <div className="mt-3 grid gap-x-6 gap-y-8 desktop:grid-cols-3">
          <Terms title="The four levels">
            {LEVELS.map((l) => (
              <Term key={l.name} name={l.name} text={l.text} icon={<StatusIcon level={l.level} className="size-icon-control shrink-0" />} />
            ))}
          </Terms>
          <Terms title="Words on this page">
            {WORDS.map((w) => (
              <Term key={w.name} {...w} />
            ))}
          </Terms>
          <Terms title="Alerts, and what they ask">
            {ALERTS.map((a) => (
              <Term key={a.name} {...a} />
            ))}
          </Terms>
        </div>
      </Section>
    </div>
  );
}

function Terms({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="pb-2 font-strong">{title}</h3>
      <dl>{children}</dl>
    </div>
  );
}

function Term({ name, text, icon }: { name: string; text: string; icon?: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3">
      <dt className="flex items-center gap-2 font-strong">
        {icon}
        {name}
      </dt>
      <dd className="max-w-prose">{text}</dd>
    </div>
  );
}
