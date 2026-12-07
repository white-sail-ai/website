"use client";

import { useState } from "react";
import type { LabProps } from "../registry";
import { Controls, LabPanel, NumberInput, Readout, Readouts, Slider } from "../kit";
import { XYChart } from "../../charts/XYChart";
import { calc, getFigure } from "@/lib/course/figures";
import { formatNumber } from "@/lib/course/format";
import lab from "../Lab.module.css";
import css from "./RateSlider.module.css";
import { APPLE_FORECAST_YEARS, GROWTH_CO, durations, index, indexCurve, valueAt, type IndexRow, type RateInputs } from "./rates";

// Module 6 lab: move the policy rate and watch a 10-year bond, Apple's DCF value and a hypothetical
// growth company reprice. Apple's free cash flow and share count come from the course data; every
// other number is a labeled assumption the learner can change. The point is duration: the further
// away an asset's cash is, the more a change in the discount rate moves its value.

// Apple, from its FY2026 10-K: free cash flow = cash from operations minus capital expenditure
// (capex is stored as a positive payment).
const APPLE_FCF = calc("cfo.FY2026 - capex.FY2026");
const APPLE_SHARES = getFigure("sharesOutstanding.cover")?.value ?? null;
const APPLE_EPS = getFigure("eps.diluted.FY2026")?.value ?? null;
// Today's policy rate and 10-year yield are FRED series still marked VERIFY. Until they are filled
// in, the starting point is an assumption; once they are, the lab starts from them.
const DFF = getFigure("macro.DFF")?.value ?? null;
const DGS10 = getFigure("macro.DGS10")?.value ?? null;

const round4 = (v: number) => Math.round(v * 1e4) / 1e4;
const START_POLICY = DFF !== null ? round4(DFF) : 0.04;
const START_YIELD = DGS10 !== null ? round4(DGS10) : 0.0425;

const DEFAULTS: Omit<RateInputs, "policy" | "appleFcf" | "appleShares"> = {
  startPolicy: START_POLICY,
  startYield: START_YIELD,
  passThrough: 0.5,
  coupon: START_YIELD,
  premium: 0.045,
  appleGrowth: 0.05,
  terminalGrowth: 0.03,
  growthYears: 15,
};

const MIN_RATE = 0;
const MAX_RATE = 0.08;

const pct = (v: number, d = 2) => formatNumber(v, "pct", "", d);
const signed = (v: number, d = 1) => `${v > 0 ? "+" : ""}${formatNumber(v, "pct", "", d)}`;
const points = (v: number) => `${v > 0 ? "+" : ""}${formatNumber(v, "pp", "", 2)}`;
const years = (v: number | null) => (v === null ? "n/a" : formatNumber(v, "years", "", 1));
const change = (now: number | null, start: number | null) => {
  const i = index(now, start);
  return i === null ? null : i / 100 - 1;
};

export default function RateSlider(props: LabProps) {
  void props;
  const [a, setA] = useState(DEFAULTS);
  const [policy, setPolicy] = useState(DEFAULTS.startPolicy);
  const set = <K extends keyof typeof DEFAULTS>(k: K) => (v: (typeof DEFAULTS)[K]) => setA((x) => ({ ...x, [k]: v }));

  const haveApple = APPLE_FCF !== null && APPLE_SHARES !== null;
  const inputs: RateInputs = { ...a, policy, appleFcf: APPLE_FCF ?? 0, appleShares: APPLE_SHARES ?? 0 };
  const now = valueAt(inputs);
  const start = valueAt(inputs, a.startPolicy);
  const dur = durations(inputs);
  const curve = indexCurve(inputs, MIN_RATE, MAX_RATE);

  const cBond = change(now.bond, start.bond);
  const cApple = haveApple ? change(now.apple, start.apple) : null;
  const cGrowth = change(now.growth, start.growth);
  const moved = Math.abs(policy - a.startPolicy) > 1e-9;

  const lines = [
    { label: "10-year bond", key: "bond" as const },
    ...(haveApple ? [{ label: "Apple", key: "apple" as const }] : []),
    { label: "Growth company", key: "growth" as const },
  ];
  const series = lines.map((l) => ({
    label: l.label,
    points: curve.flatMap((r) => {
      const v = r[l.key];
      return v === null ? [] : [[r.policy, v] as [number, number]];
    }),
  }));
  const top = Math.max(100, ...series.flatMap((s) => s.points.map((p) => p[1])));
  const table = curve.filter((_, k) => k % 2 === 0).map((r) => ({ x: r.policy, values: lines.map((l) => r[l.key]) }));
  const ends = (r: IndexRow) => lines.map((l) => `${l.label} ${r[l.key] === null ? "n/a" : formatNumber(r[l.key] as number, "num", "", 0)}`).join(", ");
  const alt = `Line chart of value against the policy rate from ${pct(MIN_RATE, 0)} to ${pct(MAX_RATE, 0)}, each indexed to 100 at the starting rate of ${pct(a.startPolicy)}. At ${pct(MIN_RATE, 0)}: ${ends(curve[0])}. At ${pct(MAX_RATE, 0)}: ${ends(curve[curve.length - 1])}.${series.every((x) => x.points.length === curve.length) ? " The growth company's line is the steepest and the bond's the flattest." : ""}`;
  const yieldMoved = Math.abs(now.tenYear - start.tenYear) > 1e-9;

  const moves = [
    { label: "the bond", c: cBond, d: dur.bond },
    ...(haveApple ? [{ label: "Apple", c: cApple, d: dur.apple }] : []),
    { label: "the growth company", c: cGrowth, d: dur.growth },
  ];
  const valued = moves.filter((m) => m.c !== null && m.d !== null);
  const unvalued = moves.filter((m) => m.c === null || m.d === null);
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const summary = !moved
    ? "You are at the starting point: every value is 100. Move the policy rate and watch the three respond."
    : !yieldMoved
      ? `The policy rate is ${points(policy - a.startPolicy)} from the start, but with pass-through at 0% the 10-year yield doesn't move, so nothing priced off it moves either.`
      : `The policy rate is ${points(policy - a.startPolicy)} from the start, so the 10-year yield is ${points(now.tenYear - start.tenYear)}. ` +
        (valued.length ? `Change from the start: ${list(valued.map((m) => `${m.label} ${signed(m.c as number)}`))}. ` : "") +
        (valued.length > 1 ? `Durations of about ${list(valued.map((m) => formatNumber(m.d as number, "num", "", 0)))} years: the longer the duration, the bigger the move. ` : "") +
        (unvalued.length ? `${cap(list(unvalued.map((m) => m.label)))} can't be valued with these assumptions: the discount rate gets too close to terminal growth.` : "");

  const presets: { label: string; to: number }[] = [
    { label: "Back to the start", to: a.startPolicy },
    { label: "Cut 2 points", to: a.startPolicy - 0.02 },
    { label: "Hike 1 point", to: a.startPolicy + 0.01 },
    { label: "Hike 4 points (a shock)", to: a.startPolicy + 0.04 },
  ];

  return (
    <div className={lab.lab}>
      <LabPanel
        title="Move the policy rate"
        note="The central bank sets a short-term rate. Watch how far the move travels: to the 10-year yield, then to every price discounted at it."
      >
        <Slider
          label="Policy rate"
          value={policy}
          min={MIN_RATE}
          max={MAX_RATE}
          step={0.0025}
          onChange={setPolicy}
          display={pct(policy)}
          hint={`Start: ${pct(a.startPolicy)}${DFF !== null ? " (the federal funds rate from the course data)" : " (an assumption; today's rate is FRED series DFF)"}.`}
        />
        <div className={css.presets} role="group" aria-label="Quick moves">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`button button-ghost ${css.preset}`}
              onClick={() => setPolicy(Math.min(MAX_RATE, Math.max(MIN_RATE, round4(p.to))))}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Readouts label="What the rate move does">
          <Readout label="10-year yield" value={pct(now.tenYear)} note={moved ? `${points(now.tenYear - start.tenYear)} from the start` : "At the start"} />
          <Readout
            label="10-year bond price"
            value={formatNumber(now.bond, "usd-ps")}
            note={`Per $100 of face value; ${cBond === null ? "" : `${signed(cBond)} from the start`}`}
          />
          {haveApple ? (
            <Readout
              label="Apple: value per share"
              emphasis
              value={now.apple === null ? "n/a" : formatNumber(now.apple, "usd-ps")}
              note={
                now.apple === null
                  ? "The discount rate is too close to terminal growth for this model"
                  : `${cApple === null ? "" : `${signed(cApple)} from the start; `}discount rate ${pct(now.equityRate)}${APPLE_EPS ? `; ${formatNumber(now.apple / APPLE_EPS, "x")} FY2026 earnings per share` : ""}`
              }
            />
          ) : (
            <Readout label="Apple: value per share" value="n/a" note="Apple's cash flow or share count is missing from the course data" />
          )}
          <Readout
            label="Growth company: price-to-sales"
            value={now.growth === null ? "n/a" : formatNumber(now.growth, "x")}
            note={now.growth === null ? "The discount rate is too close to terminal growth" : `${cGrowth === null ? "" : `${signed(cGrowth)} from the start; `}hypothetical`}
          />
        </Readouts>
        <p className={css.summary} aria-live="polite">
          {summary}
        </p>
      </LabPanel>

      <div className={css.chartWrap}>
        <XYChart
          alt={alt}
          caption={`Each value is indexed to 100 at the starting policy rate (${pct(a.startPolicy)}). Steeper line, longer duration: the growth company's cash is furthest away, so it moves most.`}
          series={series}
          x={{ label: "Policy rate", fmt: "pct", digits: 0, min: MIN_RATE, max: MAX_RATE }}
          y={top > 300 ? { label: "Value (start = 100)", fmt: "num", digits: 0, min: 0, max: 300 } : { label: "Value (start = 100)", fmt: "num", digits: 0 }}
          xLines={[{ at: policy, label: "Now" }]}
          yLines={[{ at: 100 }]}
          table={table}
        />
        {top > 300 && <p className={lab.note}>Values above 300 run off the top of the chart; the table under it has them all.</p>}
      </div>

      <LabPanel title="Why the growth company moves most: duration">
        <p className={css.prose}>
          <strong>Duration</strong> is the average time until you are paid, weighted by how much of today&apos;s value each payment carries. It is
          also the sensitivity you see above: a one-point rise in the discount rate cuts a value by about its duration in percent. A bond pays
          coupons every six months and its principal in year 10. Apple&apos;s value is a stream of cash that grows for decades, so most of it sits
          in the far-off terminal value. The growth company earns almost nothing for years: nearly all of its value is a promise about cash
          after year {a.growthYears}.
        </p>
        <div className={lab.scroll} tabIndex={0} role="region" aria-label="Duration table">
          <table className={lab.table}>
            <caption className="sr-only">Duration and change from the start for each asset</caption>
            <thead>
              <tr>
                <th scope="col">Asset</th>
                <th scope="col">When its cash arrives</th>
                <th scope="col">Duration</th>
                <th scope="col">Change from start</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">10-year bond</th>
                <td>Coupons for 10 years, then $100 back</td>
                <td>{years(dur.bond)}</td>
                <td>{cBond === null ? "n/a" : signed(cBond)}</td>
              </tr>
              <tr>
                <th scope="row">Apple</th>
                <td>{APPLE_FORECAST_YEARS} forecast years, then growth forever</td>
                <td>{haveApple ? years(dur.apple) : "n/a"}</td>
                <td>{cApple === null ? "n/a" : signed(cApple)}</td>
              </tr>
              <tr>
                <th scope="row">Growth company</th>
                <td>Little for {a.growthYears} years, then growth forever</td>
                <td>{years(dur.growth)}</td>
                <td>{cGrowth === null ? "n/a" : signed(cGrowth)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className={lab.note}>
          What to notice: stocks are long-duration assets, longer than a 10-year bond, because their cash never stops. And the losses from a
          hike are smaller than the gains from a cut of the same size: value is convex in the rate.
        </p>
      </LabPanel>

      <LabPanel
        title="The assumptions (edit them)"
        note="All of these are teaching assumptions, not forecasts. Change one and the chart, readouts and durations follow."
      >
        <ul className={css.model}>
          <li>
            <strong>10-year yield</strong> = starting 10-year yield + pass-through × (policy rate − starting policy rate). A deliberate
            simplification: in reality long yields follow expected future policy, inflation and a term premium, and can even move against the
            central bank.
          </li>
          <li>
            <strong>Bond price</strong>: the coupons and the $100 principal, discounted at the 10-year yield.
          </li>
          <li>
            <strong>Discount rate for both companies</strong> = 10-year yield + equity risk premium. Cash flows stay fixed as rates move, which
            is the cleanest way to see the discount-rate effect, and the least realistic part of the model.
          </li>
          <li>
            <strong>Apple</strong>: free cash flow{" "}
            {APPLE_FCF !== null ? <>of {formatNumber(APPLE_FCF, "usd-b")} in FY2026 (cash from operations minus capital spending, from its 10-K)</> : "(missing from the course data)"}
            , growing for {APPLE_FORECAST_YEARS} years, then at the terminal rate forever; divided by{" "}
            {APPLE_SHARES !== null ? formatNumber(APPLE_SHARES, "shares-b") : "the"} shares outstanding. It treats free cash flow as cash for
            shareholders and leaves out Apple&apos;s cash and debt (Module 4 adds them).
          </li>
          <li>
            <strong>Growth company</strong> (hypothetical): revenue grows {pct(GROWTH_CO.revenueGrowth, 0)} a year for the years you choose
            while its free-cash-flow margin climbs from 0% to {pct(GROWTH_CO.matureMargin, 0)}; then it grows at the terminal rate. Its
            multiple is value divided by today&apos;s revenue.
          </li>
        </ul>
        <Controls>
          <NumberInput
            label={DFF !== null ? "Starting policy rate (FRED DFF)" : "Starting policy rate (assumed)"}
            value={round4(a.startPolicy * 100)}
            min={0}
            max={8}
            step={0.25}
            suffix="%"
            hint="Where every line equals 100."
            onChange={(v) => {
              set("startPolicy")(round4(v / 100));
              setPolicy(round4(v / 100));
            }}
          />
          <NumberInput
            label={DGS10 !== null ? "Starting 10-year yield (FRED DGS10)" : "Starting 10-year yield (assumed)"}
            value={round4(a.startYield * 100)}
            min={0.5}
            max={10}
            step={0.05}
            suffix="%"
            onChange={(v) => set("startYield")(round4(v / 100))}
          />
          <Slider
            label="Pass-through to the 10-year"
            value={a.passThrough}
            min={0}
            max={1}
            step={0.05}
            display={pct(a.passThrough, 0)}
            hint="How much of a policy move reaches the 10-year yield. 100%: all of it; 0%: none."
            onChange={set("passThrough")}
          />
          <NumberInput
            label="Bond coupon"
            value={round4(a.coupon * 100)}
            min={0}
            max={10}
            step={0.125}
            suffix="% a year"
            hint="Equal to the starting yield, the bond starts at $100."
            onChange={(v) => set("coupon")(round4(v / 100))}
          />
          <NumberInput
            label="Equity risk premium over the 10-year"
            value={round4(a.premium * 100)}
            min={2}
            max={10}
            step={0.25}
            suffix="%"
            hint="In CAPM terms, beta times the market's risk premium (Module 4)."
            onChange={(v) => set("premium")(round4(v / 100))}
          />
          <NumberInput
            label={`Apple's growth, years 1 to ${APPLE_FORECAST_YEARS}`}
            value={round4(a.appleGrowth * 100)}
            min={-5}
            max={20}
            step={0.5}
            suffix="% a year"
            onChange={(v) => set("appleGrowth")(round4(v / 100))}
          />
          <NumberInput
            label="Terminal growth (both companies)"
            value={round4(a.terminalGrowth * 100)}
            min={0}
            max={4}
            step={0.25}
            suffix="% a year"
            hint="Must stay well below the discount rate."
            onChange={(v) => set("terminalGrowth")(round4(v / 100))}
          />
          <Slider
            label="Growth company: years of fast growth"
            value={a.growthYears}
            min={5}
            max={20}
            step={1}
            display={`${a.growthYears} years`}
            hint="More years: more of its value lies far in the future."
            onChange={set("growthYears")}
          />
        </Controls>
        <div className={css.presets}>
          <button
            type="button"
            className={`button button-ghost ${css.preset}`}
            onClick={() => {
              setA(DEFAULTS);
              setPolicy(DEFAULTS.startPolicy);
            }}
          >
            Reset all assumptions
          </button>
        </div>
      </LabPanel>
    </div>
  );
}
