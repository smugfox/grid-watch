import type { Fuel } from "@/lib/grid/types";

/** Stack order, bottom to top. Never changes. Colors: --color-fuel-{token}. */
export const FUELS: { key: Fuel; token: string; name: string }[] = [
  { key: "nuclear", token: "nuclear", name: "Nuclear" },
  { key: "geothermal", token: "geothermal", name: "Geothermal" },
  { key: "biomass", token: "biomass", name: "Biomass" },
  { key: "biogas", token: "biogas", name: "Biogas" },
  { key: "smallHydro", token: "small-hydro", name: "Small hydro" },
  { key: "largeHydro", token: "large-hydro", name: "Large hydro" },
  { key: "coal", token: "coal", name: "Coal" },
  { key: "naturalGas", token: "natural-gas", name: "Natural gas" },
  { key: "other", token: "other", name: "Other" },
  { key: "imports", token: "imports", name: "Imports" },
  { key: "wind", token: "wind", name: "Wind" },
  { key: "solar", token: "solar", name: "Solar" },
  { key: "batteries", token: "batteries", name: "Batteries" },
];

export const fuelColor = (token: string) => `var(--color-fuel-${token})`;

/** Below zero, batteries are charging and imports are exports. */
export function fuelWord(key: Fuel, value: number): string | null {
  if (value >= 0) return null;
  return key === "batteries" ? "Charging" : key === "imports" ? "Exporting" : null;
}
