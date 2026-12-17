// Builds the design tokens in two machine-readable forms from the two files people edit:
//
//   app/globals.css         the values (source of truth, used by Tailwind)
//   docs/design/tokens.md   what each token is for
//
// and writes
//
//   tokens/grid-watch.tokens.json   W3C Design Tokens (DTCG 2025.10), the values
//   dsds/tokens.dsds.json           DSDS 0.25.1 token entries, the meaning
//
// Run: pnpm tokens. `pnpm dsds` fails if either output is out of date.
// Pass --check to compare instead of writing.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DTCG_OUT = path.join(ROOT, "tokens", "grid-watch.tokens.json");
const DSDS_OUT = path.join(ROOT, "dsds", "tokens.dsds.json");
const SCHEMA_VERSION = "0.25.1";
const EXT = "app.gridwatch";

// ---------- read ----------

const css = readFileSync(path.join(ROOT, "app", "globals.css"), "utf8");
const theme = /@theme static \{([\s\S]*?)\n\}/.exec(css)?.[1];
if (!theme) throw new Error("No @theme static block in app/globals.css");
/** CSS name -> value, in file order. */
const values = new Map();
for (const [, name, value] of theme.matchAll(/^\s*(--[\w-]+):\s*(.+);$/gm)) {
  if (value !== "initial") values.set(name, value);
}

/** CSS name -> { use, group } from the tables in tokens.md. */
const docs = new Map();
for (const section of readFileSync(path.join(ROOT, "docs", "design", "tokens.md"), "utf8").split(/^## /m).slice(1)) {
  const group = section.slice(0, section.indexOf("\n")).trim();
  for (const [, name, , use] of section.matchAll(/^\| `(--[\w-]+)` \| `(.+?)` \| (.*) \|$/gm)) {
    docs.set(name, { use: use.trim(), group });
  }
}

// ---------- convert ----------

const px = (v) => {
  const m = /^(-?[\d.]+)(px|rem)$/.exec(v);
  return m ? { value: Number(m[1]), unit: m[2] } : null;
};
const ms = (v) => {
  const m = /^([\d.]+)ms$/.exec(v);
  return m ? { value: Number(m[1]), unit: "ms" } : null;
};
function srgb(hex) {
  const h = hex.toLowerCase();
  const components = [1, 3, 5].map((i) => Math.round((parseInt(h.slice(i, i + 2), 16) / 255) * 10000) / 10000);
  return { colorSpace: "srgb", components, hex: h };
}

/** Sizes whose CSS is fluid. DTCG has no clamp(), so the value is the smallest size and the CSS rides along. */
function fluidMin(v) {
  const m = /^clamp\(([\d.]+)rem,/.exec(v);
  return m ? { value: Number(m[1]), unit: "rem" } : px(v);
}

/** The id a token has in both files: `--color-chart-net-demand` -> `color.chart-net-demand`. */
const PREFIXES = ["stroke-width", "font-weight", "color", "text", "spacing", "motion", "ease", "dash", "font", "stretch", "breakpoint", "container", "radius"];
function idOf(name) {
  const bare = name.slice(2);
  const prefix = PREFIXES.find((p) => bare.startsWith(`${p}-`));
  if (!prefix) throw new Error(`No prefix for ${name}`);
  return { prefix, id: `${prefix}.${bare.slice(prefix.length + 1)}` };
}

const LABEL = { "stroke-width": "Stroke width", "font-weight": "Font weight", font: "Font", text: "Text", spacing: "Space", motion: "Motion", ease: "Easing", dash: "Dash", stretch: "Width", breakpoint: "Breakpoint", container: "Width", radius: "Radius", color: "Color" };
const nameOf = (prefix, rest) => `${LABEL[prefix]}: ${rest.replace(/-/g, " ")}`;

/** Descriptions that tokens.md leaves too bare for a reader on their own. */
const FUEL = (use) => `${use} in the supply mix: its band in the chart and its swatch in the table. Only on page, never for text.`;
const OVERRIDES = {
  "--spacing-0": "No space, where two parts touch.",
};

const dtcg = {
  $description: "Grid Watch design tokens. Built from app/globals.css by scripts/build-tokens.mjs. Do not edit by hand.",
};
const entries = [];

function put(id, token) {
  const parts = id.split(".");
  let node = dtcg;
  for (const p of parts.slice(0, -1)) node = node[p] ??= {};
  node[parts.at(-1)] = token;
}

for (const [name, value] of values) {
  if (/--(line-height|font-weight|letter-spacing)$/.test(name)) continue; // folded into the type tokens
  const { prefix, id } = idOf(name);
  const rest = id.slice(prefix.length + 1);
  const doc = docs.get(name);
  if (!doc) throw new Error(`${name} is in globals.css but not in tokens.md`);

  let type;
  let dtcgValue;
  const ext = { css: name, cssValue: value };
  switch (prefix) {
    case "color":
      type = "color";
      dtcgValue = srgb(value);
      break;
    case "spacing":
    case "breakpoint":
    case "radius":
    case "stroke-width":
      type = "dimension";
      dtcgValue = px(value);
      break;
    case "container":
      dtcgValue = px(value);
      type = dtcgValue ? "dimension" : undefined;
      if (!dtcgValue) {
        dtcgValue = value;
        ext.note = "DTCG has no ch unit, so this value is CSS.";
      }
      break;
    case "motion":
      type = "duration";
      dtcgValue = ms(value);
      break;
    case "ease": {
      type = "cubicBezier";
      dtcgValue = /cubic-bezier\(([^)]+)\)/.exec(value)[1].split(",").map(Number);
      break;
    }
    case "dash": {
      type = "strokeStyle";
      const round = rest === "net-demand-on-emergency";
      dtcgValue = { dashArray: value.split(/\s+/).map((n) => ({ value: Number(n), unit: "px" })), lineCap: round ? "round" : "butt" };
      break;
    }
    case "font":
      type = "fontFamily";
      dtcgValue = ["Archivo", "system-ui", "sans-serif"];
      break;
    case "font-weight":
      type = "fontWeight";
      dtcgValue = Number(value);
      break;
    case "stretch":
      type = "number";
      dtcgValue = Number(value.replace("%", "")) / 100;
      ext.note = "font-stretch, as a share of normal width.";
      break;
    case "text": {
      type = "typography";
      const sub = (k) => values.get(`${name}--${k}`);
      const size = fluidMin(value);
      if (value.startsWith("clamp(")) ext.note = "Fluid. fontSize is the smallest size; cssValue is the full rule.";
      dtcgValue = {
        fontFamily: "{font.sans}",
        fontSize: size,
        fontWeight: Number(sub("font-weight")),
        lineHeight: Number(sub("line-height")),
        // em in CSS, so in px it holds at the smallest size; ext.letterSpacing keeps the em.
        letterSpacing: sub("letter-spacing")
          ? { value: Math.round(Number(sub("letter-spacing").replace("em", "")) * size.value * (size.unit === "rem" ? 16 : 1) * 100) / 100, unit: "px" }
          : { value: 0, unit: "px" },
      };
      if (sub("letter-spacing")) ext.letterSpacing = sub("letter-spacing");
      break;
    }
    default:
      throw new Error(`Unhandled ${name}`);
  }
  if (dtcgValue === null || dtcgValue === undefined) throw new Error(`Could not convert ${name}: ${value}`);

  const token = { ...(type ? { $type: type } : {}), $value: dtcgValue, $description: doc.use, $extensions: { [EXT]: ext } };
  put(id, token);

  const description = OVERRIDES[name] ?? (prefix === "color" && rest.startsWith("fuel-") ? FUEL(doc.use) : doc.use);
  entries.push({
    kind: "token",
    id,
    name: nameOf(prefix, rest),
    description,
    metadata: { status: { status: "stable" }, group: `token.${slug(doc.group)}` },
    ...(type ? { tokenType: type } : {}),
    source: `../tokens/grid-watch.tokens.json#/${id.split(".").join("/")}`,
  });
}

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const dsds = {
  $schema: `https://designsystemdocspec.org/v${SCHEMA_VERSION}/dsds.bundled.schema.json`,
  schemaVersion: SCHEMA_VERSION,
  name: "Grid Watch tokens",
  entries,
};

// ---------- write or check ----------

const out = [
  [DTCG_OUT, `${JSON.stringify(dtcg, null, 2)}\n`],
  [DSDS_OUT, `${JSON.stringify(dsds, null, 2)}\n`],
];
if (process.argv.includes("--check")) {
  const stale = out.filter(([file, text]) => {
    try {
      return readFileSync(file, "utf8") !== text;
    } catch {
      return true;
    }
  });
  for (const [file] of stale) console.error(`✗ ${path.relative(ROOT, file)} is out of date. Run pnpm tokens.`);
  if (stale.length) process.exit(1);
  console.log(`✓ tokens up to date (${entries.length} tokens)`);
} else {
  for (const [file, text] of out) writeFileSync(file, text);
  console.log(`Wrote ${entries.length} tokens to ${path.relative(ROOT, DTCG_OUT)} and ${path.relative(ROOT, DSDS_OUT)}`);
}
