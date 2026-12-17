"use client";

import { useState } from "react";
import { Button } from "react-aria-components";
import type { Fuel } from "@/lib/grid/types";
import { num, share } from "../format";
import { fuelColor, FUELS, fuelWord } from "../fuels";
import { ChevronDown } from "../icons/chevron-down";

/** The seven that carry the chart. In the stored days no other source passes 1,000 MW. */
const LARGE: Fuel[] = ["batteries", "solar", "wind", "imports", "naturalGas", "largeHydro", "nuclear"];
const top = FUELS.toReversed();
const large = top.filter((f) => LARGE.includes(f.key));
const small = top.filter((f) => !LARGE.includes(f.key));

/** Every source in the chart's order, top to bottom. The small ones share a row until asked for. */
export function FuelTable({ values, total }: { values: Record<Fuel, number | null>; total: number }) {
  const [open, setOpen] = useState(false);
  const known = small.map((f) => values[f.key]).filter((v) => v !== null);
  const rest = known.length > 0 ? known.reduce((a, b) => a + b, 0) : null;
  return (
    <table className="w-full table-fixed text-left">
      <thead>
        <tr className="h-row text-small">
          <th scope="col">Source</th>
          {/* Set widths, so names wrap the same way whatever the numbers and words are. */}
          <th scope="col" className="w-[4.25rem] text-right">
            MW
          </th>
          <th scope="col" className="w-[5.5rem] pl-3 text-right">
            Share
          </th>
        </tr>
      </thead>
      <tbody>
        {large.map((f) => (
          <Row key={f.key} value={values[f.key]} total={total} word={fuelWord(f.key, values[f.key] ?? 0)}>
            <Swatch token={f.token} />
            {f.name}
          </Row>
        ))}
        <Row value={rest} total={total}>
          <Button
            aria-expanded={open}
            onPress={() => setOpen(!open)}
            className="relative flex cursor-pointer items-center gap-2 text-left underline underline-offset-2 before:absolute before:-inset-x-1 before:-inset-y-[10px]"
          >
            <ChevronDown className={`size-4 shrink-0 ${open ? "rotate-180" : ""}`} />
            {small.length} smaller
          </Button>
        </Row>
        {open &&
          small.map((f) => (
            <Row key={f.key} value={values[f.key]} total={total}>
              <Swatch token={f.token} />
              {f.name}
            </Row>
          ))}
      </tbody>
    </table>
  );
}

const Swatch = ({ token }: { token: string }) => (
  <span className="size-4 shrink-0" style={{ background: fuelColor(token) }} />
);

function Row({
  value,
  total,
  word,
  children,
}: {
  value: number | null;
  total: number;
  word?: string | null;
  children: React.ReactNode;
}) {
  return (
    <tr className="h-row border-t border-line">
      <th scope="row" className="font-regular">
        <span className="flex items-center gap-2">{children}</span>
      </th>
      <td className="text-right whitespace-nowrap">{value === null ? "No data" : num(value)}</td>
      {/* Power going out has no share of supply. The word goes here instead, so the row keeps its shape. */}
      <td className="pl-3 text-right whitespace-nowrap">
        {word ? word.toLowerCase() : value !== null && value >= 0 ? share(value, total) : ""}
      </td>
    </tr>
  );
}
