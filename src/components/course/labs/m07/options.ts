// Module 7 lab logic: option payoffs at expiry, Black-Scholes prices and Greeks, and the analysis of
// a position's piecewise-linear profit (break-evens, maximum gain and loss, "unlimited" included).
// Pure functions, no React, so Node can test them directly. All prices are per share: one option
// here is an option on one share.

export type Instrument = "stock" | "call" | "put";
export type Side = "long" | "short";

export type Leg = {
  id: string;
  instrument: Instrument;
  side: Side;
  /** Shares, or options on one share each. */
  qty: number;
  /** Strike price; ignored for stock. */
  strike: number;
  /** Price paid (long) or received (short) per unit; null uses the model: Black-Scholes, or the spot for stock. */
  premium: number | null;
};

/** The model's inputs: spot price, volatility and risk-free rate as decimals, time in years. */
export type Market = { spot: number; vol: number; rate: number; years: number };

// ----- The normal distribution -----

/** Standard normal density. */
export function normPdf(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/**
 * Standard normal CDF to double precision (Hart's 1968 rational approximation, as given by
 * G. West, "Better approximations to cumulative normal functions", 2005).
 */
export function normCdf(x: number): number {
  const a = Math.abs(x);
  let c: number;
  if (a > 37) c = 0;
  else {
    const e = Math.exp(-0.5 * a * a);
    if (a < 7.07106781186547) {
      let n = 3.52624965998911e-2 * a + 0.700383064443688;
      n = n * a + 6.37396220353165;
      n = n * a + 33.912866078383;
      n = n * a + 112.079291497871;
      n = n * a + 221.213596169931;
      n = n * a + 220.206867912376;
      let d = 8.83883476483184e-2 * a + 1.75566716318264;
      d = d * a + 16.064177579207;
      d = d * a + 86.7807322029461;
      d = d * a + 296.564248779674;
      d = d * a + 637.333633378831;
      d = d * a + 793.826512519948;
      d = d * a + 440.413735824752;
      c = (e * n) / d;
    } else {
      let b = a + 0.65;
      b = a + 4 / b;
      b = a + 3 / b;
      b = a + 2 / b;
      b = a + 1 / b;
      c = e / b / 2.506628274631;
    }
  }
  return x > 0 ? 1 - c : c;
}

// ----- Black-Scholes -----

export type Priced = {
  price: number;
  /** dV/dS */
  delta: number;
  /** d2V/dS2 */
  gamma: number;
  /** dV/dsigma, per 1.00 of volatility (divide by 100 for one percentage point). */
  vega: number;
  /** dV/dt as calendar time passes, per year (negative: the option loses value as time passes). */
  theta: number;
};

/**
 * Black-Scholes price and Greeks of a European call or put on a stock that pays no dividends.
 * At expiry (years <= 0) or with zero volatility it returns the limiting values.
 */
export function blackScholes(kind: "call" | "put", S: number, K: number, r: number, sigma: number, T: number): Priced {
  const df = Math.exp(-r * Math.max(T, 0));
  if (S <= 0) {
    // A stock at zero stays at zero: the call is worthless, the put pays K for sure.
    return kind === "call" ? { price: 0, delta: 0, gamma: 0, vega: 0, theta: 0 } : { price: K * df, delta: 0, gamma: 0, vega: 0, theta: r * K * df };
  }
  const sd = sigma * Math.sqrt(Math.max(T, 0));
  if (T <= 0 || sd < 1e-12) {
    // No uncertainty left: the option is worth its discounted intrinsic value against the forward.
    const fwdIntrinsic = kind === "call" ? S - K * df : K * df - S;
    const inMoney = fwdIntrinsic > 0;
    const sgn = kind === "call" ? 1 : -1;
    return {
      price: Math.max(fwdIntrinsic, 0),
      delta: inMoney ? sgn : fwdIntrinsic === 0 ? sgn * 0.5 : 0,
      gamma: 0,
      vega: 0,
      theta: inMoney && T > 0 ? -sgn * r * K * df : 0,
    };
  }
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / sd;
  const d2 = d1 - sd;
  const pdf = normPdf(d1);
  const gamma = pdf / (S * sd);
  const vega = S * pdf * Math.sqrt(T);
  const decay = (-S * pdf * sigma) / (2 * Math.sqrt(T));
  if (kind === "call") {
    return {
      price: S * normCdf(d1) - K * df * normCdf(d2),
      delta: normCdf(d1),
      gamma,
      vega,
      theta: decay - r * K * df * normCdf(d2),
    };
  }
  return {
    price: K * df * normCdf(-d2) - S * normCdf(-d1),
    delta: normCdf(d1) - 1,
    gamma,
    vega,
    theta: decay + r * K * df * normCdf(-d2),
  };
}

// ----- Legs and positions -----

export const sideSign = (leg: Leg) => (leg.side === "long" ? 1 : -1);

/** What one unit of the leg is worth at expiry, before the long/short sign. */
export function unitPayoff(leg: Leg, S: number): number {
  if (leg.instrument === "stock") return S;
  if (leg.instrument === "call") return Math.max(S - leg.strike, 0);
  return Math.max(leg.strike - S, 0);
}

/** One unit's model price today: the spot for stock, Black-Scholes for an option. */
export function modelPrice(leg: Leg, m: Market): number {
  if (leg.instrument === "stock") return m.spot;
  return blackScholes(leg.instrument, m.spot, leg.strike, m.rate, m.vol, m.years).price;
}

/** One unit's price as traded: the learner's override, or the model's. */
export function tradedPrice(leg: Leg, m: Market): number {
  return leg.premium ?? modelPrice(leg, m);
}

/** What it costs to open the position: positive means you pay, negative means you receive. */
export function positionCost(legs: Leg[], m: Market): number {
  return legs.reduce((s, l) => s + sideSign(l) * l.qty * tradedPrice(l, m), 0);
}

/** Option premiums only: positive is a net premium paid, negative a net premium received. */
export function netPremium(legs: Leg[], m: Market): number {
  return positionCost(
    legs.filter((l) => l.instrument !== "stock"),
    m,
  );
}

/** The position's value at expiry if the stock ends at S. */
export function payoff(legs: Leg[], S: number): number {
  return legs.reduce((s, l) => s + sideSign(l) * l.qty * unitPayoff(l, S), 0);
}

/** Profit at expiry, net of what the position cost to open (interest on that cost ignored). */
export function profit(legs: Leg[], m: Market, S: number): number {
  return payoff(legs, S) - positionCost(legs, m);
}

/** The position's Black-Scholes value if the stock is at S with `yearsLeft` to expiry. */
export function valueBefore(legs: Leg[], m: Market, S: number, yearsLeft: number): number {
  return legs.reduce(
    (s, l) => s + sideSign(l) * l.qty * (l.instrument === "stock" ? S : blackScholes(l.instrument, S, l.strike, m.rate, m.vol, yearsLeft).price),
    0,
  );
}

/** The position's Greeks today, at the spot (stock has delta 1 and nothing else). */
export function positionGreeks(legs: Leg[], m: Market): Priced {
  const out = { price: 0, delta: 0, gamma: 0, vega: 0, theta: 0 };
  for (const l of legs) {
    const k = sideSign(l) * l.qty;
    if (l.instrument === "stock") {
      out.price += k * m.spot;
      out.delta += k;
      continue;
    }
    const g = blackScholes(l.instrument, m.spot, l.strike, m.rate, m.vol, m.years);
    out.price += k * g.price;
    out.delta += k * g.delta;
    out.gamma += k * g.gamma;
    out.vega += k * g.vega;
    out.theta += k * g.theta;
  }
  return out;
}

// ----- The shape of the profit line -----

/** A closed range of prices; `hi` may be Infinity. A single price is [x, x]. */
export type Range = [number, number];

export type Extreme = { value: number; unlimited: boolean; where: Range[] };

export type Analysis = {
  /** 0 and every strike, sorted: the only places the lines can bend. */
  kinks: number[];
  /** Slope of profit above the highest strike: shares-equivalent exposure to a rally. */
  slopeAbove: number;
  /** Prices where profit is zero (single points, or ranges where it stays at zero). */
  breakEvens: Range[];
  maxGain: Extreme;
  maxLoss: Extreme;
  cost: number;
  netPremium: number;
};

/**
 * Profit at expiry is piecewise linear in the stock price, bending only at strikes. So its extremes
 * sit at a kink (or at $0, where the stock price stops) unless the last piece slopes, in which case
 * the gain or the loss is unlimited; and its zeros can be found piece by piece.
 */
export function analyze(legs: Leg[], m: Market): Analysis {
  const cost = positionCost(legs, m);
  const kinks = [0, ...legs.filter((l) => l.instrument !== "stock" && l.strike > 0).map((l) => l.strike)]
    .sort((a, b) => a - b)
    .filter((k, i, a) => i === 0 || k - a[i - 1] > 1e-9);
  const P = kinks.map((k) => payoff(legs, k) - cost);
  const slopeAbove = legs.reduce((s, l) => s + (l.instrument === "put" ? 0 : sideSign(l) * l.qty), 0);
  const scale = Math.max(1, ...P.map(Math.abs), Math.abs(cost));
  const tol = 1e-9 * scale;
  const flat = Math.abs(slopeAbove) < 1e-12;

  const merge = (out: Range[], a: number, b: number) => {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1e-9 * Math.max(1, a)) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  };

  // Zeros, piece by piece.
  const breakEvens: Range[] = [];
  for (let i = 0; i < kinks.length - 1; i++) {
    const [a, b, pa, pb] = [kinks[i], kinks[i + 1], P[i], P[i + 1]];
    const za = Math.abs(pa) <= tol;
    const zb = Math.abs(pb) <= tol;
    if (za && zb) merge(breakEvens, a, b);
    else if (za) merge(breakEvens, a, a);
    else if (!zb && pa * pb < 0) {
      const x = a + (pa * (b - a)) / (pa - pb);
      merge(breakEvens, x, x);
    }
  }
  const n = kinks.length - 1;
  if (Math.abs(P[n]) <= tol) merge(breakEvens, kinks[n], flat ? Infinity : kinks[n]);
  else if (!flat && P[n] * slopeAbove < 0) {
    const x = kinks[n] - P[n] / slopeAbove;
    merge(breakEvens, x, x);
  }

  // Extremes: the best (or worst) kink, unless the last piece runs away.
  const extreme = (dir: 1 | -1): Extreme => {
    if (dir * slopeAbove > 1e-12) return { value: dir * Infinity, unlimited: true, where: [] };
    const best = dir === 1 ? Math.max(...P) : Math.min(...P);
    const where: Range[] = [];
    for (let i = 0; i < kinks.length; i++) {
      if (Math.abs(P[i] - best) > tol) continue;
      const prevAlso = i > 0 && Math.abs(P[i - 1] - best) <= tol;
      if (prevAlso) merge(where, kinks[i - 1], kinks[i]);
      else merge(where, kinks[i], kinks[i]);
    }
    const last = where[where.length - 1];
    if (flat && last && last[1] === kinks[n]) last[1] = Infinity;
    return { value: best, unlimited: false, where };
  };

  return { kinks, slopeAbove, breakEvens, maxGain: extreme(1), maxLoss: extreme(-1), cost, netPremium: netPremium(legs, m) };
}

// ----- Presets -----

/** Listed strikes come in round steps; this lab uses $5 above $50 and $1 below. */
export function roundStrike(x: number): number {
  const step = x >= 50 ? 5 : 1;
  return Math.max(step, Math.round(x / step) * step);
}

export type PresetId = "covered-call" | "protective-put" | "straddle" | "strangle" | "bull-call-spread" | "collar";

type LegSpec = Omit<Leg, "id" | "premium">;

export type Preset = {
  id: PresetId;
  label: string;
  /** One line: what it's for. */
  purpose: string;
  /** What to look for on the chart. */
  notice: string;
  legs: (spot: number) => LegSpec[];
};

/** Strikes a given distance from the spot, kept apart from the at-the-money strike. */
function otm(spot: number, frac: number) {
  const atm = roundStrike(spot);
  const k = roundStrike(spot * (1 + frac));
  const step = spot >= 50 ? 5 : 1;
  return frac > 0 ? Math.max(k, atm + step) : Math.max(step, Math.min(k, atm - step));
}

export const PRESETS: Preset[] = [
  {
    id: "covered-call",
    label: "Covered call",
    purpose: "Own the shares and sell a call above today's price: collect income now, give up gains above the strike.",
    notice: "The premium lowers your break-even a little, but the line goes flat above the strike while the loss on the way down is almost all still there.",
    legs: (s) => [
      { instrument: "stock", side: "long", qty: 1, strike: 0 },
      { instrument: "call", side: "short", qty: 1, strike: otm(s, 0.05) },
    ],
  },
  {
    id: "protective-put",
    label: "Protective put",
    purpose: "Own the shares and buy a put below today's price: insurance that sets a floor under your loss.",
    notice: "The loss stops at the strike, at the cost of the put. The upside is unlimited, but every outcome is lower by the premium.",
    legs: (s) => [
      { instrument: "stock", side: "long", qty: 1, strike: 0 },
      { instrument: "put", side: "long", qty: 1, strike: otm(s, -0.05) },
    ],
  },
  {
    id: "straddle",
    label: "Straddle",
    purpose: "Buy a call and a put at the same strike: a bet that the stock moves a lot, in either direction.",
    notice: "You lose most if the stock ends exactly at the strike. You need a move bigger than both premiums combined to profit.",
    legs: (s) => [
      { instrument: "call", side: "long", qty: 1, strike: roundStrike(s) },
      { instrument: "put", side: "long", qty: 1, strike: roundStrike(s) },
    ],
  },
  {
    id: "strangle",
    label: "Strangle",
    purpose: "Buy an out-of-the-money put and call: a cheaper bet on a big move than the straddle.",
    notice: "Cheaper than the straddle, so the maximum loss is smaller, but the stock has to move further before you profit.",
    legs: (s) => [
      { instrument: "put", side: "long", qty: 1, strike: otm(s, -0.1) },
      { instrument: "call", side: "long", qty: 1, strike: otm(s, 0.1) },
    ],
  },
  {
    id: "bull-call-spread",
    label: "Bull call spread",
    purpose: "Buy a call and sell a higher-strike call: a cheaper bullish bet with a capped payoff.",
    notice: "Both the gain and the loss are capped: the most you can make is the gap between strikes minus what you paid.",
    legs: (s) => [
      { instrument: "call", side: "long", qty: 1, strike: roundStrike(s) },
      { instrument: "call", side: "short", qty: 1, strike: otm(s, 0.1) },
    ],
  },
  {
    id: "collar",
    label: "Collar",
    purpose: "Own the shares, buy a put below and sell a call above: the call's premium pays for the put.",
    notice: "Profit is boxed in between the two strikes. Look at the net premium: it can be close to zero.",
    legs: (s) => [
      { instrument: "stock", side: "long", qty: 1, strike: 0 },
      { instrument: "put", side: "long", qty: 1, strike: otm(s, -0.1) },
      { instrument: "call", side: "short", qty: 1, strike: otm(s, 0.1) },
    ],
  },
];

/** The x-range to draw: wide enough to show every kink and the break-evens, at least ±50% of spot. */
export function priceRange(legs: Leg[], spot: number): [number, number] {
  const strikes = legs.filter((l) => l.instrument !== "stock").map((l) => l.strike);
  const lo = Math.min(spot * 0.5, ...strikes.map((k) => k * 0.8));
  const hi = Math.max(spot * 1.5, ...strikes.map((k) => k * 1.2));
  return [Math.max(0, Math.floor(lo)), Math.ceil(hi)];
}

/** Sample points for a chart: an even grid plus every kink in range, so the bends are drawn sharp. */
export function samplePrices(lo: number, hi: number, kinks: number[], n = 160): number[] {
  const xs = Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
  for (const k of kinks) if (k > lo && k < hi) xs.push(k);
  return xs.sort((a, b) => a - b).filter((x, i, a) => i === 0 || x - a[i - 1] > 1e-9);
}
