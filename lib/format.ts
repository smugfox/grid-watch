const NBSP = " ";

/** -1917 -> "−1,917", with a real minus sign. */
export const num = (n: number) => `${n < 0 ? "−" : ""}${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
/** "7,483 MW", kept on one line. */
export const mw = (n: number) => `${num(n)}${NBSP}MW`;
