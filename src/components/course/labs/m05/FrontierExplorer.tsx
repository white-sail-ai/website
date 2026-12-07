"use client";

import { useState } from "react";
import { formatNumber } from "@/lib/course/format";
import { XYChart, type Series } from "../../charts/XYChart";
import { nice } from "../../charts/scale";
import type { LabProps } from "../registry";
import { Choice, Controls, LabPanel, NumberInput, Readout, Readouts, Slider, downloadText } from "../kit";
import lab from "../Lab.module.css";
import styles from "./Frontier.module.css";
import { FrontierChart, LegendKey, type PlotPoint } from "./FrontierChart";
import { analyze, sweep, withNewAsset, type Analysis, type Asset, type Point } from "./frontier";

// Module 5 lab: the efficient-frontier explorer. Start with two or three hypothetical assets, add a
// fourth with a chosen correlation to the others, and watch the frontier move up and to the left
// while the old one stays on the chart, dashed. The math is in frontier.ts (closed form when short
// sales are allowed). Every number here is an assumption for teaching, not a forecast or a fact.

type AssetInput = { name: string; mu: number; sigma: number };

// Hypothetical annual assumptions, in percent. Plausible in size, not estimates of any real market.
const BASE: AssetInput[] = [
  { name: "US stocks", mu: 7, sigma: 16 },
  { name: "Bonds", mu: 4, sigma: 6 },
  { name: "Single tech stock", mu: 10, sigma: 30 },
];
// Correlations: stocks with bonds, stocks with the tech stock, bonds with the tech stock.
const CORR = { sb: 0.2, st: 0.65, bt: 0.1 };
const NEW = { mu: 6, sigma: 15, rho: 0 };
const NEW_NAME = "New asset";
const RF = 3;

const RHO_MIN = -0.5;
const RHO_MAX = 0.9;

const pct = (v: number, digits = 1) => formatNumber(v, "pct", "", digits);
const num = (v: number, digits = 2) => formatNumber(v, "num", "", digits);
const corrText = (v: number) => num(v, 2);

/** Linear interpolation of volatility at return m along an efficient half (sorted by return). */
function volAt(upper: Point[], m: number): number | null {
  for (let i = 1; i < upper.length; i++) {
    const [s0, m0] = upper[i - 1];
    const [s1, m1] = upper[i];
    if (m >= m0 && m <= m1) return m1 === m0 ? s0 : s0 + ((s1 - s0) * (m - m0)) / (m1 - m0);
  }
  return null;
}

function Weight({ w }: { w: number | undefined }) {
  if (w === undefined || !Number.isFinite(w)) return <>n/a</>;
  if (w < -0.0005)
    return (
      <span className={styles.short}>
        {pct(w)} <span>(short)</span>
      </span>
    );
  return <>{pct(Math.abs(w) < 0.0005 ? 0 : w)}</>;
}

export default function FrontierExplorer(props: LabProps) {
  void props;
  const [count, setCount] = useState<"2" | "3">("2");
  const [inputs, setInputs] = useState<AssetInput[]>(BASE);
  const [corr, setCorr] = useState(CORR);
  const [added, setAdded] = useState(false);
  const [nx, setNx] = useState(NEW);
  const [rfPct, setRfPct] = useState(RF);
  const [shorts, setShorts] = useState<"allowed" | "banned">("allowed");

  const reset = () => {
    setCount("2");
    setInputs(BASE);
    setCorr(CORR);
    setAdded(false);
    setNx(NEW);
    setRfPct(RF);
    setShorts("allowed");
  };

  // ----- Inputs as decimals -----
  const n = count === "3" ? 3 : 2;
  const base: Asset[] = inputs.slice(0, n).map((a) => ({ name: a.name, mu: a.mu / 100, sigma: a.sigma / 100 }));
  const baseCorr =
    n === 3
      ? [
          [1, corr.sb, corr.st],
          [corr.sb, 1, corr.bt],
          [corr.st, corr.bt, 1],
        ]
      : [
          [1, corr.sb],
          [corr.sb, 1],
        ];
  const extra: Asset = { name: NEW_NAME, mu: nx.mu / 100, sigma: nx.sigma / 100 };
  const rf = rfPct / 100;
  const allowShorts = shorts === "allowed";

  // The axes depend only on the inputs, never on the results, so the picture holds still while a
  // slider moves the frontier. The new asset counts even before it's added, for the same reason.
  const everyone = [...base, extra];
  const xMax = nice(0, Math.max(...everyone.map((a) => a.sigma)) * 1.2)[1];
  const [yMin, yMax] = nice(Math.min(0, rf, ...everyone.map((a) => a.mu)), Math.max(...everyone.map((a) => a.mu)) * 1.3);

  // ----- The analysis: now, and before the new asset was added -----
  const assets = added ? [...base, extra] : base;
  const now: Analysis = analyze(assets, added ? withNewAsset(baseCorr, nx.rho) : baseCorr, rf, allowShorts, yMin, yMax);
  const before: Analysis | null = added ? analyze(base, baseCorr, rf, allowShorts, yMin, yMax) : null;
  const baseBroken = (added ? before : now)?.ok === false;
  const t = now.ok ? now.tangency : null;
  const t0 = before?.ok ? before.tangency : null;
  const xSharpe = (extra.mu - rf) / extra.sigma;

  // ----- The chart -----
  const points: PlotPoint[] = [
    ...(t ? [{ name: "Tangency", sigma: t.sigma, mu: t.mu, kind: "tangency" as const }] : []),
    ...(now.ok ? [{ name: "Min variance", sigma: now.mvp.sigma, mu: now.mvp.mu, kind: "mvp" as const }] : []),
    ...(added ? [{ name: NEW_NAME, sigma: extra.sigma, mu: extra.mu, kind: "new" as const }] : []),
    ...base.map((a) => ({ name: a.name, sigma: a.sigma, mu: a.mu, kind: "asset" as const })),
    { name: "Risk-free", sigma: 0, mu: rf, kind: "rf" as const },
  ];

  const alt = !now.ok
    ? `Risk-return chart of the assets. ${now.detail}`
    : [
        `Risk-return chart: volatility across, expected return up.`,
        `The efficient frontier${added ? " with the new asset" : ""} starts at the minimum-variance portfolio, ${pct(now.mvp.sigma)} volatility and ${pct(now.mvp.mu)} expected return.`,
        t
          ? `The capital market line runs from the ${pct(rf, 2)} risk-free rate through the tangency portfolio (${pct(t.sigma)} volatility, ${pct(t.mu)} return), slope ${num(t.sharpe)}.`
          : "There is no tangency portfolio at this risk-free rate.",
        before?.ok ? `The dashed frontier without the new asset starts at ${pct(before.mvp.sigma)} volatility.` : "",
        `Assets: ${assets.map((a) => `${a.name} ${pct(a.sigma, 0)} volatility, ${pct(a.mu)} return`).join("; ")}.`,
      ]
        .filter(Boolean)
        .join(" ");

  // ----- What to notice -----
  let notice: string;
  if (!now.ok) notice = "Fix the correlations to see the frontier.";
  else if (!t)
    notice = `There is no tangency portfolio while the risk-free rate (${pct(rf, 2)}) is at or above the minimum-variance portfolio's return (${pct(now.mvp.mu)}). Lower the risk-free rate to see the capital market line.`;
  else if (!added)
    notice = `This is the frontier of your ${n} starting assets. The best you can do is the capital market line, with a Sharpe ratio of ${num(t.sharpe)}. Now add the new asset and watch where the blue curve goes.`;
  else if (!before?.ok) notice = "Fix the starting assets' correlations to compare before and after.";
  else {
    const dv = before.mvp.sigma - now.mvp.sigma;
    const ds = t && t0 ? t.sharpe - t0.sharpe : 0;
    const moved = dv > 0.0005 || ds > 0.005;
    const wNew = t?.w[t.w.length - 1] ?? 0;
    notice =
      `At correlation ${corrText(nx.rho)}, adding it moves the frontier ${moved ? "up and to the left" : "hardly at all"}: ` +
      `minimum volatility ${pct(before.mvp.sigma)} → ${pct(now.mvp.sigma)}, best Sharpe ratio ${t0 ? num(t0.sharpe) : "n/a"} → ${t ? num(t.sharpe) : "n/a"}.`;
    if (allowShorts && wNew < -0.005)
      notice += ` The tangency portfolio is now short the new asset (${pct(wNew)}): at this correlation the optimizer bets on the small gap between it and the others. On paper that pays; in practice it is only as good as your correlation estimates.`;
    else if (!allowShorts && wNew < 0.0005)
      notice += " With short sales banned, the optimizer gives it no weight: at this correlation it offers nothing the other assets don't.";
    else if (allowShorts && Math.abs(nx.rho) < 0.001 && t && t0)
      notice += ` With zero correlation, Sharpe ratios add like perpendicular vectors: ${num(t0.sharpe)}² + ${num(xSharpe)}² ≈ ${num(t.sharpe)}².`;
  }

  // ----- The sweep: best Sharpe ratio against the new asset's correlation -----
  const rhos = Array.from({ length: Math.round((RHO_MAX - RHO_MIN) / 0.025) + 1 }, (_, i) => Math.round((RHO_MIN + i * 0.025) * 1000) / 1000);
  const rows = added && !baseBroken ? sweep(base, baseCorr, extra, rf, rhos) : [];
  const lsBefore = added ? analyze(base, baseCorr, rf, true, yMin, yMax) : null;
  const loBefore = added ? analyze(base, baseCorr, rf, false, yMin, yMax) : null;
  const sBeforeLS = lsBefore?.ok ? (lsBefore.tangency?.sharpe ?? null) : null;
  const sBeforeLO = loBefore?.ok ? (loBefore.tangency?.sharpe ?? null) : null;
  const loVals = rows.flatMap((r) => (r.longOnly === null ? [] : [r.longOnly]));
  const sweepTop = nice(0, Math.max(0.1, ...loVals, sBeforeLS ?? 0, sBeforeLO ?? 0) * 1.25)[1];
  const lsPoints: [number, number][] = [];
  for (const r of rows) {
    if (r.longShort === null) continue;
    lsPoints.push([r.rho, r.longShort]);
    if (r.longShort > sweepTop && r.rho > 0) break; // the line leaves the top of the chart
  }
  const loPoints: [number, number][] = rows.flatMap((r) => (r.longOnly === null ? [] : [[r.rho, r.longOnly] as [number, number]]));
  const sweepSeries: Series[] = [
    ...(lsPoints.length ? [{ label: "Long-short", points: lsPoints }] : []),
    ...(loPoints.length ? [{ label: "Long-only", points: loPoints, dashed: true }] : []),
  ];
  const lastValid = rows.filter((r) => r.longOnly !== null || r.longShort !== null).at(-1)?.rho;
  // Where the long-only optimizer stops holding the new asset, and where long-short starts shorting it.
  const dropOut = rows.find((r) => r.rho > RHO_MIN && r.wLongOnly !== null && r.wLongOnly < 0.0005)?.rho;
  const lsTurn = rows.find((r) => r.wLongShort !== null && r.wLongShort < -0.0005 && r.rho > 0)?.rho;
  const lsMin = lsPoints.reduce<[number, number] | null>((m, p) => (!m || p[1] < m[1] ? p : m), null);
  const yLines =
    sBeforeLS !== null && sBeforeLO !== null && Math.abs(sBeforeLS - sBeforeLO) > 0.005
      ? [
          { at: sBeforeLS, label: "Without it, long-short" },
          { at: sBeforeLO, label: "Without it, long-only" },
        ]
      : sBeforeLS !== null
        ? [{ at: sBeforeLS, label: "Without the new asset" }]
        : [];

  // ----- Data for the table and the download -----
  const frontierRows = (() => {
    if (!now.ok) return [];
    const step = yMax - yMin > 0.12 ? 0.01 : 0.005;
    const out: { m: number; now: number | null; before: number | null }[] = [];
    for (let m = Math.ceil(now.mvp.mu / step) * step; m <= yMax + 1e-9; m += step) {
      const v = volAt(now.upper, m);
      if (v === null || v > xMax * 1.5) break;
      out.push({ m, now: v, before: before?.ok ? volAt(before.upper, m) : null });
    }
    return out;
  })();

  const download = () => {
    const lines = [
      "# Efficient-frontier explorer, WhiteSail course Module 5. Hypothetical assumptions; annual; decimals.",
      `# Short sales: ${allowShorts ? "allowed" : "not allowed"}; risk-free rate: ${rf}; new asset correlation with the others: ${added ? nx.rho : "not added"}`,
      "kind,name,volatility,expected_return",
      ...assets.map((a) => `asset,${a.name},${a.sigma},${a.mu}`),
      `asset,Risk-free,0,${rf}`,
    ];
    const curveLines = (label: string, a: Analysis | null) =>
      a?.ok
        ? [
            `min_variance,${label},${a.mvp.sigma.toFixed(6)},${a.mvp.mu.toFixed(6)}`,
            ...(a.tangency ? [`tangency,${label},${a.tangency.sigma.toFixed(6)},${a.tangency.mu.toFixed(6)}`] : []),
            ...[...a.lower, ...a.upper].map((p) => `frontier,${label},${p[0].toFixed(6)},${p[1].toFixed(6)}`),
          ]
        : [];
    lines.push(...curveLines(added ? "with new asset" : "starting assets", now), ...curveLines("before adding", before));
    downloadText("m05-frontier.csv", lines.join("\n") + "\n", "text/csv");
  };

  const setInput = (i: number, key: "mu" | "sigma", v: number) => setInputs((xs) => xs.map((a, j) => (j === i ? { ...a, [key]: v } : a)));

  return (
    <div className={lab.lab}>
      <LabPanel
        title="Your starting assets"
        note="Hypothetical assumptions for illustration, not forecasts: annual expected returns and volatilities, plus a risk-free rate for cash. Change any of them."
      >
        <Choice
          legend="Start with"
          options={[
            { value: "2", label: "US stocks and bonds" },
            { value: "3", label: "Add a single tech stock" },
          ]}
          value={count}
          onChange={setCount}
        />
        <Controls>
          <Slider
            label="Risk-free rate (assumed)"
            value={rfPct}
            min={0}
            max={6}
            step={0.25}
            onChange={setRfPct}
            display={pct(rf, 2)}
            hint="What cash earns with no risk. The capital market line starts here."
          />
          <Choice
            legend="Short sales"
            options={[
              { value: "allowed", label: "Allowed (closed form)" },
              { value: "banned", label: "Not allowed (long-only)" },
            ]}
            value={shorts}
            onChange={setShorts}
          />
        </Controls>
        <details className={styles.assumptions}>
          <summary>Edit returns, volatilities and correlations</summary>
          <div className={styles.assumptionsBody}>
            <div className={styles.assetGrid}>
              {inputs.slice(0, n).map((a, i) => (
                <fieldset key={a.name} className={styles.group}>
                  <legend>{a.name}</legend>
                  <NumberInput label="Expected return" suffix="% a year" value={a.mu} min={-10} max={30} step={0.5} onChange={(v) => setInput(i, "mu", v)} />
                  <NumberInput label="Volatility" suffix="% a year" value={a.sigma} min={1} max={80} step={1} onChange={(v) => setInput(i, "sigma", v)} />
                </fieldset>
              ))}
            </div>
            <fieldset className={styles.group}>
              <legend>Correlations (−0.95 to 0.95)</legend>
              <div className={styles.assetGrid}>
                <NumberInput label="US stocks and bonds" value={corr.sb} min={-0.95} max={0.95} step={0.05} onChange={(v) => setCorr((c) => ({ ...c, sb: v }))} />
                {n === 3 && (
                  <>
                    <NumberInput label="US stocks and the tech stock" value={corr.st} min={-0.95} max={0.95} step={0.05} onChange={(v) => setCorr((c) => ({ ...c, st: v }))} />
                    <NumberInput label="Bonds and the tech stock" value={corr.bt} min={-0.95} max={0.95} step={0.05} onChange={(v) => setCorr((c) => ({ ...c, bt: v }))} />
                  </>
                )}
              </div>
            </fieldset>
          </div>
        </details>
      </LabPanel>

      <LabPanel
        title="Add an asset"
        note="A hypothetical new asset: think of any return stream that moves independently of stocks and bonds. Its correlation with each of the other assets starts at zero."
      >
        <div className={styles.actions}>
          <button type="button" className="button button-primary" onClick={() => setAdded((a) => !a)}>
            {added ? "Remove the new asset" : "Add the new asset"}
          </button>
          <button type="button" className="button button-ghost" onClick={reset}>
            Reset everything
          </button>
        </div>
        {added && (
          <Controls>
            <Slider
              label="Correlation with each other asset"
              value={nx.rho}
              min={RHO_MIN}
              max={RHO_MAX}
              step={0.05}
              onChange={(v) => setNx((x) => ({ ...x, rho: v }))}
              display={corrText(nx.rho)}
              hint="0 means it moves independently; 1 would make it a copy."
            />
            <Slider
              label="Its expected return"
              value={nx.mu}
              min={0}
              max={12}
              step={0.5}
              onChange={(v) => setNx((x) => ({ ...x, mu: v }))}
              display={pct(extra.mu)}
            />
            <Slider
              label="Its volatility"
              value={nx.sigma}
              min={2}
              max={40}
              step={1}
              onChange={(v) => setNx((x) => ({ ...x, sigma: v }))}
              display={pct(extra.sigma, 0)}
            />
          </Controls>
        )}
      </LabPanel>

      <figure className={styles.figure}>
        <h3 className={styles.figTitle}>The efficient frontier{added ? ", before and after" : ""}</h3>
        <ul className={styles.legend}>
          {now.ok && (
            <li>
              <LegendKey kind="now" />
              Frontier{added ? " with the new asset" : ""}
            </li>
          )}
          {added && (
            <li>
              <LegendKey kind="before" />
              Frontier before (dashed)
            </li>
          )}
          {t && (
            <li>
              <LegendKey kind="cml" />
              Capital market line
            </li>
          )}
          <li>
            <LegendKey kind="asset" />
            Asset
          </li>
          {added && (
            <li>
              <LegendKey kind="new" />
              New asset
            </li>
          )}
          {now.ok && (
            <li>
              <LegendKey kind="mvp" />
              Minimum-variance portfolio
            </li>
          )}
          {t && (
            <li>
              <LegendKey kind="tangency" />
              Tangency portfolio
            </li>
          )}
        </ul>
        {!now.ok && (
          <p className={styles.alert} role="alert">
            <strong>{now.reason === "not-positive-definite" ? "Impossible correlations. " : "No frontier to draw. "}</strong>
            {added && !baseBroken && now.reason === "not-positive-definite"
              ? `No set of returns can have correlation ${corrText(nx.rho)} with each of the other assets, given how they correlate with one another: the covariance matrix is not positive definite, so some mix of the assets would have negative variance. Move the new asset's correlation closer to zero.`
              : now.detail}
          </p>
        )}
        <FrontierChart
          alt={alt}
          xMax={xMax}
          yMin={yMin}
          yMax={yMax}
          now={now.ok ? now : null}
          before={before?.ok ? before : null}
          cml={t ? { rf, slope: t.sharpe } : null}
          points={points}
        />
        <figcaption className={styles.caption}>
          Each point on the frontier is the lowest-volatility mix of the assets for that expected return. The bold upper half is
          efficient; the faint lower half earns less for the same risk. {allowShorts ? "Short sales are allowed, so weights can be negative." : "Short sales are not allowed: every weight is zero or more."}
        </figcaption>
        <details className={styles.dataTables}>
          <summary>Show the data</summary>
          <div>
            <div className={lab.scroll} tabIndex={0} role="region" aria-label="Assets and portfolios">
              <table className={lab.table}>
                <caption className={styles.tableCaption}>Assets and portfolios</caption>
                <thead>
                  <tr>
                    <th scope="col">Point</th>
                    <th scope="col">Expected return</th>
                    <th scope="col">Volatility</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((p) => (
                    <tr key={`${p.kind}-${p.name}`}>
                      <th scope="row">{p.name}</th>
                      <td>{pct(p.mu, 2)}</td>
                      <td>{pct(p.sigma, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {frontierRows.length > 0 && (
              <div className={lab.scroll} tabIndex={0} role="region" aria-label="Volatility along the efficient frontier">
                <table className={lab.table}>
                  <caption className={styles.tableCaption}>Volatility along the efficient frontier</caption>
                  <thead>
                    <tr>
                      <th scope="col">Expected return</th>
                      <th scope="col">Volatility{added ? ", with the new asset" : ""}</th>
                      {added && <th scope="col">Volatility, before</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {frontierRows.map((r) => (
                      <tr key={r.m}>
                        <th scope="row">{pct(r.m)}</th>
                        <td>{r.now === null ? "n/a" : pct(r.now, 2)}</td>
                        {added && <td>{r.before === null ? "not reachable" : pct(r.before, 2)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </details>
      </figure>

      <Readouts label="Frontier results">
        <Readout
          label="Minimum volatility"
          value={now.ok ? pct(now.mvp.sigma) : "n/a"}
          note={before?.ok ? `Before adding: ${pct(before.mvp.sigma)}` : now.ok ? `At ${pct(now.mvp.mu)} expected return` : undefined}
        />
        <Readout
          label="Best Sharpe ratio"
          emphasis
          value={t ? num(t.sharpe) : "none"}
          note={before?.ok ? `Before adding: ${t0 ? num(t0.sharpe) : "none"}` : t ? "Slope of the capital market line" : "Lower the risk-free rate"}
        />
        <Readout
          label="Tangency portfolio"
          value={t ? `${pct(t.mu)} / ${pct(t.sigma)}` : "none"}
          note={
            t
              ? "Expected return / volatility"
              : now.ok
                ? `Needs a risk-free rate below the minimum-variance return, ${pct(now.mvp.mu)}`
                : undefined
          }
        />
      </Readouts>

      <p className={styles.notice} aria-live="polite">
        {notice}
      </p>

      {now.ok && (
        <div className={lab.scroll} tabIndex={0} role="region" aria-label="Portfolio weights">
          <table className={`${lab.table} ${styles.weights}`}>
            <caption className={styles.tableCaption}>Portfolio weights</caption>
            <thead>
              <tr>
                <th scope="col">Asset</th>
                <th scope="col">Minimum variance</th>
                <th scope="col">Tangency</th>
                {added && <th scope="col">Min. variance, without it</th>}
                {added && <th scope="col">Tangency, without it</th>}
              </tr>
            </thead>
            <tbody>
              {assets.map((a, i) => (
                <tr key={a.name}>
                  <th scope="row">{a.name}</th>
                  <td>
                    <Weight w={now.mvp.w[i]} />
                  </td>
                  <td>{t ? <Weight w={t.w[i]} /> : "none"}</td>
                  {added && <td>{before?.ok ? i < base.length ? <Weight w={before.mvp.w[i]} /> : "not held" : "n/a"}</td>}
                  {added && <td>{t0 ? i < base.length ? <Weight w={t0.w[i]} /> : "not held" : "none"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {added && sweepSeries.length > 0 && (
        <section className={styles.sweep} aria-labelledby="m05-sweep">
          <h3 id="m05-sweep" className={styles.figTitle}>
            Every correlation at once
          </h3>
          <p className={styles.caption}>
            The best Sharpe ratio you can reach with the new asset, for every correlation it could have with the others. Your
            other settings stay as they are.
          </p>
          <XYChart
            alt={
              `Line chart of the best Sharpe ratio against the new asset's correlation with each other asset, from ${num(RHO_MIN, 1)} to ${num(lastValid ?? RHO_MAX, 2)}.` +
              (loPoints.length ? ` Long-only: ${num(loPoints[0][1])} at ${num(RHO_MIN, 1)}, falling to the no-new-asset level of ${sBeforeLO !== null ? num(sBeforeLO) : "n/a"}${dropOut !== undefined ? ` by a correlation of about ${num(dropOut, 2)}` : ""}.` : "") +
              (lsMin ? ` Long-short: lowest, ${num(lsMin[1])}, near a correlation of ${num(lsMin[0], 2)}${lsTurn !== undefined ? ", then rising again as the optimizer shorts the new asset against the others" : ""}.` : "")
            }
            caption={`The gain from a new asset shrinks as its correlation with what you hold rises.${dropOut !== undefined ? ` Long-only, it drops out of the portfolio at about ${num(dropOut, 2)}.` : ""} ${lsTurn !== undefined ? ` Long-short, the line turns up again past about ${num(lsTurn, 2)}: the optimizer shorts the new asset against the others, a gain that exists only if the correlations are exactly right.` : ""}${lastValid !== undefined && lastValid < RHO_MAX ? ` The lines stop near ${num(lastValid, 2)}, where these correlations become impossible together.` : ""}`}
            series={sweepSeries}
            x={{ label: "Correlation of the new asset with each other asset", fmt: "num", digits: 1, min: RHO_MIN, max: RHO_MAX }}
            y={{ label: "Best Sharpe ratio", fmt: "num", digits: 2, min: 0, max: sweepTop }}
            xLines={[{ at: nx.rho, label: "Now" }]}
            yLines={yLines}
            height={320}
            table={rows
              .filter((r) => Math.abs(Math.round(r.rho * 10) - r.rho * 10) < 1e-6)
              .map((r) => ({ x: r.rho, values: sweepSeries.map((s) => (s.label === "Long-short" ? r.longShort : r.longOnly)) }))}
          />
        </section>
      )}

      <LabPanel title="How the lab computes it">
        <div className={styles.math}>
          <p>
            With short sales allowed, the frontier has a closed form. Write Σ for the covariance matrix (Σᵢⱼ = ρᵢⱼσᵢσⱼ), μ for
            the expected returns and 1 for a vector of ones, and let <span className={styles.formula}>A = 1ᵀΣ⁻¹1</span>,{" "}
            <span className={styles.formula}>B = 1ᵀΣ⁻¹μ</span>, <span className={styles.formula}>C = μᵀΣ⁻¹μ</span> and{" "}
            <span className={styles.formula}>D = AC − B²</span>. Minimizing wᵀΣw subject to weights summing to 1 and an expected
            return of m gives variance <span className={styles.formula}>(A m² − 2B m + C) / D</span>.
          </p>
          <p>
            The minimum-variance portfolio is <span className={styles.formula}>Σ⁻¹1 / A</span>, with volatility 1/√A. The
            tangency portfolio is <span className={styles.formula}>Σ⁻¹(μ − r 1) / (B − A r)</span> for a risk-free rate r below
            B/A, and the capital market line&apos;s slope, the best Sharpe ratio, is{" "}
            <span className={styles.formula}>√(C − 2B r + A r²)</span>.
          </p>
          <p>
            Long-only has no closed form. The lab tries every subset of assets as the set held, solves the same problem on that
            subset, and keeps the best answer with no negative weight: exact for a handful of assets. A correlation matrix must be
            positive definite (no mix of assets can have negative variance); when your numbers break that, the lab says so
            instead of drawing.
          </p>
        </div>
        <div className={styles.actions}>
          <button type="button" className="button button-ghost" onClick={download}>
            Download the frontier (CSV)
          </button>
        </div>
      </LabPanel>
    </div>
  );
}
