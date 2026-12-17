import { Section } from "../section";
import { StatusChip } from "../status-chip";

const LEVELS = [
  { level: "normal", name: "Normal", text: "There is enough power, with room to spare." },
  {
    level: "tight",
    name: "Tight",
    text: "Spare power is running low, or will be within 2 hours, or CAISO has put out an early warning.",
  },
  { level: "emergency", name: "Emergency", text: "CAISO has declared an energy emergency, in three steps: EEA 1, 2 and 3. Step 1 fills the top with red; steps 2 and 3 fill the whole page." },
  { level: "delayed", name: "Delayed", text: "CAISO's numbers are over 20 minutes old. The grid itself may be fine." },
] as const;

const WORDS = [
  { name: "CAISO", text: "The California Independent System Operator. It runs the power grid for about 80% of California, mostly the areas served by PG&E, Southern California Edison and SDG&E. Los Angeles (LADWP), Sacramento (SMUD) and a few other areas run their own grids, so they aren't in this data. Emergencies are declared for CAISO's whole area at once, not for one region." },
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
    name: "Demand response",
    text: "Homes and businesses that signed up to use less power when the grid needs it.",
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
        side
        title="How to read this page"
        help="Power has to be made at the moment it is used. This page shows how close California is to running short, and why. If you only read one thing, read the big number at the top: it is the power left to spare. Days before Aug 2021 have no capacity forecast, so there it is the power in use."
        source="Alert meanings are simplified from CAISO's Emergency Notifications fact sheet, August 2023."
      >
        <div className="flex flex-col gap-8">
          <Terms title="The four levels">
            {LEVELS.map((l) => (
              <Term key={l.name} name={<StatusChip level={l.level} />} text={l.text} />
            ))}
          </Terms>
          <Terms title="Words on this page">
            {WORDS.map((w) => (
              <Term key={w.name} {...w} />
            ))}
          </Terms>
          <Terms title="Alerts">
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
      <dl className="grid gap-x-6 tablet:grid-cols-2">{children}</dl>
    </div>
  );
}

function Term({ name, text }: { name: React.ReactNode; text: string }) {
  return (
    <div className="border-t border-line py-3">
      <dt className="font-strong">{name}</dt>
      <dd className="mt-1 text-pretty">{text}</dd>
    </div>
  );
}
