// Module 6 lab logic: how a policy-rate move reaches a 10-year bond, Apple's DCF value and a
// long-duration growth company. Pure functions, no React and no data imports: the component passes
// Apple's figures in. Rates are decimals (0.04 = 4%).
//
// The model is a teaching simplification, stated in the UI:
//   10-year yield = starting 10-year yield + pass-through × (policy rate − starting policy rate)
//   equity discount rate = 10-year yield + a fixed risk premium
// Cash flows are held fixed as rates move, which is exactly what real rate moves rarely allow.

export type RateInputs = {
  /** Policy rate now, and at the starting point (where every index is 100). */
  policy: number;
  startPolicy: number;
  /** 10-year yield at the starting point. */
  startYield: number;
  /** Share of a policy move that reaches the 10-year yield (0 to 1). */
  passThrough: number;
  /** Annual coupon rate of the 10-year bond (paid twice a year). */
  coupon: number;
  /** Equity risk premium over the 10-year yield, for both companies. */
  premium: number;
  /** Apple: free cash flow in the latest year (dollars), and shares outstanding. */
  appleFcf: number;
  appleShares: number;
  /** Apple's free-cash-flow growth in years 1 to 5. */
  appleGrowth: number;
  /** Growth after the forecast years, for both companies. */
  terminalGrowth: number;
  /** The growth company's years of fast growth before it matures. */
  growthYears: number;
};

/** The hypothetical growth company: revenue 1 today, growing 25% a year, free-cash-flow margin rising from 0% to 25%. */
export const GROWTH_CO = { revenueGrowth: 0.25, matureMargin: 0.25 };
export const APPLE_FORECAST_YEARS = 5;
/** Below this gap between discount rate and terminal growth, a growing perpetuity is meaningless. */
export const MIN_SPREAD = 0.005;

export function tenYearYield(i: Pick<RateInputs, "policy" | "startPolicy" | "startYield" | "passThrough">, policy = i.policy) {
  return i.startYield + i.passThrough * (policy - i.startPolicy);
}

/** Price per $100 of face value of a bond paying `coupon` a year in two halves, for `years` years, at yield `y`. */
export function bondPrice(y: number, coupon: number, years = 10, face = 100): number {
  const n = Math.round(years * 2);
  const c = (coupon / 2) * face;
  const r = y / 2;
  if (Math.abs(r) < 1e-12) return c * n + face;
  const annuity = (1 - Math.pow(1 + r, -n)) / r;
  return c * annuity + face * Math.pow(1 + r, -n);
}

/**
 * Two-stage DCF: free cash flow grows at `g` for `years` years, then at `gT` forever, discounted
 * at `r`. Returns the present value in the units of `fcf0`, or null if r is too close to gT.
 */
export function twoStage(fcf0: number, r: number, g: number, years: number, gT: number): number | null {
  if (r - gT < MIN_SPREAD) return null;
  let pv = 0;
  let cf = fcf0;
  for (let t = 1; t <= years; t++) {
    cf *= 1 + g;
    pv += cf / Math.pow(1 + r, t);
  }
  const terminal = (cf * (1 + gT)) / (r - gT);
  return pv + terminal / Math.pow(1 + r, years);
}

/**
 * The growth company's value per $1 of today's revenue, which is its price-to-sales multiple:
 * revenue grows 25% a year for `years` years while the free-cash-flow margin climbs in a straight
 * line from 0% to 25%; then revenue grows at `gT` at a 25% margin forever.
 */
export function growthMultiple(r: number, years: number, gT: number): number | null {
  if (r - gT < MIN_SPREAD) return null;
  const { revenueGrowth, matureMargin } = GROWTH_CO;
  let pv = 0;
  let revenue = 1;
  for (let t = 1; t <= years; t++) {
    revenue *= 1 + revenueGrowth;
    pv += (revenue * matureMargin * (t / years)) / Math.pow(1 + r, t);
  }
  const terminal = (revenue * (1 + gT) * matureMargin) / (r - gT);
  return pv + terminal / Math.pow(1 + r, years);
}

/**
 * Effective duration: the percentage fall in value for a one-percentage-point rise in the rate,
 * measured with a small symmetric bump. In years, as for a bond.
 */
export function duration(value: (rate: number) => number | null, rate: number, h = 0.0005): number | null {
  const up = value(rate + h);
  const down = value(rate - h);
  const mid = value(rate);
  if (up === null || down === null || mid === null || mid === 0) return null;
  return -(up - down) / (2 * h * mid);
}

export type Valuation = {
  policy: number;
  tenYear: number;
  equityRate: number;
  bond: number;
  /** Apple's value per share, in dollars; null if the discount rate is too low for the model. */
  apple: number | null;
  /** The growth company's price-to-sales multiple. */
  growth: number | null;
};

export function valueAt(i: RateInputs, policy = i.policy): Valuation {
  const tenYear = tenYearYield(i, policy);
  const equityRate = tenYear + i.premium;
  const apple = twoStage(i.appleFcf, equityRate, i.appleGrowth, APPLE_FORECAST_YEARS, i.terminalGrowth);
  return {
    policy,
    tenYear,
    equityRate,
    bond: bondPrice(tenYear, i.coupon),
    apple: apple === null || i.appleShares <= 0 ? null : apple / i.appleShares,
    growth: growthMultiple(equityRate, i.growthYears, i.terminalGrowth),
  };
}

export type Durations = { bond: number | null; apple: number | null; growth: number | null };

/** Each asset's sensitivity to its own discount rate (which moves one for one with the 10-year here). */
export function durations(i: RateInputs, policy = i.policy): Durations {
  const v = valueAt(i, policy);
  return {
    bond: duration((y) => bondPrice(y, i.coupon), v.tenYear),
    apple: duration((r) => twoStage(i.appleFcf, r, i.appleGrowth, APPLE_FORECAST_YEARS, i.terminalGrowth), v.equityRate),
    growth: duration((r) => growthMultiple(r, i.growthYears, i.terminalGrowth), v.equityRate),
  };
}

/** Value now divided by value at the starting point, times 100. */
export function index(now: number | null, start: number | null): number | null {
  if (now === null || start === null || start === 0) return null;
  return (now / start) * 100;
}

export type IndexRow = { policy: number; bond: number | null; apple: number | null; growth: number | null };

/** Each value indexed to 100 at the starting policy rate, across a range of policy rates. */
export function indexCurve(i: RateInputs, from = 0, to = 0.08, step = 0.0025): IndexRow[] {
  const base = valueAt(i, i.startPolicy);
  const rows: IndexRow[] = [];
  const n = Math.round((to - from) / step);
  for (let k = 0; k <= n; k++) {
    const p = from + k * step;
    const v = valueAt(i, p);
    rows.push({ policy: p, bond: index(v.bond, base.bond), apple: index(v.apple, base.apple), growth: index(v.growth, base.growth) });
  }
  return rows;
}
