// Mean-variance math for the Module 5 frontier explorer. Pure functions, no React, so Node can test
// them directly. Everything is a decimal (0.07 is 7%) and annual.
//
// The closed form (long-short allowed): with covariance matrix S, expected returns mu and a vector of
// ones, let A = 1'S⁻¹1, B = 1'S⁻¹mu, C = mu'S⁻¹mu and D = AC − B². The minimum-variance portfolio
// with expected return m has variance (A m² − 2B m + C) / D and weights
// S⁻¹[(C − B m) 1 + (A m − B) mu] / D. With a risk-free rate rf the tangency portfolio is
// S⁻¹(mu − rf 1) / (B − A rf), and the capital market line has slope sqrt(C − 2B rf + A rf²).
//
// Long-only (no short sales) has no closed form; with at most five assets we solve it exactly by
// trying every subset of assets as the set held (the KKT active sets) and keeping the best feasible
// answer.

export type Vec = number[];
export type Mat = number[][];

export type Asset = { name: string; mu: number; sigma: number };

export type Portfolio = { w: Vec; mu: number; sigma: number };

/** A frontier, or the reason there isn't one. */
export type FrontierResult =
  | { ok: true; frontier: Frontier }
  | { ok: false; reason: "not-positive-definite" | "same-returns"; detail: string };

export type Frontier = {
  mu: Vec;
  cov: Mat;
  /** 1'S⁻¹1, 1'S⁻¹mu, mu'S⁻¹mu and AC − B². */
  A: number;
  B: number;
  C: number;
  D: number;
  mvp: Portfolio;
};

const dot = (a: Vec, b: Vec) => a.reduce((s, v, i) => s + v * b[i], 0);
const sum = (a: Vec) => a.reduce((s, v) => s + v, 0);

/** S[i][j] = corr[i][j] · sigma[i] · sigma[j]. */
export function covariance(sigma: Vec, corr: Mat): Mat {
  return sigma.map((si, i) => sigma.map((sj, j) => (i === j ? si * si : corr[i][j] * si * sj)));
}

export function quad(w: Vec, S: Mat): number {
  let v = 0;
  for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) v += w[i] * S[i][j] * w[j];
  return v;
}

/**
 * Cholesky factor L (S = L L'), or null when S isn't positive definite. A pivot below `tol` times
 * the diagonal means some asset is (almost) an exact combination of the others: its variance left
 * unexplained by the earlier assets, 1 − R², is under `tol`.
 */
export function cholesky(S: Mat, tol = 1e-6): Mat | null {
  const n = S.length;
  const L: Mat = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    let d = S[j][j];
    for (let k = 0; k < j; k++) d -= L[j][k] * L[j][k];
    if (!(S[j][j] > 0) || !(d > tol * S[j][j])) return null;
    L[j][j] = Math.sqrt(d);
    for (let i = j + 1; i < n; i++) {
      let s = S[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = s / L[j][j];
    }
  }
  return L;
}

/** Solves (L L') x = b by forward and back substitution. */
export function cholSolve(L: Mat, b: Vec): Vec {
  const n = L.length;
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
    y[i] = s / L[i][i];
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k];
    x[i] = s / L[i][i];
  }
  return x;
}

/** Is this correlation matrix possible? (Symmetric, ones on the diagonal, positive definite.) */
export function isValidCorrelation(corr: Mat): boolean {
  return cholesky(corr) !== null;
}

/** The closed-form (long-short) frontier for these assets. */
export function frontier(mu: Vec, cov: Mat): FrontierResult {
  const L = cholesky(cov);
  if (!L)
    return {
      ok: false,
      reason: "not-positive-definite",
      detail:
        "These correlations can't all hold at once: the covariance matrix is not positive definite, so some mix of the assets would have zero or negative variance. Bring the correlations closer to zero.",
    };
  const ones = mu.map(() => 1);
  const inv1 = cholSolve(L, ones);
  const invMu = cholSolve(L, mu);
  const A = sum(inv1);
  const B = sum(invMu);
  const C = dot(mu, invMu);
  const D = A * C - B * B;
  if (!(D > 1e-12 * Math.max(1, A * C)))
    return {
      ok: false,
      reason: "same-returns",
      detail: "Every asset has the same expected return, so the frontier shrinks to a single point. Give one asset a different return.",
    };
  const w = inv1.map((v) => v / A);
  return { ok: true, frontier: { mu, cov, A, B, C, D, mvp: { w, mu: B / A, sigma: Math.sqrt(1 / A) } } };
}

/** Volatility of the minimum-variance portfolio with expected return m. */
export function sigmaAt(f: Frontier, m: number): number {
  return Math.sqrt(Math.max(0, (f.A * m * m - 2 * f.B * m + f.C) / f.D));
}

/** Weights of the minimum-variance portfolio with expected return m. */
export function weightsAt(f: Frontier, m: number): Vec {
  const L = cholesky(f.cov)!;
  const rhs = f.mu.map((mi) => ((f.C - f.B * m) + (f.A * m - f.B) * mi) / f.D);
  return cholSolve(L, rhs);
}

/**
 * The tangency portfolio for a risk-free rate, or null when rf is at or above the minimum-variance
 * portfolio's expected return (then no fully invested portfolio on the efficient half is tangent).
 */
export function tangency(f: Frontier, rf: number): (Portfolio & { sharpe: number }) | null {
  const denom = f.B - f.A * rf;
  if (!(denom > 1e-9)) return null;
  const L = cholesky(f.cov)!;
  const z = cholSolve(
    L,
    f.mu.map((m) => m - rf),
  );
  const w = z.map((v) => v / denom);
  const mu = dot(w, f.mu);
  const sigma = Math.sqrt(quad(w, f.cov));
  return { w, mu, sigma, sharpe: (mu - rf) / sigma };
}

/** The best Sharpe ratio available (the slope of the capital market line): sqrt(C − 2B rf + A rf²). */
export function maxSharpe(f: Frontier, rf: number): number {
  return Math.sqrt(Math.max(0, f.C - 2 * f.B * rf + f.A * rf * rf));
}

/** Points [volatility, return] along the frontier for returns from lo to hi. */
export function curve(f: Frontier, lo: number, hi: number, steps = 120): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const m = lo + ((hi - lo) * i) / steps;
    out.push([sigmaAt(f, m), m]);
  }
  return out;
}

// ----- Long-only (no short sales) -----

/** Every non-empty subset of 0..n-1, as index lists. */
function subsets(n: number): number[][] {
  const out: number[][] = [];
  for (let mask = 1; mask < 1 << n; mask++) {
    const s: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) s.push(i);
    out.push(s);
  }
  return out;
}

const pick = (v: Vec, s: number[]) => s.map((i) => v[i]);
const pickM = (M: Mat, s: number[]) => s.map((i) => s.map((j) => M[i][j]));
const spread = (n: number, s: number[], ws: Vec) => {
  const w = new Array<number>(n).fill(0);
  s.forEach((i, k) => (w[i] = ws[k]));
  return w;
};
const NEG = -1e-10;

/** Long-only minimum-variance portfolio (weights ≥ 0, summing to 1). Needs a positive-definite cov. */
export function longOnlyMvp(mu: Vec, cov: Mat): Portfolio {
  const n = mu.length;
  let best: Portfolio | null = null;
  for (const s of subsets(n)) {
    const L = cholesky(pickM(cov, s), 1e-12);
    if (!L) continue;
    const z = cholSolve(
      L,
      s.map(() => 1),
    );
    const a = sum(z);
    const ws = z.map((v) => v / a);
    if (ws.some((v) => v < NEG)) continue;
    const w = spread(n, s, ws);
    const sigma = Math.sqrt(quad(w, cov));
    if (!best || sigma < best.sigma) best = { w, mu: dot(w, mu), sigma };
  }
  return best!;
}

/** Long-only minimum-variance portfolio with expected return m, or null if m is out of reach. */
export function longOnlyAt(mu: Vec, cov: Mat, m: number): Portfolio | null {
  const n = mu.length;
  const tolM = 1e-12;
  let best: Portfolio | null = null;
  for (const s of subsets(n)) {
    let ws: Vec;
    if (s.length === 1) {
      if (Math.abs(mu[s[0]] - m) > 1e-9) continue;
      ws = [1];
    } else {
      const L = cholesky(pickM(cov, s), 1e-12);
      if (!L) continue;
      const ms = pick(mu, s);
      const inv1 = cholSolve(
        L,
        s.map(() => 1),
      );
      const invMu = cholSolve(L, ms);
      const A = sum(inv1);
      const B = sum(invMu);
      const C = dot(ms, invMu);
      const D = A * C - B * B;
      if (!(D > tolM)) continue;
      const rhs = ms.map((mi) => ((C - B * m) + (A * m - B) * mi) / D);
      ws = cholSolve(L, rhs);
    }
    if (ws.some((v) => v < NEG)) continue;
    const w = spread(n, s, ws).map((v) => Math.max(0, v));
    const sigma = Math.sqrt(quad(w, cov));
    if (!best || sigma < best.sigma) best = { w, mu: dot(w, mu), sigma };
  }
  return best;
}

/** Long-only portfolio with the highest Sharpe ratio, or null if no asset beats the risk-free rate. */
export function longOnlyTangency(mu: Vec, cov: Mat, rf: number): (Portfolio & { sharpe: number }) | null {
  const n = mu.length;
  let best: (Portfolio & { sharpe: number }) | null = null;
  for (const s of subsets(n)) {
    const L = cholesky(pickM(cov, s), 1e-12);
    if (!L) continue;
    const z = cholSolve(
      L,
      s.map((i) => mu[i] - rf),
    );
    const a = sum(z);
    if (!(a > 1e-12)) continue;
    const ws = z.map((v) => v / a);
    if (ws.some((v) => v < NEG)) continue;
    const w = spread(n, s, ws).map((v) => Math.max(0, v));
    const pm = dot(w, mu);
    const sigma = Math.sqrt(quad(w, cov));
    if (pm - rf <= 0) continue;
    const sharpe = (pm - rf) / sigma;
    if (!best || sharpe > best.sharpe) best = { w, mu: pm, sigma, sharpe };
  }
  return best;
}

/** Long-only frontier points [volatility, return] from the lowest to the highest asset return. */
export function longOnlyCurve(mu: Vec, cov: Mat, steps = 120): [number, number][] {
  const lo = Math.min(...mu);
  const hi = Math.max(...mu);
  const out: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const m = lo + ((hi - lo) * i) / steps;
    const p = longOnlyAt(mu, cov, m);
    if (p) out.push([p.sigma, m]);
  }
  return out;
}

// ----- Building the inputs -----

/**
 * The correlation matrix with a new asset appended whose correlation with every existing asset is
 * rho.
 */
export function withNewAsset(corr: Mat, rho: number): Mat {
  const n = corr.length;
  return [...corr.map((row) => [...row, rho]), [...new Array<number>(n).fill(rho), 1]];
}

// ----- What the explorer draws -----

export type Point = [number, number];

export type Analysis =
  | {
      ok: true;
      mvp: Portfolio;
      tangency: (Portfolio & { sharpe: number }) | null;
      /** The efficient half (returns at or above the minimum-variance portfolio's) and the rest. */
      upper: Point[];
      lower: Point[];
    }
  | { ok: false; reason: "not-positive-definite" | "same-returns"; detail: string };

/**
 * Everything the chart and readouts need for one set of assets: the minimum-variance and tangency
 * portfolios and the frontier, closed form when short sales are allowed, by active sets when not.
 * Long-short curves are sampled for returns from yLo to yHi.
 */
export function analyze(assets: Asset[], corr: Mat, rf: number, shorts: boolean, yLo: number, yHi: number, steps = 100): Analysis {
  const mu = assets.map((a) => a.mu);
  const cov = covariance(
    assets.map((a) => a.sigma),
    corr,
  );
  const r = frontier(mu, cov);
  if (!r.ok) return r;
  const f = r.frontier;
  if (shorts) {
    const m0 = f.mvp.mu;
    return {
      ok: true,
      mvp: f.mvp,
      tangency: tangency(f, rf),
      lower: curve(f, Math.min(yLo, m0), m0, steps),
      upper: curve(f, m0, Math.max(yHi, m0), steps),
    };
  }
  const mvp = longOnlyMvp(mu, cov);
  const pts = longOnlyCurve(mu, cov, steps * 2);
  const at: Point = [mvp.sigma, mvp.mu];
  return {
    ok: true,
    mvp,
    tangency: longOnlyTangency(mu, cov, rf),
    lower: [...pts.filter((p) => p[1] < mvp.mu), at],
    upper: [at, ...pts.filter((p) => p[1] > mvp.mu)],
  };
}

export type SweepRow = {
  rho: number;
  /** Best Sharpe ratio with and without short sales. */
  longShort: number | null;
  longOnly: number | null;
  /** The new asset's weight in each tangency portfolio. */
  wLongShort: number | null;
  wLongOnly: number | null;
};

/**
 * The best Sharpe ratio with the new asset added, for each correlation in `rhos`, with and without
 * short sales. Null where the correlations are impossible together or no portfolio beats cash.
 */
export function sweep(base: Asset[], corr: Mat, extra: Asset, rf: number, rhos: number[]): SweepRow[] {
  const assets = [...base, extra];
  const mu = assets.map((a) => a.mu);
  const sig = assets.map((a) => a.sigma);
  return rhos.map((rho) => {
    const cov = covariance(sig, withNewAsset(corr, rho));
    const r = frontier(mu, cov);
    if (!r.ok) return { rho, longShort: null, longOnly: null, wLongShort: null, wLongOnly: null };
    const ls = tangency(r.frontier, rf);
    const lo = longOnlyTangency(mu, cov, rf);
    return {
      rho,
      longShort: ls?.sharpe ?? null,
      longOnly: lo?.sharpe ?? null,
      wLongShort: ls ? ls.w[ls.w.length - 1] : null,
      wLongOnly: lo ? lo.w[lo.w.length - 1] : null,
    };
  });
}
