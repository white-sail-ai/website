// Module 4 lab: the arithmetic behind the DCF sensitivity explorer. A five-year free-cash-flow
// forecast, a Gordon-growth terminal value, end-of-year discounting, the bridge from enterprise value
// to equity value, and the sensitivity grids. Pure functions with no imports, so Node can test them
// directly (node test.ts) and the component stays about presentation.

/** Years in the explicit forecast. */
export const YEARS = 5;

/** Rates are decimals: 0.085 is 8.5%. */
export type Assumptions = {
  /** Free-cash-flow growth in each of years 1 to 5. */
  growth: number;
  /** Discount rate for the whole firm (weighted average cost of capital). */
  wacc: number;
  /** Growth of free cash flow forever after year 5. */
  terminalGrowth: number;
};

export type ForecastYear = { year: number; fcf: number; discountFactor: number; pv: number };

export type DcfResult =
  | {
      ok: true;
      years: ForecastYear[];
      /** Sum of the present values of years 1 to 5. */
      pvForecast: number;
      /** Value at the end of year 5 of every cash flow from year 6 on. */
      terminalValue: number;
      pvTerminal: number;
      enterpriseValue: number;
      /** Share of enterprise value that comes from the terminal value. */
      terminalShare: number;
      /** Terminal value as a multiple of year-5 free cash flow. */
      terminalMultiple: number;
    }
  | { ok: false; reason: "terminal-growth-not-below-wacc" | "bad-input" };

/**
 * A five-year DCF valued at the end of the base year, with the end-of-year convention: the cash flow
 * of year t arrives at the end of year t and is discounted by (1 + WACC)^t. The terminal value is the
 * Gordon growth formula at the end of year 5, FCF_5 (1 + g) / (WACC - g), discounted by (1 + WACC)^5.
 * It only exists when g < WACC; otherwise the result says so instead of returning a number.
 */
export function dcf(baseFcf: number, a: Assumptions, years = YEARS): DcfResult {
  if (![baseFcf, a.growth, a.wacc, a.terminalGrowth].every(Number.isFinite) || a.wacc <= -1 || years < 1) {
    return { ok: false, reason: "bad-input" };
  }
  if (a.terminalGrowth >= a.wacc) return { ok: false, reason: "terminal-growth-not-below-wacc" };
  const rows: ForecastYear[] = [];
  let fcf = baseFcf;
  let pvForecast = 0;
  for (let t = 1; t <= years; t++) {
    fcf *= 1 + a.growth;
    const discountFactor = 1 / Math.pow(1 + a.wacc, t);
    const pv = fcf * discountFactor;
    pvForecast += pv;
    rows.push({ year: t, fcf, discountFactor, pv });
  }
  const last = rows[rows.length - 1];
  const terminalValue = (last.fcf * (1 + a.terminalGrowth)) / (a.wacc - a.terminalGrowth);
  const pvTerminal = terminalValue * last.discountFactor;
  const enterpriseValue = pvForecast + pvTerminal;
  return {
    ok: true,
    years: rows,
    pvForecast,
    terminalValue,
    pvTerminal,
    enterpriseValue,
    terminalShare: pvTerminal / enterpriseValue,
    terminalMultiple: terminalValue / last.fcf,
  };
}

/** The balance-sheet items that turn enterprise value into equity value, plus the share count. */
export type BalanceSheet = {
  cash: number;
  securitiesCurrent: number;
  securitiesNoncurrent: number;
  commercialPaper: number;
  termDebtCurrent: number;
  termDebtNoncurrent: number;
  shares: number;
};

export type Bridge = {
  enterpriseValue: number;
  cashLike: number;
  debt: number;
  /** Cash and securities minus debt; positive means net cash. */
  netCash: number;
  equityValue: number;
  perShare: number;
};

/** Enterprise value + cash and marketable securities − debt = equity value; ÷ shares = per share. */
export function equityBridge(enterpriseValue: number, b: BalanceSheet): Bridge {
  const cashLike = b.cash + b.securitiesCurrent + b.securitiesNoncurrent;
  const debt = b.commercialPaper + b.termDebtCurrent + b.termDebtNoncurrent;
  const netCash = cashLike - debt;
  const equityValue = enterpriseValue + netCash;
  return { enterpriseValue, cashLike, debt, netCash, equityValue, perShare: equityValue / b.shares };
}

/** Value per share for a set of assumptions, or null when the DCF is undefined (g ≥ WACC). */
export function valuePerShare(baseFcf: number, a: Assumptions, b: BalanceSheet): number | null {
  const r = dcf(baseFcf, a);
  return r.ok ? equityBridge(r.enterpriseValue, b).perShare : null;
}

/** Rates on a grid are rounded to a hundredth of a basis point so 0.085 + 0.01 prints as 9.5%. */
const tidy = (v: number) => Math.round(v * 1e6) / 1e6;

export type GridAxis = keyof Assumptions;

export type Grid = {
  rowKey: GridAxis;
  colKey: GridAxis;
  rows: number[];
  cols: number[];
  /** cells[i][j]: value per share at rows[i], cols[j]; null where g ≥ WACC. */
  cells: (number | null)[][];
  /** Position of the current setting: the center of the grid. */
  current: [number, number];
};

/**
 * A (2·half + 1)-square sensitivity table centered on the current assumptions: rows vary `rowKey` in
 * steps of `rowStep`, columns vary `colKey` in steps of `colStep`, everything else held fixed.
 */
export function sensitivityGrid(
  baseFcf: number,
  a: Assumptions,
  b: BalanceSheet,
  rowKey: GridAxis,
  colKey: GridAxis,
  rowStep: number,
  colStep: number,
  half = 2,
): Grid {
  const offsets = Array.from({ length: 2 * half + 1 }, (_, i) => i - half);
  const rows = offsets.map((k) => tidy(a[rowKey] + k * rowStep));
  const cols = offsets.map((k) => tidy(a[colKey] + k * colStep));
  const cells = rows.map((r) => cols.map((c) => valuePerShare(baseFcf, { ...a, [rowKey]: r, [colKey]: c }, b)));
  return { rowKey, colKey, rows, cols, cells, current: [half, half] };
}

/** Change in value per share from moving one assumption by `delta`, or null if either side is undefined. */
export function moveBy(baseFcf: number, a: Assumptions, b: BalanceSheet, key: GridAxis, delta: number): number | null {
  const base = valuePerShare(baseFcf, a, b);
  const moved = valuePerShare(baseFcf, { ...a, [key]: tidy(a[key] + delta) }, b);
  return base === null || moved === null ? null : moved - base;
}

export type OnePointMoves = {
  base: number | null;
  /** Each: [change from −1 point, change from +1 point] in value per share. */
  wacc: [number | null, number | null];
  growth: [number | null, number | null];
  terminalGrowth: [number | null, number | null];
};

/** What a one-percentage-point move in each assumption, either way, does to value per share. */
export function onePointMoves(baseFcf: number, a: Assumptions, b: BalanceSheet): OnePointMoves {
  const both = (key: GridAxis): [number | null, number | null] => [moveBy(baseFcf, a, b, key, -0.01), moveBy(baseFcf, a, b, key, 0.01)];
  return { base: valuePerShare(baseFcf, a, b), wacc: both("wacc"), growth: both("growth"), terminalGrowth: both("terminalGrowth") };
}

/** Value per share across a range of WACCs (for the chart), skipping rates too close to g. */
export function valueVsWacc(baseFcf: number, a: Assumptions, b: BalanceSheet, waccs: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const w of waccs) {
    const v = valuePerShare(baseFcf, { ...a, wacc: w }, b);
    if (v !== null) out.push([w, v]);
  }
  return out;
}

// ----- Colors for the sensitivity grid -----
// Diverging around the learner's comparison price: blue above it, orange below it (the first two
// course chart hues), a neutral gray midpoint, three equal steps per arm. Sequential (one hue, navy)
// when there is no price to compare against. Every step keeps the cell's ink text at 4.5:1 or more,
// and every cell prints its number, so color is never the only signal.

const PAPER = "#fbf8f1";
const INK = "#12224a";
const NAVY = "#1a3263";
const ABOVE = "#2f62b5";
const BELOW = "#e07b1f";
/** The neutral midpoint (the site's --deep). */
export const NEUTRAL = "#efefe9";

/** Upper bounds of the "how far from your price" bins, as value ÷ price − 1. */
export const DIVERGING_EDGES = [-0.3, -0.15, -0.05, 0.05, 0.15, 0.3];
const ARM = [0.24, 0.44, 0.64];

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Blends two colors: t = 0 gives `from`, t = 1 gives `to`. */
export function mix(from: string, to: string, t: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return `#${a
    .map((v, i) => Math.round(v + (b[i] - v) * t))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colors. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The seven diverging fills, from far below the price (index 0) to far above it (index 6). */
export const DIVERGING_FILLS = [
  mix(NEUTRAL, BELOW, ARM[2]),
  mix(NEUTRAL, BELOW, ARM[1]),
  mix(NEUTRAL, BELOW, ARM[0]),
  NEUTRAL,
  mix(NEUTRAL, ABOVE, ARM[0]),
  mix(NEUTRAL, ABOVE, ARM[1]),
  mix(NEUTRAL, ABOVE, ARM[2]),
];

export const DIVERGING_LABELS = [
  "30% or more below your price",
  "15–30% below",
  "5–15% below",
  "Within 5% of your price",
  "5–15% above",
  "15–30% above",
  "30% or more above your price",
];

/** Which diverging bin (0 to 6) a value falls in, relative to the comparison price. */
export function divergingBin(value: number, price: number): number {
  const gap = value / price - 1;
  const i = DIVERGING_EDGES.findIndex((edge, k) => (k < 3 ? gap <= edge : gap < edge));
  return i === -1 ? DIVERGING_EDGES.length : i;
}

/** Five navy steps, light to dark, for when there is no comparison price. */
export const SEQUENTIAL_FILLS = [0.05, 0.14, 0.23, 0.32, 0.41].map((t) => mix(PAPER, NAVY, t));

/** Which sequential bin (0 to 4) a value falls in, between the grid's lowest and highest value. */
export function sequentialBin(value: number, lo: number, hi: number): number {
  if (!(hi > lo)) return 2;
  const n = SEQUENTIAL_FILLS.length;
  return Math.min(n - 1, Math.max(0, Math.floor(((value - lo) / (hi - lo)) * n)));
}

/** The text color the grid prints on every fill, exported for the contrast test. */
export const CELL_INK = INK;
