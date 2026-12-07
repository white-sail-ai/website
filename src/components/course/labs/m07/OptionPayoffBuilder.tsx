"use client";

import { useRef, useState } from "react";
import type { LabProps } from "../registry";
import { Controls, LabPanel, NumberInput, Readout, Readouts, Slider, downloadText } from "../kit";
import { XYChart, type Marker, type Series } from "../../charts/XYChart";
import { getFigure } from "@/lib/course/figures";
import { formatNumber } from "@/lib/course/format";
import styles from "../Lab.module.css";
import css from "./Options.module.css";
import {
  PRESETS,
  analyze,
  modelPrice,
  payoff,
  positionGreeks,
  priceRange,
  roundStrike,
  samplePrices,
  valueBefore,
  type Instrument,
  type Leg,
  type Market,
  type PresetId,
  type Range,
  type Side,
} from "./options";

// Module 7 lab: the option payoff builder. The learner combines long and short stock, calls and puts
// on AAPL, from presets or leg by leg, and sees the payoff and profit at expiry (piecewise linear,
// bending only at strikes), the break-evens, the maximum gain and loss and the net premium. Premiums
// default to Black-Scholes from editable assumptions; a dashed line shows the model's value before
// expiry, so time value can be watched decaying. Everything is per share.

const MAX_LEGS = 6;

/** A default from the course data if it has been filled in, else a labeled assumption. */
function fromData(key: string, fallback: number) {
  const f = getFigure(key);
  if (f && typeof f.value === "number") {
    const when = f.asOf ? `as of ${f.asOf}` : f.period;
    return { value: f.value, source: [f.label, when, f.source?.title].filter(Boolean).join(", ") };
  }
  return { value: fallback, source: null };
}

// AAPL's share price, implied volatility and the risk-free rate are VERIFY in apple.json (value null)
// until someone fills them in from a dated source. Until then the lab starts from round, clearly
// labeled hypothetical numbers.
const SPOT = fromData("market.sharePrice", 200);
const VOL = fromData("market.impliedVol", 0.25);
const RATE = fromData("market.riskFreeRate", 0.04);
const DEFAULT_DAYS = 90;

const round2 = (v: number) => Math.round(v * 100) / 100;
/** Dollars and cents, with no "−$0.00" from rounding. */
const money = (v: number) => formatNumber(Math.abs(v) < 0.005 ? 0 : v, "usd-ps");
/** A price: whole dollars when it is whole, else cents. */
const price = (v: number) => formatNumber(v, "usd", "", Math.abs(round2(v) - Math.round(v)) < 1e-9 ? 0 : 2);

function presetLegs(id: PresetId, spot: number, tag: string): Leg[] {
  const p = PRESETS.find((x) => x.id === id)!;
  return p.legs(spot).map((l, i) => ({ ...l, id: `${tag}-${i}`, premium: null }));
}

const INSTRUMENT_NAME: Record<Instrument, string> = { stock: "share", call: "call", put: "put" };

function describeLeg(l: Leg) {
  const n = l.qty === 1 ? "" : `${formatNumber(l.qty, "num")} × `;
  const what = l.instrument === "stock" ? "AAPL stock" : `${INSTRUMENT_NAME[l.instrument]}, strike ${price(l.strike)}`;
  return `${l.side === "long" ? "Long" : "Short"} ${n}${what}`;
}

/** "AAPL at $210 or above", "AAPL at $0", "AAPL between $180 and $220". */
function describeRanges(ranges: Range[]) {
  return ranges
    .map(([a, b]) =>
      a === b
        ? `AAPL at ${price(a)}`
        : b === Infinity
          ? `AAPL at ${price(a)} or above`
          : a === 0
            ? `AAPL at ${price(b)} or below`
            : `AAPL between ${price(a)} and ${price(b)}`,
    )
    .join(", or ");
}

function describeBreakEvens(ranges: Range[]) {
  if (ranges.length === 0) return "None";
  return ranges.map(([a, b]) => (a === b ? price(a) : b === Infinity ? `${price(a)} and above` : `${price(a)} to ${price(b)}`)).join(" and ");
}

const signed = (v: number, digits = 2) => `${v > 0 ? "+" : ""}${formatNumber(v, "num", "", digits)}`;

export default function OptionPayoffBuilder(props: LabProps) {
  void props;
  const [spot, setSpot] = useState(round2(SPOT.value));
  const [volPct, setVolPct] = useState(Math.round(VOL.value * 100));
  const [ratePct, setRatePct] = useState(round2(RATE.value * 100));
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [legs, setLegs] = useState<Leg[]>(() => presetLegs("covered-call", round2(SPOT.value), "start"));
  const [preset, setPreset] = useState<PresetId | null>("covered-call");
  const [showPayoff, setShowPayoff] = useState(true);
  const [showBefore, setShowBefore] = useState(false);
  const [daysLeftPick, setDaysLeftPick] = useState<number | null>(null);
  const seq = useRef(0);

  const m: Market = { spot, vol: volPct / 100, rate: ratePct / 100, years: days / 365 };
  const daysLeft = Math.min(daysLeftPick ?? days, days);
  const a = analyze(legs, m);
  const g = positionGreeks(legs, m);
  const cost = a.cost;
  const activePreset = PRESETS.find((p) => p.id === preset);

  // ----- Editing -----

  const newId = () => `leg-${++seq.current}`;
  const applyPreset = (id: PresetId) => {
    setLegs(presetLegs(id, spot, newId()));
    setPreset(id);
  };
  const update = (id: string, patch: Partial<Leg>) => {
    setLegs((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    setPreset(null);
  };
  const remove = (id: string) => {
    setLegs((ls) => ls.filter((l) => l.id !== id));
    setPreset(null);
  };
  const add = () => {
    setLegs((ls) => [...ls, { id: newId(), instrument: "call", side: "long", qty: 1, strike: roundStrike(spot), premium: null }]);
    setPreset(null);
  };

  // ----- What to draw -----

  const bePoints = a.breakEvens.filter(([lo, hi]) => lo === hi).map(([x]) => x);
  let [lo, hi] = priceRange(legs, spot);
  for (const x of bePoints) {
    lo = Math.max(0, Math.min(lo, Math.floor(x * 0.9)));
    hi = Math.max(hi, Math.ceil(x * 1.1));
  }
  const xs = samplePrices(lo, hi, a.kinks);
  const beforeLabel = daysLeft === days ? "Today (model)" : daysLeft === 0 ? "At expiry (model)" : `${daysLeft} days left`;
  const series: Series[] = [{ label: "Profit", points: xs.map((x) => [x, payoff(legs, x) - cost]) }];
  if (showPayoff) series.push({ label: "Payoff", points: xs.map((x) => [x, payoff(legs, x)]) });
  if (showBefore) series.push({ label: beforeLabel, dashed: true, points: xs.map((x) => [x, valueBefore(legs, m, x, daysLeft / 365) - cost]) });
  const markers: Marker[] = bePoints.filter((x) => x >= lo && x <= hi).map((x) => ({ x, y: 0, label: `BE ${price(x)}` }));

  // ----- Readouts -----

  const premiumText =
    Math.abs(a.netPremium) < 0.005 ? money(0) : a.netPremium > 0 ? `${money(a.netPremium)} paid` : `${money(-a.netPremium)} received`;
  const costText = Math.abs(cost) < 0.005 ? money(0) : cost > 0 ? `${money(cost)} paid` : `${money(-cost)} received`;
  // Losses are shown as positive amounts. If every outcome loses (or every outcome gains, which
  // only hand-entered prices can do: an arbitrage), say so rather than print a negative gain.
  const gainText = a.maxGain.unlimited ? "Unlimited" : a.maxGain.value < -0.005 ? "None" : money(a.maxGain.value);
  const lossText = a.maxLoss.unlimited ? "Unlimited" : a.maxLoss.value > 0.005 ? "None" : money(-a.maxLoss.value);
  const gainWhere = a.maxGain.unlimited
    ? "The line keeps rising as AAPL rises."
    : a.maxGain.value < -0.005
      ? `Every outcome loses money; the best is a loss of ${money(-a.maxGain.value)}, if ${describeRanges(a.maxGain.where)}.`
      : `If ${describeRanges(a.maxGain.where)} at expiry.`;
  const lossWhere = a.maxLoss.unlimited
    ? "The line keeps falling as AAPL rises: you are short more upside than you own."
    : a.maxLoss.value > 0.005
      ? `Every outcome makes money (at least ${money(a.maxLoss.value)}): free money, so check your prices.`
      : `If ${describeRanges(a.maxLoss.where)} at expiry.`;
  const beText = describeBreakEvens(a.breakEvens);
  const name = activePreset?.label ?? "Your position";
  const summary =
    legs.length === 0
      ? "No legs yet. Choose a preset or add a leg."
      : `${name}: break-even ${beText}; maximum gain ${gainText.toLowerCase()}; maximum loss ${lossText.toLowerCase()}; net option premium ${premiumText}.`;

  const intrinsicNow = payoff(legs, spot);
  const timeValue = g.price - intrinsicNow;

  // ----- The key-price table -----

  type Row = { x: number; notes: string[] };
  const rowMap = new Map<string, Row>();
  const note = (x: number, text: string) => {
    // $0 is always in the table, even off the chart: it is where stock positions lose (or gain) most.
    if (x !== 0 && (x < lo - 1e-9 || x > hi + 1e-9)) return;
    const k = x.toFixed(2);
    const row = rowMap.get(k) ?? { x, notes: [] };
    if (!row.notes.includes(text)) row.notes.push(text);
    rowMap.set(k, row);
  };
  note(0, lo > 0 ? "AAPL falls to $0 (off the chart)" : "AAPL falls to $0");
  if (lo > 0) note(lo, "Low end of the chart");
  for (const l of legs) if (l.instrument !== "stock") note(l.strike, `Strike of the ${l.side} ${l.instrument}`);
  note(spot, SPOT.source ? "Today's price" : "Today's price (assumed)");
  for (const x of bePoints) note(x, "Break-even: profit is zero");
  for (const [p, q] of a.breakEvens.filter(([p, q]) => p !== q)) {
    note(p, "Profit is zero from here");
    if (Number.isFinite(q)) note(q, "Profit is zero up to here");
  }
  if (!a.maxGain.unlimited) for (const [p, q] of a.maxGain.where) for (const x of [p, q]) if (Number.isFinite(x)) note(x, "Maximum gain");
  if (!a.maxLoss.unlimited) for (const [p, q] of a.maxLoss.where) for (const x of [p, q]) if (Number.isFinite(x)) note(x, "Maximum loss");
  note(hi, "High end of the chart");
  const rows = [...rowMap.values()].sort((p, q) => p.x - q.x);
  const beforeCol = showBefore ? `Profit, ${daysLeft === days ? "today" : `${daysLeft} days left`} (model)` : null;

  const csv = () => {
    const head = ["AAPL price at expiry", "Payoff at expiry", "Profit at expiry", ...(beforeCol ? [beforeCol] : []), "Note"];
    const lines = rows.map((r) =>
      [
        r.x.toFixed(2),
        payoff(legs, r.x).toFixed(4),
        (payoff(legs, r.x) - cost).toFixed(4),
        ...(beforeCol ? [(valueBefore(legs, m, r.x, daysLeft / 365) - cost).toFixed(4)] : []),
        `"${r.notes.join("; ")}"`,
      ].join(","),
    );
    const legLines = legs.map((l) => `# ${describeLeg(l)}, price ${(l.premium ?? modelPrice(l, m)).toFixed(4)}${l.premium === null ? " (model)" : " (your price)"}`);
    const assumptions = `# Assumptions: AAPL price ${spot}, volatility ${volPct}%, risk-free rate ${ratePct}%, ${days} days to expiry. Per share.`;
    downloadText("aapl-option-position.csv", [`# ${name}`, ...legLines, assumptions, head.join(","), ...lines].join("\n") + "\n", "text/csv");
  };

  const alt =
    legs.length === 0
      ? "Empty chart: no position yet."
      : `Profit${showPayoff ? " and payoff" : ""} at expiry of the position (${legs.map(describeLeg).join("; ")}) for AAPL prices from ${price(lo)} to ${price(hi)}. Break-even ${beText}. Maximum gain ${gainText}, maximum loss ${lossText}.${showBefore ? ` A dashed line shows the Black-Scholes value, as profit, with ${daysLeft} days left.` : ""}`;

  return (
    <div className={styles.lab}>
      <LabPanel
        title="Assumptions"
        note={
          SPOT.source && VOL.source && RATE.source
            ? "Defaults come from the course data; edit them to explore."
            : "These are assumptions, not market data: the course data has no dated AAPL price, implied volatility or rate yet, so the lab starts from round hypothetical numbers. Edit them. Black-Scholes turns them into the premiums below."
        }
      >
        <Controls>
          <NumberInput
            label={SPOT.source ? "AAPL price today ($)" : "Assumed AAPL price today ($, edit me)"}
            value={spot}
            min={1}
            max={100000}
            step={0.01}
            onChange={setSpot}
            hint={SPOT.source ? `Default from the course data: ${SPOT.source}.` : "Hypothetical, not today's price. The stock legs are bought or sold here."}
          />
          <Slider
            label={VOL.source ? "Volatility" : "Assumed volatility"}
            value={volPct}
            min={5}
            max={100}
            step={1}
            onChange={setVolPct}
            display={`${volPct}% a year`}
            hint={
              VOL.source
                ? `Default from the course data: ${VOL.source}.`
                : "Hypothetical. In practice you would use AAPL's implied volatility, read off traded option prices."
            }
          />
          <NumberInput
            label={RATE.source ? "Risk-free rate (%)" : "Assumed risk-free rate (%)"}
            value={ratePct}
            min={0}
            max={20}
            step={0.05}
            suffix="% a year"
            onChange={setRatePct}
            hint={
              RATE.source
                ? `Default from the course data: ${RATE.source}. A Treasury bill maturing near the expiry date matches an option this short better.`
                : "Hypothetical. Use a Treasury bill yield that matures near the expiry date."
            }
          />
          <Slider
            label="Days to expiry"
            value={days}
            min={1}
            max={730}
            step={1}
            onChange={setDays}
            display={`${days} days (${formatNumber(days / 365, "num", "", 2)} years)`}
          />
        </Controls>
      </LabPanel>

      <LabPanel title="Build a position" note="Start from a preset, then change any leg. Prices are per share: one option here is an option on one AAPL share.">
        <div className={css.presets} role="group" aria-label="Presets">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className={css.preset} aria-pressed={preset === p.id} onClick={() => applyPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className={css.purpose}>
          {activePreset ? (
            <>
              <p>
                <span className={css.purposeTitle}>{activePreset.label}. </span>
                {activePreset.purpose}
              </p>
              <p>
                <span className={css.purposeTitle}>What to notice: </span>
                {activePreset.notice}
              </p>
            </>
          ) : (
            <p>
              <span className={css.purposeTitle}>Custom position. </span>
              Every leg you add is another straight-line piece with one bend at its strike. Choose a preset to start again from a known
              strategy.
            </p>
          )}
        </div>

        <ul className={css.legs} aria-label="Legs of the position">
          {legs.map((leg, i) => {
            const model = modelPrice(leg, m);
            const priceLabel =
              leg.instrument === "stock"
                ? leg.side === "long"
                  ? "Price paid per share"
                  : "Price sold at per share"
                : leg.side === "long"
                  ? "Premium paid per option"
                  : "Premium received per option";
            return (
              <li key={leg.id}>
                <fieldset className={css.leg}>
                  <legend>
                    Leg {i + 1}: {describeLeg(leg)}
                  </legend>
                  <div className={css.legGrid}>
                    <label className={css.field}>
                      Position
                      <select className={css.select} value={leg.side} onChange={(e) => update(leg.id, { side: e.target.value as Side, premium: null })}>
                        <option value="long">Long (buy)</option>
                        <option value="short">Short (sell)</option>
                      </select>
                    </label>
                    <label className={css.field}>
                      Instrument
                      <select
                        className={css.select}
                        value={leg.instrument}
                        onChange={(e) => {
                          const instrument = e.target.value as Instrument;
                          update(leg.id, { instrument, premium: null, strike: leg.strike > 0 ? leg.strike : roundStrike(spot) });
                        }}
                      >
                        <option value="stock">AAPL stock</option>
                        <option value="call">Call option</option>
                        <option value="put">Put option</option>
                      </select>
                    </label>
                    <NumberInput
                      label={leg.instrument === "stock" ? "Shares" : "Options"}
                      value={leg.qty}
                      min={1}
                      max={100}
                      step={1}
                      onChange={(v) => update(leg.id, { qty: v })}
                    />
                    {leg.instrument !== "stock" && (
                      <NumberInput label="Strike ($)" value={leg.strike} min={1} max={100000} step={5} onChange={(v) => update(leg.id, { strike: v })} />
                    )}
                    <div className={css.premium}>
                      {leg.premium === null ? (
                        <>
                          <span className={css.premiumLabel}>{priceLabel}</span>
                          <p className={css.model}>
                            {money(model)} {leg.instrument === "stock" ? "(today's price)" : "(Black-Scholes)"}
                          </p>
                        </>
                      ) : (
                        <NumberInput
                          label={`${priceLabel} ($)`}
                          value={leg.premium}
                          min={0}
                          max={100000}
                          step={0.01}
                          onChange={(v) => update(leg.id, { premium: v })}
                          hint={`Model: ${money(model)}.`}
                        />
                      )}
                      <label className={css.check}>
                        <input
                          type="checkbox"
                          checked={leg.premium !== null}
                          onChange={(e) => update(leg.id, { premium: e.target.checked ? round2(model) : null })}
                        />
                        Set my own price
                      </label>
                    </div>
                    <button type="button" className={css.textButton} onClick={() => remove(leg.id)}>
                      Remove leg {i + 1}
                    </button>
                  </div>
                </fieldset>
              </li>
            );
          })}
        </ul>
        <div className={styles.toolbar}>
          <button type="button" className="button button-ghost" onClick={add} disabled={legs.length >= MAX_LEGS}>
            Add a leg
          </button>
          {legs.length > 0 && (
            <button
              type="button"
              className={css.textButton}
              onClick={() => {
                setLegs([]);
                setPreset(null);
              }}
            >
              Remove all legs
            </button>
          )}
          <span className={styles.status}>
            {legs.length} of {MAX_LEGS} legs
          </span>
        </div>
      </LabPanel>

      <LabPanel
        title="Payoff and profit at expiry"
        note="Payoff is what the position is worth on the expiry date (for shares, the share price itself). Profit subtracts what it cost to open."
      >
        <Readouts label="The position at expiry">
          <Readout label="Net option premium" value={premiumText} note="Per share. Long options pay it; short options collect it." />
          <Readout label="Cost to open" value={costText} note="Premiums plus any stock bought (or minus stock sold short)." />
          <Readout label="Break-even" value={beText} note="Where profit at expiry crosses zero." emphasis />
          <Readout label="Maximum gain" value={gainText} note={gainWhere} />
          <Readout label="Maximum loss" value={lossText} note={lossWhere} />
        </Readouts>
        <p className={css.summary} aria-live="polite">
          {summary}
        </p>
        <div className={styles.toolbar}>
          <label className={css.check}>
            <input type="checkbox" checked={showPayoff} onChange={(e) => setShowPayoff(e.target.checked)} />
            Show the payoff line
          </label>
          <label className={css.check}>
            <input type="checkbox" checked={showBefore} onChange={(e) => setShowBefore(e.target.checked)} />
            Show the value before expiry (Black-Scholes)
          </label>
        </div>
        {showBefore && (
          <Controls>
            <Slider
              label="Days left on the dashed line"
              value={daysLeft}
              min={0}
              max={days}
              step={1}
              onChange={setDaysLeftPick}
              display={daysLeft === days ? `${daysLeft} (today)` : daysLeft === 0 ? "0 (expiry)" : `${daysLeft} days`}
              hint="Slide toward zero and watch the smooth curve sink onto the kinked one: that gap is time value."
            />
          </Controls>
        )}
      </LabPanel>

      {legs.length === 0 ? (
        <p className={css.empty}>No position yet. Choose a preset or add a leg to see its payoff.</p>
      ) : (
        <div className={css.chartWrap}>
          <XYChart
            alt={alt}
            caption={`Per share, against AAPL's price on the expiry date. Profit is the payoff ${cost >= 0 ? `minus the ${money(cost)} the position cost` : `plus the ${money(-cost)} the position brought in`} to open. Amber dots mark break-evens (BE); the vertical dotted line marks today's ${SPOT.source ? "" : "assumed "}price.${showBefore ? " The dashed line is the Black-Scholes value, as profit, before expiry." : ""}`}
            series={series}
            markers={markers}
            xLines={[{ at: spot, label: `Today ${price(spot)}` }]}
            x={{ label: "AAPL price at expiry", fmt: "usd", min: lo, max: hi }}
            y={{ label: "Dollars per share", fmt: "usd" }}
            height={360}
          />
        </div>
      )}

      {legs.length > 0 && (
        <LabPanel title="Today, according to the model" note="What Black-Scholes says the position is worth now, and how it responds to small changes.">
          <Readouts label="The position today">
            <Readout label="Model value today" value={money(g.price)} note={`At ${price(spot)}, ${days} days before expiry.`} />
            <Readout label="Time value" value={money(timeValue)} note={`Model value minus the ${money(intrinsicNow)} it would pay if it expired now.`} />
            <Readout label="Delta" value={signed(Math.abs(g.delta) < 0.005 ? 0 : g.delta)} note={`Moves like ${formatNumber(Math.abs(g.delta), "num", "", 2)} shares ${g.delta < 0 ? "sold short" : "owned"}, for small moves.`} />
            <Readout label="Theta" value={`${g.theta / 365 >= 0.005 ? "+" : ""}${money(g.theta / 365)} a day`} note="Change in value as one calendar day passes, all else equal." />
          </Readouts>
        </LabPanel>
      )}

      {legs.length > 0 && (
        <LabPanel title="The payoff at key prices" note="The same lines as the chart, at $0, the strikes, the break-evens, today's price and the chart's edges.">
          <div className={styles.scroll} tabIndex={0} role="region" aria-label="Payoff at key prices">
            <table className={`${styles.table} ${css.keyTable}`}>
              <caption className="sr-only">Payoff and profit at expiry, per share, at key AAPL prices</caption>
              <thead>
                <tr>
                  <th scope="col">AAPL at expiry</th>
                  <th scope="col">Payoff</th>
                  <th scope="col">Profit</th>
                  {beforeCol && <th scope="col">{beforeCol}</th>}
                  <th scope="col" className={css.tableNote}>
                    What happens here
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.x.toFixed(2)}>
                    <th scope="row">{price(r.x)}</th>
                    <td>{money(payoff(legs, r.x))}</td>
                    <td>{money(payoff(legs, r.x) - cost)}</td>
                    {beforeCol && <td>{money(valueBefore(legs, m, r.x, daysLeft / 365) - cost)}</td>}
                    <td className={css.tableNote}>{r.notes.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={styles.toolbar}>
            <button type="button" className="button button-ghost" onClick={csv}>
              Download the table (CSV)
            </button>
          </div>
        </LabPanel>
      )}

      <LabPanel title="Why the line bends, and what the premium is">
        <div className={css.explain}>
          <p>
            At expiry a call is worth <span className={css.formula}>max(S − K, 0)</span> and a put{" "}
            <span className={css.formula}>max(K − S, 0)</span>: each is two straight pieces joined at the strike. A position is a sum of such
            pieces, so its payoff is <strong>piecewise linear</strong>. It can bend only at a strike, and above the highest strike it rises,
            falls or stays flat forever. That is how the maximum gain and loss above are found: check every bend and the slope of the last
            piece. If that slope is negative, as when you sell a call you do not cover with shares, the loss is unlimited.
          </p>
          <p>
            The premium is not the payoff. Black-Scholes prices an option as the <strong>expected value of its payoff</strong>, discounted
            at the risk-free rate, over a lognormal spread of possible prices for AAPL at expiry whose drift is that same rate:{" "}
            <span className={css.formula}>C = e^(−rT) × E[max(S_T − K, 0)]</span>. Averaging a kinked line over a bell-shaped spread gives
            a smooth curve, the dashed line. As expiry approaches the spread narrows, and the smooth curve sinks onto the kinked one. The gap
            is time value, and theta is how fast it shrinks.
          </p>
          {/* VERIFY: listed AAPL options are American-style and a standard contract covers 100 shares (Cboe/OCC contract specifications). */}
          <p className={styles.note}>
            Simplifications: one volatility for every strike (real markets show a skew), no dividends (Apple pays a small one), European
            exercise and no trading costs; profit ignores the interest on the money paid up front. Listed AAPL options are American-style and
            each contract covers 100 shares, so a real contract&apos;s numbers are 100 times these.
          </p>
        </div>
      </LabPanel>
    </div>
  );
}
