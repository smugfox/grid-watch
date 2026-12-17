import type { Metadata } from "next";
import { loadDesignSystem, type Entry } from "@/lib/dsds/load";
import { Markdown } from "../ui";

export const metadata: Metadata = { title: "Tokens" };

const GROUPS: [group: string, title: string][] = [
  ["token.neutrals", "Neutrals"],
  ["token.status", "Status"],
  ["token.chart", "Chart"],
  ["token.fuels", "Fuels"],
  ["token.type", "Type"],
  ["token.space-and-layout", "Space and layout"],
  ["token.motion", "Motion"],
];

/** Every token: what it is for, its CSS name and value, and a sample where one helps. */
export default function TokensPage() {
  const ds = loadDesignSystem();
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-3">
        <h1 className="text-level">Tokens</h1>
        <Markdown
          className="text-reason"
          text="Every value Grid Watch uses. `app/globals.css` is the source, read by Tailwind, so a component can only use these. `pnpm tokens` builds the same values into W3C Design Tokens in `tokens/grid-watch.tokens.json`, which these tables read."
        />
      </div>
      {GROUPS.map(([group, title]) => {
        const tokens = ds.tokens.filter((t) => t.metadata?.group === group);
        return (
          <section key={group} className="flex flex-col gap-3" aria-label={title}>
            <h2 className="text-heading">{title}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left">
                <thead>
                  <tr className="bg-page-sunken">
                    <th scope="col" className="w-[6rem] px-2 py-1 font-strong">Sample</th>
                    <th scope="col" className="px-2 py-1 font-strong">Token</th>
                    <th scope="col" className="px-2 py-1 font-strong">Value</th>
                    <th scope="col" className="px-2 py-1 font-strong">Use</th>
                  </tr>
                </thead>
                <tbody>
                  {tokens.map((t) => (
                    <TokenRow key={t.id} token={t} />
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function TokenRow({ token }: { token: Entry }) {
  const ds = loadDesignSystem();
  const dtcg = ds.tokenValue(token.id);
  const ext = dtcg?.$extensions?.["app.gridwatch"];
  const css = ext?.css ?? "";
  const value = ext?.cssValue ?? "";
  return (
    <tr id={token.id} className="scroll-mt-24 border-t border-line align-top">
      <td className="px-2 py-2">
        <Sample type={token.tokenType} css={css} value={value} />
      </td>
      <th scope="row" className="px-2 py-2 font-regular">
        <code className="block">{css}</code>
        <span className="text-small text-ink-muted">{token.id}</span>
      </th>
      <td className="px-2 py-2">
        <code>{value}</code>
      </td>
      <td className="px-2 py-2 text-pretty">{token.description}</td>
    </tr>
  );
}

/** A small picture of the token, drawn with the token itself. */
function Sample({ type, css, value }: { type?: string; css: string; value: string }) {
  if (type === "color") return <span className="block h-8 w-16 border border-ink" style={{ background: `var(${css})` }} />;
  if (type === "typography") return <span style={{ font: `var(${css}--font-weight) 1.5rem/1 var(--font-sans)` }}>Ag</span>;
  if (type === "dimension" && css.startsWith("--spacing")) return <span className="block h-4 bg-ink" style={{ width: `var(${css})` }} />;
  if (type === "strokeStyle")
    return (
      <svg width="64" height="8" aria-hidden="true">
        <line x1="0" y1="4" x2="64" y2="4" stroke="currentColor" strokeWidth="2" strokeDasharray={value} strokeLinecap={css.endsWith("emergency") ? "round" : "butt"} />
      </svg>
    );
  if (type === "dimension" && css.startsWith("--stroke-width"))
    return (
      <svg width="64" height="8" aria-hidden="true">
        <line x1="0" y1="4" x2="64" y2="4" stroke="currentColor" strokeWidth={value} />
      </svg>
    );
  return null;
}
