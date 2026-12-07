// Diagrams for the second half of Module 8's lessons (m08.tsx holds the first half's; the module
// was drafted in two parts). Export each as a named component and add it to `figures` below; lessons
// then place it inside <Figure caption="…" alt="…"> by name. Server components only.
//
// Every number drawn here is hypothetical and is computed from the same stated assumptions the
// lessons use with <Calc>, so the picture and the text can't drift apart. No real-world figures.

import styles from "./Diagram.module.css";
import { SERIES } from "../charts/scale";

// Categorical colors from the validated chart palette, in its fixed order.
const BLUE = SERIES[0];
const ORANGE = SERIES[1];
const TEAL = SERIES[2];
const VIOLET = SERIES[3];
const ON_DARK = "#ffffff";
// A neutral fill for "everything else" segments.
const NEUTRAL = "rgb(26 50 99 / 0.22)";
// Secondary labels: the muted color at the body size (13 px), so no diagram text is smaller than 13 px.
const muted = { fill: "var(--muted)" };

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

const one = (v: number) => v.toFixed(1);

/* ----- Lesson 6: the value creation plan as an equity bridge ----- */

// The packaging buyout in 06-private-equity-buyouts.mdx, $ millions.
function packagingBuyout() {
  const ebitda0 = 20;
  const entryMultiple = 8;
  const debt0 = 4.5 * ebitda0;
  const equity0 = entryMultiple * ebitda0 - debt0; // 70
  const platformEbitda = ebitda0 * 1.05 ** 5 + 3; // organic growth plus the purchasing program
  const addOnEbitda = 10;
  const addOnCost = 6 * addOnEbitda; // 60, paid with 30 of debt and 30 of new equity
  const addOnEquity = 30;
  const repaid = 50;
  const exitMultiple = 10;
  const exitEbitda = platformEbitda + addOnEbitda;
  const debtT = debt0 + (addOnCost - addOnEquity) - repaid; // 70
  const invested = equity0 + addOnEquity; // 100
  const exitEquity = exitMultiple * exitEbitda - debtT;
  const steps = [
    entryMultiple * (platformEbitda - ebitda0), // operations, at the entry multiple
    entryMultiple * addOnEbitda - addOnCost, // add-ons worth more than they cost
    (exitMultiple - entryMultiple) * exitEbitda, // re-rating of the whole company
    repaid, // debt repaid from cash flow
  ];
  return { invested, steps, exitEquity, moic: exitEquity / invested };
}

/** Equity invested, the four levers of the plan, and exit equity, as a waterfall. */
export function ValueCreationBridge() {
  const { invested, steps, exitEquity, moic } = packagingBuyout();
  const base = 282;
  const scale = 0.68; // px per $ million: the exit bar (about 315) is about 214 px tall
  const y = (v: number) => base - v * scale;
  const w = 56;
  const cx = (k: number) => 70 + k * 116;
  const labels = [
    ["Equity", "invested"],
    ["Operational", "improvement"],
    ["Add-ons", "below 8x"],
    ["Multiple", "8x to 10x"],
    ["Debt", "paydown"],
    ["Exit", "equity"],
  ];
  const stepFill = [BLUE, ORANGE, TEAL, VIOLET];
  const bars: { from: number; to: number; fill: string; text: string }[] = [{ from: 0, to: invested, fill: "var(--navy)", text: one(invested) }];
  let level = invested;
  steps.forEach((s, k) => {
    bars.push({ from: level, to: level + s, fill: stepFill[k], text: `+${one(s)}` });
    level += s;
  });
  bars.push({ from: 0, to: exitEquity, fill: "var(--navy)", text: one(exitEquity) });

  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <text x="20" y="24" className={styles.title}>
        Where the equity gain comes from: {moic.toFixed(2)}x MOIC
      </text>
      <text x="20" y="44" className={styles.text} style={muted}>
        Hypothetical buyout, $ millions; entry at 8.0x, exit at 10.0x
      </text>
      <line x1="20" x2="700" y1={base} y2={base} stroke="var(--muted)" strokeWidth="1" />
      {bars.map((b, k) => {
        const top = y(Math.max(b.from, b.to));
        const h = Math.max(2, Math.abs(b.to - b.from) * scale);
        return (
          <g key={labels[k].join(" ")}>
            <rect x={cx(k) - w / 2} y={top} width={w} height={h} rx="3" fill={b.fill} />
            {k < bars.length - 1 && (
              <line x1={cx(k) + w / 2} x2={cx(k + 1) - w / 2} y1={y(b.to)} y2={y(b.to)} stroke="var(--muted)" strokeWidth="1" />
            )}
            <text x={cx(k)} y={top - 8} textAnchor="middle" className={styles.text} fontWeight={700}>
              {b.text}
            </text>
            <text x={cx(k)} y={base + 22} textAnchor="middle" className={styles.text}>
              {labels[k][0]}
            </text>
            <text x={cx(k)} y={base + 40} textAnchor="middle" className={styles.text}>
              {labels[k][1]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ----- Lesson 7: the sale process, teaser to closing ----- */

/** Four phases of an auction sale, left to right in time, with the steps in each and who is still in it. */
export function DealTimeline() {
  const phases = [
    { title: "Preparation", x: 20, w: 166, steps: ["Seller hires banker", "Banker writes CIM", "Buyer list agreed"], who: "Seller and banker" },
    { title: "First round", x: 194, w: 152, steps: ["Teaser to buyers", "NDAs signed", "CIM sent", "Indicative bids"], who: "Many buyers" },
    { title: "Second round", x: 354, w: 172, steps: ["Management meetings", "Data room access", "Letter of intent", "Due diligence", "SPA negotiated"], who: "A shortlist" },
    { title: "Sign and close", x: 534, w: 166, steps: ["SPA signed", "Approvals", "Financing", "Closing"], who: "One buyer" },
  ];
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m08b-time" />
      </defs>
      <path d="M20,30 H696" className={styles.line} markerEnd="url(#m08b-time)" />
      <text x="20" y="20" className={styles.text} style={muted}>
        Time
      </text>
      {phases.map((p) => (
        <g key={p.title}>
          <rect x={p.x} y="48" width={p.w} height="236" rx="10" className={styles.boxSoft} />
          <rect x={p.x + 12} y="62" width="8" height="22" className={styles.accent} />
          <text x={p.x + 28} y="79" className={styles.title}>
            {p.title}
          </text>
          {p.steps.map((s, k) => (
            <text key={s} x={p.x + 14} y={114 + k * 28} className={styles.text}>
              {s}
            </text>
          ))}
          <line x1={p.x + 12} x2={p.x + p.w - 12} y1="248" y2="248" stroke="var(--rule)" strokeWidth="1" />
          <text x={p.x + 14} y="270" className={styles.text} style={muted}>
            {p.who}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ----- Lesson 8: the restructuring waterfall with the fulcrum marked ----- */

/** Enterprise value fills the claims from the top; it runs out inside the senior notes, the fulcrum. */
export function FulcrumWaterfall() {
  const value = 650;
  const claims = [
    { label: "Restructuring costs", owed: 30 },
    { label: "First-lien loans", owed: 500 },
    { label: "Senior unsecured notes", owed: 300 },
    { label: "Subordinated notes", owed: 150 },
  ];
  const scale = 0.3; // px per $ million
  const top = 64;
  const stackX = 250;
  const stackW = 150;
  let left = value;
  let at = top;
  let fulcrumFound = false;
  const rows = claims.map((c) => {
    const paid = Math.min(left, c.owed);
    left -= paid;
    const y0 = at;
    at += c.owed * scale;
    const fulcrum = !fulcrumFound && paid < c.owed;
    if (fulcrum) fulcrumFound = true;
    return { ...c, paid, y0, h: c.owed * scale, fulcrum };
  });
  const equityY = at;
  const valueY = top + value * scale;
  const labelX = 420;
  // The costs slice is too thin to center a two-line label on; nudge its label up to the top edge.
  const centerOf = (r: (typeof rows)[number]) => (r.h < 20 ? r.y0 + 2 : r.y0 + r.h / 2);

  return (
    <svg viewBox="0 0 720 420" className={styles.svg} aria-hidden="true">
      <text x="20" y="24" className={styles.title}>
        Value of {value}, less costs, fills the claims from the top
      </text>
      <text x="140" y="54" textAnchor="middle" className={styles.text} style={muted}>
        Enterprise value
      </text>
      <text x={stackX + stackW / 2} y="54" textAnchor="middle" className={styles.text} style={muted}>
        Claims, most senior first
      </text>

      {/* Enterprise value */}
      <rect x="110" y={top} width="60" height={value * scale} rx="3" fill={BLUE} />
      <text x="140" y={top + (value * scale) / 2 + 5} textAnchor="middle" className={styles.text} fontWeight={700} style={{ fill: ON_DARK }}>
        {value}
      </text>

      {/* The stack: outline = owed, amber = paid */}
      {rows.map((r) => (
        <g key={r.label}>
          <rect x={stackX} y={r.y0} width={stackW} height={r.h} className={styles.box} />
          {r.paid > 0 && <rect x={stackX} y={r.y0} width={stackW} height={r.paid * scale} className={styles.accent} />}
          <path d={`M${stackX + stackW + 2},${r.y0 + r.h / 2} H${labelX - 6}`} className={styles.lineSoft} />
          <text x={labelX} y={centerOf(r) - 2} className={styles.text} fontWeight={700}>
            {r.label}
          </text>
          <text x={labelX} y={centerOf(r) + 15} className={styles.text}>
            {r.paid} of {r.owed} paid ({Math.round((r.paid / r.owed) * 100)}%)
          </text>
          {r.fulcrum && (
            <g>
              <rect x="608" y={centerOf(r) - 17} width="92" height="22" rx="11" fill="none" stroke="var(--amber)" strokeWidth="2" />
              <text x="654" y={centerOf(r) - 2} textAnchor="middle" className={styles.text} fontWeight={700}>
                Fulcrum
              </text>
            </g>
          )}
        </g>
      ))}
      <rect x={stackX} y={equityY} width={stackW} height="30" className={styles.lineSoft} />
      <path d={`M${stackX + stackW + 2},${equityY + 15} H${labelX - 6}`} className={styles.lineSoft} />
      <text x={labelX} y={equityY + 13} className={styles.text} fontWeight={700}>
        Old equity
      </text>
      <text x={labelX} y={equityY + 30} className={styles.text}>
        Wiped out
      </text>

      {/* Where the value runs out */}
      <path d={`M172,${valueY} H${stackX + stackW}`} className={styles.line} strokeDasharray="6 4" />

      {/* Legend */}
      <rect x="20" y="396" width="16" height="14" rx="2" className={styles.accent} />
      <text x="44" y="408" className={styles.text}>
        Paid
      </text>
      <rect x="96" y="396" width="16" height="14" rx="2" className={styles.box} />
      <text x="120" y="408" className={styles.text}>
        Owed, not paid
      </text>
      <text x="300" y="408" className={styles.text} style={muted}>
        Hypothetical figures, in millions of dollars
      </text>
    </svg>
  );
}

/* ----- Lesson 9: a loan's yield, built up and spent ----- */

/** Two stacked bars of equal height: base rate + spread + OID, and risk-free + expected loss + the rest. */
export function YieldBuildUp() {
  const base = 4.0;
  const spread = 5.75;
  const oid = 2 / 3; // 2 points spread over an assumed three-year life
  const expectedLoss = 2.5 * (1 - 0.6); // probability of default x loss given default, in percent
  const total = base + spread + oid;
  const rest = total - base - expectedLoss;
  const floor = 292;
  const scale = 22; // px per percentage point
  const pct = (v: number) => `${v.toFixed(2)}%`;
  const bars = [
    {
      title: "How the yield is built",
      x: 110,
      segments: [
        { v: base, fill: BLUE, label: [`Base rate ${pct(base)}`] },
        { v: spread, fill: ORANGE, label: [`Spread ${pct(spread)}`] },
        { v: oid, fill: TEAL, label: [`OID over 3 years ${pct(oid)}`] },
      ],
    },
    {
      title: "What it pays for",
      x: 420,
      segments: [
        { v: base, fill: BLUE, label: [`Risk-free rate ${pct(base)}`] },
        { v: expectedLoss, fill: VIOLET, label: [`Expected loss ${pct(expectedLoss)}`] },
        { v: rest, fill: NEUTRAL, label: ["Risk, illiquidity,", `fees, profit ${pct(rest)}`] },
      ],
    },
  ];
  const w = 100;
  return (
    <svg viewBox="0 0 720 330" className={styles.svg} aria-hidden="true">
      <line x1="20" x2="700" y1={floor} y2={floor} stroke="var(--muted)" strokeWidth="1" />
      {bars.map((b) => {
        let level = 0;
        return (
          <g key={b.title}>
            <text x={b.x + w / 2} y="24" textAnchor="middle" className={styles.title}>
              {b.title}
            </text>
            <text x={b.x + w / 2} y={floor - total * scale - 10} textAnchor="middle" className={styles.text} fontWeight={700}>
              {pct(total)}
            </text>
            {b.segments.map((s) => {
              const y0 = floor - (level + s.v) * scale;
              const h = s.v * scale;
              const mid = y0 + h / 2;
              level += s.v;
              return (
                <g key={s.label.join(" ")}>
                  <rect x={b.x} y={y0} width={w} height={h} fill={s.fill} stroke="var(--paper)" strokeWidth="1" />
                  {s.label.map((line, i) => (
                    <text key={line} x={b.x + w + 12} y={mid + 5 + (i - (s.label.length - 1) / 2) * 16} className={styles.text}>
                      {line}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
      <text x="20" y="318" className={styles.text} style={muted}>
        Hypothetical loan, percent a year: default probability 2.5%, recovery 60%
      </text>
    </svg>
  );
}

/* ----- Lesson 10: the deal funnel ----- */

/** Illustrative counts at each stage of one year's deal flow, with the usual reasons deals stop there. */
export function DealFunnel() {
  // Illustrative only: a hypothetical mid-market fund's year, not a market statistic.
  const stages = [
    { n: "1,000", label: "sourced", why: "Outside the fund's criteria" },
    { n: "150", label: "screened in", why: "Price expectations, weak fit" },
    { n: "40", label: "indicative offers", why: "Management meetings, early findings" },
    { n: "10", label: "LOI and diligence", why: "Diligence findings, financing" },
    { n: "5", label: "IC approvals", why: "Outbid, or terms fail at signing" },
    { n: "4", label: "closed", why: "Owned, monitored, then exited" },
  ];
  const widths = [360, 300, 244, 190, 134, 96];
  const cx = 205;
  const top = 50;
  const rowH = 40;
  const gap = 6;
  return (
    <svg viewBox="0 0 720 352" className={styles.svg} aria-hidden="true">
      <text x={cx} y="30" textAnchor="middle" className={styles.title}>
        Stage, with illustrative counts
      </text>
      <text x="430" y="30" className={styles.title}>
        Why most stop here
      </text>
      {stages.map((s, i) => {
        const y = top + i * (rowH + gap);
        const w = widths[i];
        return (
          <g key={s.label}>
            <rect x={cx - w / 2} y={y} width={w} height={rowH} rx="6" fill="var(--navy)" />
            <text x={cx} y={y + 25} textAnchor="middle" className={styles.text} style={{ fill: ON_DARK }}>
              <tspan fontWeight={700}>{s.n}</tspan> {s.label}
            </text>
            <path d={`M${cx + w / 2 + 6},${y + rowH / 2} H420`} className={styles.lineSoft} />
            <text x="430" y={y + 25} className={styles.text}>
              {s.why}
            </text>
          </g>
        );
      })}
      <text x="20" y="344" className={styles.text} style={muted}>
        Illustrative counts for one year at a hypothetical mid-market fund
      </text>
    </svg>
  );
}

export const figures = { ValueCreationBridge, DealTimeline, FulcrumWaterfall, YieldBuildUp, DealFunnel };
