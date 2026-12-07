"use client";

import { useId, useState } from "react";
import type { LabProps } from "../registry";
import { Choice, Controls, LabPanel, NumberInput, Readout, Readouts, Slider, downloadText } from "../kit";
import { XYChart, type Series } from "../../charts/XYChart";
import { applePeriods, calc, getFigure } from "@/lib/course/figures";
import { formatNumber } from "@/lib/course/format";
import labStyles from "../Lab.module.css";
import styles from "./Dcf.module.css";
import {
  CELL_INK,
  DIVERGING_FILLS,
  DIVERGING_LABELS,
  SEQUENTIAL_FILLS,
  YEARS,
  dcf,
  divergingBin,
  equityBridge,
  onePointMoves,
  sensitivityGrid,
  sequentialBin,
  valueVsWacc,
  type Assumptions,
  type BalanceSheet,
  type GridAxis,
} from "./dcf";

// Module 4 lab: a DCF of Apple you can steer. Base-year free cash flow comes from the FY2026 10-K
// (cash from operations minus capital expenditure; capex is stored as a positive payment), grows for
// five years at the learner's rate, then forever at the terminal rate; everything is discounted at
// WACC with the end-of-year convention. The bridge to equity uses Apple's cash, marketable securities
// and debt at fiscal year end, and the share count on the 10-K cover. Apple's share price is not in
// the data (it needs a dated quote), so the price to compare is the learner's own input.

const num = (k: string) => getFigure(k)?.value ?? null;

type BaseId = "fy2026" | "fy2026-sbc" | "avg3";
const BASES: { value: BaseId; label: string; fcf: number | null; how: string }[] = [
  {
    value: "fy2026",
    label: "FY2026",
    fcf: calc("cfo.FY2026 - capex.FY2026"),
    how: "Fiscal 2026 cash from operations minus capital expenditure.",
  },
  {
    value: "fy2026-sbc",
    label: "FY2026, stock pay as a cost",
    fcf: calc("cfo.FY2026 - capex.FY2026 - sbc.FY2026"),
    how: "The same, minus share-based compensation, which the cash flow statement adds back but shareholders pay for through dilution.",
  },
  {
    value: "avg3",
    label: "Average FY2024–FY2026",
    fcf: calc("(cfo.FY2024 - capex.FY2024 + cfo.FY2025 - capex.FY2025 + cfo.FY2026 - capex.FY2026) / 3"),
    how: "Cash from operations minus capital expenditure, averaged over three fiscal years to smooth out one unusual year.",
  },
];

const BS_KEYS = {
  cash: "cash.FY2026",
  securitiesCurrent: "securitiesCurrent.FY2026",
  securitiesNoncurrent: "securitiesNoncurrent.FY2026",
  commercialPaper: "commercialPaper.FY2026",
  termDebtCurrent: "termDebtCurrent.FY2026",
  termDebtNoncurrent: "termDebtNoncurrent.FY2026",
  shares: "sharesOutstanding.cover",
} as const;

function loadBalanceSheet(): BalanceSheet | null {
  const out = {} as Record<keyof BalanceSheet, number>;
  for (const [k, key] of Object.entries(BS_KEYS)) {
    const v = num(key);
    if (v === null) return null;
    out[k as keyof BalanceSheet] = v;
  }
  return out;
}
const BS = loadBalanceSheet();

// The starting comparison price: Apple's public float on the 10-K cover divided by the shares
// outstanding on the next 10-Q cover. A rough, stale stand-in for the share price on the float's date
// (the float leaves out shares held by insiders), never presented as today's price.
const FLOAT_PRICE = calc("round(publicFloat / sharesOutstanding.q2Cover)");
const FLOAT_DATE = getFigure("publicFloat")?.asOf ?? null;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-09-26" → "Sep 26, 2026", without time zones. */
function fmtDate(iso: string | null | undefined) {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : "date pending";
}
const VALUATION_DATE = fmtDate(applePeriods.FY2026?.end);
const SHARES_DATE = fmtDate(getFigure("sharesOutstanding.cover")?.asOf);
const SOURCE = getFigure("cfo.FY2026")?.source?.title ?? "Apple's Form 10-K";

// Rates live in state as percents (8.5), so slider steps stay exact; the math gets decimals.
type Pct = { growth: number; wacc: number; terminalGrowth: number };
type PresetId = "conservative" | "base" | "optimistic";
const PRESETS: Record<PresetId, Pct & { label: string }> = {
  conservative: { label: "Conservative", growth: 2, wacc: 10, terminalGrowth: 1.5 },
  base: { label: "Base", growth: 5, wacc: 8.5, terminalGrowth: 2.5 },
  optimistic: { label: "Optimistic", growth: 9, wacc: 7.5, terminalGrowth: 3 },
};
const toDecimals = (p: Pct): Assumptions => ({ growth: p.growth / 100, wacc: p.wacc / 100, terminalGrowth: p.terminalGrowth / 100 });

type GridMode = "wacc-terminal" | "wacc-growth";
const GRID: Record<GridMode, { col: GridAxis; colStep: number; colName: string; colShort: string }> = {
  "wacc-terminal": { col: "terminalGrowth", colStep: 0.005, colName: "Terminal growth", colShort: "terminal growth" },
  "wacc-growth": { col: "growth", colStep: 0.01, colName: "Growth, years 1–5", colShort: "five-year growth" },
};
const WACC_STEP = 0.01;

const pct = (v: number, digits = 1) => formatNumber(v, "pct", "", digits);
const usdPs = (v: number, digits = 2) => formatNumber(v, "usd-ps", "", digits);
const big = (v: number) => (Math.abs(v) >= 1e12 ? formatNumber(v, "usd-t") : formatNumber(v, "usd-b"));
const bn = (v: number) => formatNumber(v / 1e9, "num", "", 1);
const signed = (v: number, f: (x: number) => string) => (v > 0 ? `+${f(v)}` : f(v));
/** "26.7% below" / "12.0% above" for a value against a price. */
const versus = (value: number, price: number) => {
  const gap = value / price - 1;
  return Math.abs(gap) < 0.0005 ? "equal to" : `${pct(Math.abs(gap))} ${gap > 0 ? "above" : "below"}`;
};

export default function DcfExplorer(props: LabProps) {
  void props;
  const ids = useId();
  const [p, setP] = useState<Pct>(PRESETS.base);
  const [baseId, setBaseId] = useState<BaseId>("fy2026");
  const [price, setPrice] = useState<number>(FLOAT_PRICE ?? 0);
  const [mode, setMode] = useState<GridMode>("wacc-terminal");
  const [guess, setGuess] = useState<"wacc" | "growth" | "same" | null>(null);

  const base = BASES.find((b) => b.value === baseId)!;
  const fcf0 = base.fcf;
  const a = toDecimals(p);
  const preset = (Object.keys(PRESETS) as PresetId[]).find(
    (k) => PRESETS[k].growth === p.growth && PRESETS[k].wacc === p.wacc && PRESETS[k].terminalGrowth === p.terminalGrowth,
  );
  const hasPrice = price > 0;

  if (fcf0 === null || BS === null) {
    return (
      <LabPanel title="DCF sensitivity explorer">
        <p className={styles.alert}>
          A figure this lab needs from Apple&apos;s 10-K is still pending verification, so the valuation can&apos;t be computed yet.
        </p>
      </LabPanel>
    );
  }

  const r = dcf(fcf0, a);
  const bridge = r.ok ? equityBridge(r.enterpriseValue, BS) : null;
  const perShare = bridge?.perShare ?? null;
  const netCash = equityBridge(0, BS).netCash;
  const moves = onePointMoves(fcf0, a, BS);
  const g = GRID[mode];
  const grid = sensitivityGrid(fcf0, a, BS, "wacc", g.col, WACC_STEP, g.colStep);
  const gridValues = grid.cells.flat().filter((v): v is number => v !== null);
  const lo = Math.min(...gridValues);
  const hi = Math.max(...gridValues);
  const fill = (v: number) => (hasPrice ? DIVERGING_FILLS[divergingBin(v, price)] : SEQUENTIAL_FILLS[sequentialBin(v, lo, hi)]);

  // Which assumption moves value more at these settings: the average size of a one-point move either way.
  const avgAbs = (m: [number | null, number | null]) => (m[0] !== null && m[1] !== null ? (Math.abs(m[0]) + Math.abs(m[1])) / 2 : null);
  const waccMove = avgAbs(moves.wacc);
  const growthMove = avgAbs(moves.growth);
  const ratio = waccMove !== null && growthMove ? waccMove / growthMove : null;
  const answer = ratio === null ? null : ratio > 1.5 ? "wacc" : ratio < 1 / 1.5 ? "growth" : "same";
  // How a point of terminal growth compares with a point of WACC, in words.
  const tgUp = moves.terminalGrowth[1];
  const waccUp = moves.wacc[1] === null ? null : -moves.wacc[1];
  const tgVsWacc =
    tgUp === null || waccUp === null ? null : tgUp > 1.15 * waccUp ? "more than" : tgUp < 0.85 * waccUp ? "less than" : "about as much as";

  // The chart: value per share against WACC for the current terminal growth and one point either side.
  const gts = [a.terminalGrowth - 0.01, a.terminalGrowth, a.terminalGrowth + 0.01];
  const xMin = Math.max(0.05, Math.ceil((gts[2] + 0.025) * 400) / 400);
  const xMax = 0.14;
  const waccs: number[] = [];
  for (let w = xMin; w <= xMax + 1e-9; w += 0.0025) waccs.push(Math.round(w * 1e6) / 1e6);
  const series: Series[] = gts.map((gt, i) => ({
    label: `g ${pct(gt)}${i === 1 ? " (you)" : ""}`,
    points: valueVsWacc(fcf0, { ...a, terminalGrowth: gt }, BS, waccs),
    dashed: i !== 1,
  }));
  const tableRows = waccs
    .filter((w) => Math.abs(Math.round(w * 200) - w * 200) < 1e-6)
    .map((w) => ({ x: w, values: series.map((s) => s.points.find((pt) => Math.abs(pt[0] - w) < 1e-9)?.[1] ?? null) }));
  const waccOnChart = a.wacc >= xMin - 1e-9 && a.wacc <= xMax + 1e-9;

  const setPct = (k: keyof Pct) => (v: number) => setP((prev) => ({ ...prev, [k]: v }));

  const summary = !r.ok
    ? "No value: terminal growth must be below WACC."
    : `Value per share ${usdPs(perShare!)}${hasPrice ? `, ${versus(perShare!, price)} your price of ${usdPs(price)}` : ""}. ${pct(r.terminalShare)} of enterprise value comes from the terminal value.`;

  const download = () => {
    const lines = [
      "# My DCF of Apple",
      "",
      `Valued at the end of fiscal 2026 (${VALUATION_DATE}), with end-of-year discounting: each year's free cash flow arrives at the end of that year.`,
      "These are assumptions I chose to explore, not forecasts.",
      "",
      "| Assumption | Value |",
      "| --- | --- |",
      `| Base-year free cash flow | ${base.label}: ${big(fcf0)} |`,
      `| Growth, years 1–${YEARS} | ${pct(a.growth)} a year |`,
      `| WACC | ${pct(a.wacc)} |`,
      `| Terminal growth | ${pct(a.terminalGrowth)} |`,
      "",
      "## Result",
      "",
      ...(r.ok && bridge
        ? [
            `- Enterprise value: ${big(r.enterpriseValue)} (${pct(r.terminalShare)} from the terminal value, which is ${formatNumber(r.terminalMultiple, "x")} year-${YEARS} free cash flow)`,
            `- Net cash (cash and marketable securities minus debt): ${big(bridge.netCash)}`,
            `- Equity value: ${big(bridge.equityValue)}`,
            `- Value per share: ${usdPs(bridge.perShare)} on ${formatNumber(BS.shares, "shares-b")} shares (10-K cover, ${SHARES_DATE})`,
            hasPrice ? `- Against the price I entered (${usdPs(price)}, my input, not a quote): ${versus(bridge.perShare, price)}` : "- No comparison price entered.",
          ]
        : ["- No value: terminal growth must be below WACC."]),
      "",
      "## Sensitivity to one percentage point",
      "",
      ...(
        [
          ["WACC", moves.wacc],
          [`Growth, years 1–${YEARS}`, moves.growth],
          ["Terminal growth", moves.terminalGrowth],
        ] as const
      ).map(([name, m]) => `- ${name}: −1 point ${m[0] === null ? "n/a" : signed(m[0], usdPs)}, +1 point ${m[1] === null ? "n/a" : signed(m[1], usdPs)} per share`),
      "",
      `Source: ${SOURCE} (SEC EDGAR), via the WhiteSail course's DCF explorer.`,
      "",
    ];
    downloadText("apple-dcf.md", lines.join("\n"));
  };

  return (
    <div className={labStyles.lab}>
      <LabPanel
        title="Your assumptions"
        note={`Free cash flow grows at your rate for ${YEARS} years, then at the terminal rate forever. Every cash flow is discounted at WACC back to the end of fiscal 2026 (${VALUATION_DATE}).`}
      >
        <div className={styles.stack}>
          <Choice
            legend="Start from a preset (assumptions to explore, not forecasts)"
            options={(Object.keys(PRESETS) as PresetId[]).map((k) => ({ value: k, label: PRESETS[k].label }))}
            value={preset ?? null}
            onChange={(k) => setP(PRESETS[k])}
          />
          <p className={labStyles.hint}>
            {(Object.keys(PRESETS) as PresetId[])
              .map((k) => `${PRESETS[k].label}: growth ${PRESETS[k].growth}%, WACC ${PRESETS[k].wacc}%, terminal growth ${PRESETS[k].terminalGrowth}%`)
              .join(". ")}
            . {preset ? "" : "You have moved off the presets: these are your own assumptions."}
          </p>
        </div>

        <div className={styles.stack}>
          <Choice legend="Base-year free cash flow" options={BASES.map((b) => ({ value: b.value, label: b.label }))} value={baseId} onChange={setBaseId} />
          <p className={labStyles.hint}>
            <strong>{big(fcf0)}</strong>. {base.how}
          </p>
        </div>

        <Controls>
          <Slider
            label={`Free-cash-flow growth, years 1–${YEARS}`}
            value={p.growth}
            min={-5}
            max={15}
            step={0.5}
            onChange={setPct("growth")}
            display={`${p.growth.toFixed(1)}% a year`}
            hint="How fast free cash flow grows in each forecast year."
          />
          <Slider
            label="Discount rate (WACC)"
            value={p.wacc}
            min={5}
            max={14}
            step={0.25}
            onChange={setPct("wacc")}
            display={`${p.wacc.toFixed(2)}%`}
            hint="The return investors in the whole firm require each year: the weighted average cost of capital."
          />
          <Slider
            label="Terminal growth (after year 5)"
            value={p.terminalGrowth}
            min={-1}
            max={5}
            step={0.25}
            onChange={setPct("terminalGrowth")}
            display={`${p.terminalGrowth.toFixed(2)}% a year`}
            hint="Growth forever. No company can outgrow the whole economy forever, so keep this modest."
          />
          <NumberInput
            label="Price to compare (your input)"
            value={price}
            min={0}
            max={100000}
            step={0.01}
            suffix="$ per share"
            onChange={setPrice}
            hint={
              FLOAT_PRICE !== null
                ? `Starts at ${usdPs(FLOAT_PRICE, 0)}: Apple's public float on ${fmtDate(FLOAT_DATE)} divided by shares outstanding, a rough, stale stand-in. It is not today's price: type the current price from a quote you trust. Enter 0 for no comparison.`
                : "Type the current share price from a quote you trust. Enter 0 for no comparison."
            }
          />
        </Controls>
        <p className={labStyles.hint}>
          Terminal value (Gordon growth) = FCF<sub>5</sub> × (1 + g) ÷ (WACC − g), valued at the end of year 5. End-of-year convention: year
          t&apos;s cash is divided by (1 + WACC)<sup>t</sup>.
        </p>
      </LabPanel>

      <LabPanel title="What Apple is worth under these assumptions">
        {!r.ok && (
          <p className={styles.alert}>
            Terminal growth ({pct(a.terminalGrowth, 2)}) must be below WACC ({pct(a.wacc, 2)}). The terminal value divides by WACC − g; at zero or below
            it, the formula says the company is worth an infinite or negative amount, which means the assumptions are impossible, not that Apple is
            priceless. Lower terminal growth or raise WACC.
          </p>
        )}
        <p className={styles.summary} aria-live="polite">
          {summary}
        </p>
        <Readouts label="Valuation results">
          <Readout label="Enterprise value" value={r.ok ? big(r.enterpriseValue) : "n/a"} note={r.ok ? `Years 1–${YEARS}: ${big(r.pvForecast)}; terminal: ${big(r.pvTerminal)}` : undefined} />
          <Readout
            label="From the terminal value"
            value={r.ok ? pct(r.terminalShare) : "n/a"}
            note={r.ok ? `of enterprise value comes after year ${YEARS} (${formatNumber(r.terminalMultiple, "x")} year-${YEARS} cash flow)` : undefined}
          />
          <Readout label="Equity value" value={bridge ? big(bridge.equityValue) : "n/a"} note={`enterprise value ${netCash >= 0 ? "plus net cash of" : "minus net debt of"} ${big(Math.abs(netCash))}`} />
          <Readout label="Value per share" emphasis value={perShare !== null ? usdPs(perShare) : "n/a"} note={`on ${formatNumber(BS.shares, "shares-b")} shares (10-K cover, ${SHARES_DATE})`} />
          <Readout
            label="Versus your price"
            value={perShare !== null && hasPrice ? signed(perShare / price - 1, pct) : "n/a"}
            note={hasPrice ? `${perShare !== null && perShare >= price ? "upside" : "downside"} against ${usdPs(price)}, your input, not a quote` : "Enter a price to compare."}
          />
        </Readouts>

        <div className={styles.twoCol}>
          <div className={styles.stack}>
            <p id={`${ids}-cf`} className={styles.caption}>
              Free cash flow and present value ($ billions)
            </p>
            <div className={labStyles.scroll} tabIndex={0} role="region" aria-labelledby={`${ids}-cf`}>
              <table className={`${labStyles.table} ${styles.compact}`} aria-labelledby={`${ids}-cf`}>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Free cash flow</th>
                    <th scope="col">Discount factor</th>
                    <th scope="col">Present value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Base year ({base.label})</th>
                    <td>{bn(fcf0)}</td>
                    <td>–</td>
                    <td>–</td>
                  </tr>
                  {r.ok &&
                    r.years.map((y) => (
                      <tr key={y.year}>
                        <th scope="row" className={styles.nowrap}>
                          {y.year} (FY{2026 + y.year})
                        </th>
                        <td>{bn(y.fcf)}</td>
                        <td>{y.discountFactor.toFixed(3)}</td>
                        <td>{bn(y.pv)}</td>
                      </tr>
                    ))}
                  {r.ok && (
                    <>
                      <tr>
                        <th scope="row">Terminal value, end of year {YEARS}</th>
                        <td>{bn(r.terminalValue)}</td>
                        <td>{r.years[YEARS - 1].discountFactor.toFixed(3)}</td>
                        <td>{bn(r.pvTerminal)}</td>
                      </tr>
                      <tr className={styles.total}>
                        <th scope="row">Enterprise value</th>
                        <td />
                        <td />
                        <td>{bn(r.enterpriseValue)}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className={styles.stack}>
            <p id={`${ids}-br`} className={styles.caption}>
              From enterprise value to value per share ($ billions)
            </p>
            <div className={labStyles.scroll} tabIndex={0} role="region" aria-labelledby={`${ids}-br`}>
              <table className={`${labStyles.table} ${styles.compact}`} aria-labelledby={`${ids}-br`}>
                <thead>
                  <tr>
                    <th scope="col">Item (at {VALUATION_DATE})</th>
                    <th scope="col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Enterprise value</th>
                    <td>{r.ok ? bn(r.enterpriseValue) : "n/a"}</td>
                  </tr>
                  <tr>
                    <th scope="row">+ Cash and cash equivalents</th>
                    <td>{bn(BS.cash)}</td>
                  </tr>
                  <tr>
                    <th scope="row">+ Current marketable securities</th>
                    <td>{bn(BS.securitiesCurrent)}</td>
                  </tr>
                  <tr>
                    <th scope="row">+ Non-current marketable securities</th>
                    <td>{bn(BS.securitiesNoncurrent)}</td>
                  </tr>
                  <tr>
                    <th scope="row">− Commercial paper</th>
                    <td>{bn(BS.commercialPaper)}</td>
                  </tr>
                  <tr>
                    <th scope="row">− Term debt, current</th>
                    <td>{bn(BS.termDebtCurrent)}</td>
                  </tr>
                  <tr>
                    <th scope="row">− Term debt, non-current</th>
                    <td>{bn(BS.termDebtNoncurrent)}</td>
                  </tr>
                  <tr className={styles.total}>
                    <th scope="row">= Equity value</th>
                    <td>{bridge ? bn(bridge.equityValue) : "n/a"}</td>
                  </tr>
                  <tr>
                    <th scope="row">÷ Shares outstanding (billions, {SHARES_DATE})</th>
                    <td>{formatNumber(BS.shares / 1e9, "num", "", 3)}</td>
                  </tr>
                  <tr className={styles.total}>
                    <th scope="row">= Value per share ($)</th>
                    <td>{perShare !== null ? usdPs(perShare) : "n/a"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <p className={labStyles.hint}>
          Balance-sheet items are at fiscal year end; the share count is from the 10-K cover, a few weeks later. A fuller bridge would also ask whether
          all the securities are spare cash and subtract other debt-like claims such as leases. Free cash flow here is cash from operations minus
          capital expenditure, a common shortcut: strictly, a firm-level DCF adds back after-tax interest.
        </p>
      </LabPanel>

      <LabPanel
        title="Sensitivity grid"
        note="Each cell is Apple's value per share with one pair of assumptions changed and everything else held at your settings. The outlined cell is where you are now."
      >
        <Choice
          legend="Grid axes"
          options={[
            { value: "wacc-terminal", label: "WACC × terminal growth" },
            { value: "wacc-growth", label: "WACC × growth, years 1–5" },
          ]}
          value={mode}
          onChange={setMode}
        />
        <div className={styles.legend} aria-label="Color key">
          <p className={styles.legendTitle}>
            {hasPrice ? `Color: value per share against your price of ${usdPs(price)}` : "Color: value per share, lowest to highest in this grid"}
          </p>
          <ul className={styles.legendList}>
            {(hasPrice ? DIVERGING_FILLS : SEQUENTIAL_FILLS).map((f, i) => (
              <li key={f}>
                <span className={styles.swatch} style={{ background: f }} aria-hidden="true" />
                {hasPrice
                  ? DIVERGING_LABELS[i]
                  : (() => {
                      const step = (hi - lo) / SEQUENTIAL_FILLS.length;
                      return `${usdPs(lo + i * step, 0)}–${usdPs(lo + (i + 1) * step, 0)}`;
                    })()}
              </li>
            ))}
            <li>
              <span className={`${styles.swatch} ${styles.swatchNa}`} aria-hidden="true" />
              n/a: terminal growth at or above WACC
            </li>
          </ul>
        </div>
        <p id={`${ids}-grid`} className={styles.caption}>
          Value per share ($) by WACC (rows) and {g.colShort} (columns)
          {hasPrice ? `, with the gap to your price of ${usdPs(price)}` : ""}
        </p>
        <div className={labStyles.scroll} tabIndex={0} role="region" aria-labelledby={`${ids}-grid`}>
          <table className={styles.grid} aria-labelledby={`${ids}-grid`}>
            <thead>
              <tr>
                <td className={styles.corner} />
                <th scope="colgroup" colSpan={grid.cols.length} className={styles.axisHead}>
                  {g.colName} →
                </th>
              </tr>
              <tr>
                <th scope="col" className={styles.axisHead}>
                  WACC ↓
                </th>
                {grid.cols.map((c, j) => (
                  <th scope="col" key={c} data-current={j === grid.current[1] ? "" : undefined}>
                    {pct(c, 1)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.rows.map((w, i) => (
                <tr key={w}>
                  <th scope="row" data-current={i === grid.current[0] ? "" : undefined}>
                    {pct(w, 2)}
                  </th>
                  {grid.cells[i].map((v, j) => {
                    const here = i === grid.current[0] && j === grid.current[1];
                    return (
                      <td
                        key={j}
                        className={styles.cell}
                        data-current={here ? "" : undefined}
                        data-na={v === null ? "" : undefined}
                        style={v !== null ? { background: fill(v), color: CELL_INK } : undefined}
                      >
                        {v === null ? (
                          <span className={styles.cellValue}>n/a</span>
                        ) : (
                          <>
                            <span className={styles.cellValue}>{usdPs(v, 0)}</span>
                            {hasPrice && <span className={styles.cellGap}>{signed(v / price - 1, (x) => pct(x, 0))}</span>}
                          </>
                        )}
                        {here && <span className="sr-only"> (your current setting)</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={labStyles.hint}>
          Rows step WACC by 1 percentage point; columns step {g.colShort} by {mode === "wacc-terminal" ? "0.5" : "1"} point.
          {hasPrice ? " The small number under each value is its gap to your price." : ""}
        </p>
      </LabPanel>

      <section className={styles.chartBlock} aria-labelledby={`${ids}-chart`}>
        <h2 id={`${ids}-chart`} className={labStyles.panelTitle}>
          Value per share as WACC changes
        </h2>
        <p className={labStyles.note}>Three lines: your terminal growth (g, solid) and one point either side (dashed).</p>
        <XYChart
          alt={`Line chart of Apple's value per share against WACC from ${pct(xMin)} to ${pct(xMax)}, for terminal growth of ${gts.map((x) => pct(x)).join(", ")}. Value falls as WACC rises, and the three lines spread apart as WACC approaches terminal growth.${perShare !== null ? ` At your settings the value is ${usdPs(perShare)}.` : ""}`}
          caption="The curve is steepest at low discount rates, and the terminal-growth lines fan apart there: the closer WACC gets to terminal growth, the more of the value sits in the terminal value."
          series={series}
          x={{ label: "WACC", fmt: "pct", digits: 1, min: xMin, max: xMax }}
          y={{ label: "Value per share ($)", fmt: "usd", digits: 0 }}
          markers={waccOnChart && perShare !== null ? [{ x: a.wacc, y: perShare, label: `You: ${usdPs(perShare, 0)}` }] : []}
          yLines={hasPrice ? [{ at: price, label: `Your price ${usdPs(price, 0)}` }] : []}
          table={tableRows}
        />
      </section>

      <LabPanel title="What to notice">
        <div className={labStyles.predict}>
          <Choice
            legend="Predict first: at your settings, which moves value per share more?"
            options={[
              { value: "wacc", label: "1 point on WACC" },
              { value: "growth", label: "1 point on growth, years 1–5" },
              { value: "same", label: "About the same" },
            ]}
            value={guess}
            onChange={setGuess}
          />
        </div>
        {guess === null ? (
          <p className={labStyles.note}>Make a prediction to see the comparison.</p>
        ) : (
          <div aria-live="polite" className={styles.stack}>
            {answer && ratio !== null && (
              <p className={labStyles.verdict}>
                {guess === answer ? "Your prediction was right. " : "Not quite. "}
                At these settings a 1-point change in WACC moves value per share {formatNumber(ratio, "x")} as much as a 1-point change in five-year growth.
              </p>
            )}
            <ul className={styles.notice}>
              {moves.wacc[0] !== null && moves.wacc[1] !== null && (
                <li>
                  <strong>WACC.</strong> {pct(a.wacc - 0.01, 2)} instead of {pct(a.wacc, 2)} adds {usdPs(moves.wacc[0])} a share; {pct(a.wacc + 0.01, 2)}{" "}
                  takes away {usdPs(-moves.wacc[1])}. The gain from a cut is larger than the loss from a rise: value is convex in the discount rate, so
                  being unsure about WACC is not symmetric.
                </li>
              )}
              {moves.growth[0] !== null && moves.growth[1] !== null && (
                <li>
                  <strong>Growth, years 1–{YEARS}.</strong> One point less growth costs {usdPs(-moves.growth[0])} a share; one point more adds{" "}
                  {usdPs(moves.growth[1])}. A point of growth for five years lifts year-{YEARS} cash flow, and everything after it, by only about
                  5%; a point of discount rate reprices every cash flow, forever.
                </li>
              )}
              {!r.ok ? (
                <li>
                  <strong>No value to compare.</strong> Terminal growth is at or above WACC, so the DCF is undefined. Bring g below WACC to see
                  the comparisons.
                </li>
              ) : tgUp !== null && tgVsWacc !== null ? (
                <li>
                  <strong>Terminal growth.</strong> One point more adds {usdPs(tgUp)} a share, {tgVsWacc} a point of WACC takes away: the terminal
                  value depends on WACC and g only through the gap WACC − g.
                </li>
              ) : (
                <li>
                  <strong>Terminal growth.</strong> One more point would put g at or above WACC, where the formula breaks.
                </li>
              )}
              {r.ok && (
                <li>
                  <strong>Where the value is.</strong> {pct(r.terminalShare)} of enterprise value comes from cash flows after year {YEARS}.{" "}
                  {r.terminalShare >= 0.5
                    ? "The five years you can reason about in detail are the minority: the assumption you can least defend carries most of the answer."
                    : "Here the forecast years carry most of it; lower WACC or raise terminal growth and watch that flip."}
                </li>
              )}
              {r.ok && (
                <li>
                  <strong>Sanity check.</strong> Your terminal value is {formatNumber(r.terminalMultiple, "x")} year-{YEARS} free cash flow. Ask
                  whether a mature company would trade at that multiple; the comps in this module&apos;s notebook give you a range to compare.
                </li>
              )}
            </ul>
          </div>
        )}
      </LabPanel>

      <div className={labStyles.toolbar}>
        <button type="button" className="button button-ghost" onClick={download}>
          Download this valuation (Markdown)
        </button>
        <span className={labStyles.status}>Saved to your computer only. Useful for the capstone memo.</span>
      </div>
    </div>
  );
}
