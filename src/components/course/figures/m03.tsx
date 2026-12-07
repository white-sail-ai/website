// Diagrams for Module 3's lessons 1 to 4 (m03b.tsx holds lessons 5 to 8). Export each as a named
// component and add it to `figures` below; lessons then place it inside <Figure caption="…" alt="…">
// by name. Draw with SVG using the site's tokens (var(--navy), var(--amber), var(--paper),
// var(--raised), var(--muted), var(--rule)) and the classes in Diagram.module.css (see m01.tsx).
// Server components only: no state, no effects. Apple's numbers are read from the data files through
// @/lib/course/figures, never typed here; the small company in lessons 1 to 4 is hypothetical.

import { calc, formatNumber } from "@/lib/course/figures";
import { SERIES, ticks } from "../charts/scale";
import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

/** Reads an expression over Apple's figures; a figure still to be verified reads as 0. */
function figure(expr: string): number {
  return calc(expr) ?? 0;
}

const bn = (v: number, signed = false) => `${signed && v > 0 ? "+" : ""}${formatNumber(v, "usd-bn")}`;

// ----- Lesson 1 -----

/** One journal entry, two sides: a debit and a credit of equal size, and the equation still balanced. */
export function EntryTwoSides() {
  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m03-entry" />
      </defs>
      {/* The transaction */}
      <rect x="190" y="12" width="340" height="60" rx="10" className={styles.boxSoft} />
      <text x="360" y="38" textAnchor="middle" className={styles.title}>
        Buy $18,000 of parts on credit
      </text>
      <text x="360" y="60" textAnchor="middle" className={styles.muted} fontSize={13}>
        Entry 4 in Bitwise&apos;s first month
      </text>
      <path d="M290,72 L190,106" className={styles.line} markerEnd="url(#m03-entry)" />
      <path d="M430,72 L530,106" className={styles.line} markerEnd="url(#m03-entry)" />

      {/* Debit side */}
      <rect x="40" y="110" width="290" height="100" rx="10" className={styles.box} />
      <rect x="40" y="110" width="8" height="100" className={styles.accent} />
      <text x="185" y="138" textAnchor="middle" className={styles.title}>
        Debit (left side)
      </text>
      <text x="185" y="166" textAnchor="middle" className={styles.text} fontWeight={700}>
        Inventory +18,000
      </text>
      <text x="185" y="192" textAnchor="middle" className={styles.muted} fontSize={13}>
        an asset goes up
      </text>

      {/* Credit side */}
      <rect x="390" y="110" width="290" height="100" rx="10" className={styles.box} />
      <rect x="390" y="110" width="8" height="100" className={styles.accent} />
      <text x="535" y="138" textAnchor="middle" className={styles.title}>
        Credit (right side)
      </text>
      <text x="535" y="166" textAnchor="middle" className={styles.text} fontWeight={700}>
        Accounts payable +18,000
      </text>
      <text x="535" y="192" textAnchor="middle" className={styles.muted} fontSize={13}>
        a liability goes up
      </text>

      {/* Each side lands on its side of the equation */}
      <path d="M185,210 V244" className={styles.lineSoft} markerEnd="url(#m03-entry)" />
      <path d="M480,210 V244" className={styles.lineSoft} markerEnd="url(#m03-entry)" />

      <rect x="40" y="248" width="640" height="64" rx="10" className={styles.boxSoft} />
      <text x="185" y="272" textAnchor="middle" className={styles.title}>
        Assets
      </text>
      <text x="345" y="272" textAnchor="middle" className={styles.title}>
        =
      </text>
      <text x="480" y="272" textAnchor="middle" className={styles.title}>
        Liabilities
      </text>
      <text x="565" y="272" textAnchor="middle" className={styles.title}>
        +
      </text>
      <text x="628" y="272" textAnchor="middle" className={styles.title}>
        Equity
      </text>
      <text x="185" y="298" textAnchor="middle" className={styles.text}>
        +18,000
      </text>
      <text x="480" y="298" textAnchor="middle" className={styles.text}>
        +18,000
      </text>
      <text x="628" y="298" textAnchor="middle" className={styles.muted} fontSize={13}>
        no change
      </text>
      <text x="360" y="332" textAnchor="middle" className={styles.text}>
        Debits (18,000) equal credits (18,000), so the equation still holds.
      </text>
    </svg>
  );
}

/** The balance sheet is state; the income and cash flow statements explain how it changed over a period. */
export function StateAndDiffs() {
  const sheet = (x: number, when: string) => (
    <g>
      <rect x={x} y="60" width="170" height="170" rx="10" className={styles.box} />
      <text x={x + 85} y="90" textAnchor="middle" className={styles.title}>
        Balance sheet
      </text>
      <text x={x + 85} y="110" textAnchor="middle" className={styles.muted} fontSize={13}>
        {when}
      </text>
      <text x={x + 85} y="150" textAnchor="middle" className={styles.text}>
        Assets
      </text>
      <text x={x + 85} y="174" textAnchor="middle" className={styles.text}>
        = Liabilities
      </text>
      <text x={x + 85} y="198" textAnchor="middle" className={styles.text}>
        + Equity
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m03-state" />
      </defs>
      {sheet(10, "state at the start")}
      {sheet(540, "state at the end")}

      {/* The two diffs */}
      <rect x="220" y="20" width="280" height="110" rx="10" className={styles.boxSoft} />
      <rect x="220" y="20" width="8" height="110" className={styles.accent} />
      <text x="364" y="48" textAnchor="middle" className={styles.title}>
        Income statement
      </text>
      <text x="364" y="74" textAnchor="middle" className={styles.text}>
        Revenue − expenses = net income
      </text>
      <text x="364" y="98" textAnchor="middle" className={styles.muted} fontSize={13}>
        explains the change in
      </text>
      <text x="364" y="116" textAnchor="middle" className={styles.muted} fontSize={13}>
        retained earnings
      </text>

      <rect x="220" y="150" width="280" height="90" rx="10" className={styles.boxSoft} />
      <rect x="220" y="150" width="8" height="90" className={styles.accent} />
      <text x="364" y="178" textAnchor="middle" className={styles.title}>
        Cash flow statement
      </text>
      <text x="364" y="202" textAnchor="middle" className={styles.text}>
        Operating + investing + financing
      </text>
      <text x="364" y="226" textAnchor="middle" className={styles.muted} fontSize={13}>
        explains the change in cash
      </text>

      {/* Flows: start state, through the diffs, to the end state */}
      <path d="M180,110 L216,84" className={styles.line} markerEnd="url(#m03-state)" />
      <path d="M180,190 L216,196" className={styles.line} markerEnd="url(#m03-state)" />
      <path d="M500,84 L536,110" className={styles.line} markerEnd="url(#m03-state)" />
      <path d="M500,196 L536,190" className={styles.line} markerEnd="url(#m03-state)" />

      {/* The log underneath */}
      <path d="M95,262 H621" className={styles.lineSoft} markerEnd="url(#m03-state)" />
      <text x="360" y="288" textAnchor="middle" className={styles.text}>
        The period: every journal entry posted between the two dates
      </text>
    </svg>
  );
}

// ----- Waterfalls (lessons 2 and 4) -----

type Step = { label: string; expr: string; total?: boolean };

/** Where each waterfall bar starts and ends: totals from zero, other steps from the running total. */
function floatSteps<T extends { value: number; total?: boolean }>(rows: T[]): (T & { from: number; to: number })[] {
  const out: (T & { from: number; to: number })[] = [];
  let running = 0;
  for (const r of rows) {
    const from = r.total ? 0 : running;
    const to = r.total ? r.value : running + r.value;
    running = to;
    out.push({ ...r, from, to });
  }
  return out;
}

/** Stacks segments from the top: each gets its y offset and height. */
function stackSegments<T extends { v: number }>(items: T[], top: number, scale: (v: number) => number): (T & { y: number; h: number })[] {
  const out: (T & { y: number; h: number })[] = [];
  let y = top;
  for (const it of items) {
    const h = scale(it.v);
    out.push({ ...it, y, h });
    y += h;
  }
  return out;
}

/**
 * A horizontal waterfall: totals are bars from zero; each step between them floats from the running
 * total. Values come from expressions over the data files.
 */
function Waterfall({ steps }: { steps: Step[] }) {
  const bars = floatSteps(steps.map((s) => ({ ...s, value: figure(s.expr) })));
  const max = Math.max(...bars.map((b) => Math.max(b.from, b.to)));
  const step = ticks(0, max, 5);
  const top = step[step.length - 1] >= max ? step[step.length - 1] : max;
  const x0 = 230;
  const x1 = 620;
  const sx = (v: number) => x0 + ((x1 - x0) * v) / top;
  const rowH = 30;
  const y0 = 14;
  const height = y0 + bars.length * rowH + 40;
  const fill = (b: (typeof bars)[number]) => (b.total ? "var(--navy)" : b.value < 0 ? "var(--amber)" : SERIES[2]);
  return (
    <svg viewBox={`0 0 720 ${height}`} className={styles.svg} aria-hidden="true">
      {/* Grid and axis */}
      {step.map((t) => (
        <g key={t}>
          <line x1={sx(t)} x2={sx(t)} y1={y0 - 4} y2={y0 + bars.length * rowH} stroke="var(--rule)" />
          <text x={sx(t)} y={y0 + bars.length * rowH + 20} textAnchor="middle" className={styles.muted} fontSize={13}>
            {formatNumber(t, "usd-bn", "", 0)}
          </text>
        </g>
      ))}
      {bars.map((b, i) => {
        const y = y0 + i * rowH;
        const left = sx(Math.min(b.from, b.to));
        const width = Math.max(2, Math.abs(sx(b.to) - sx(b.from)));
        const next = bars[i + 1];
        return (
          <g key={b.label}>
            <text x="10" y={y + 20} className={styles.text} fontWeight={b.total ? 700 : 400}>
              {b.label}
            </text>
            <rect x={left} y={y + 5} width={width} height={rowH - 10} fill={fill(b)} rx="2" />
            {next && <line x1={sx(b.to)} x2={sx(b.to)} y1={y + rowH - 5} y2={y + rowH + 5} className={styles.lineSoft} />}
            <text x="714" y={y + 20} textAnchor="end" className={styles.text} fontWeight={b.total ? 700 : 400}>
              {bn(b.value, !b.total)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Apple's income statement as a waterfall, from net sales down to net income. */
export function AppleIncomeWaterfall({ p = "FY2026" }: { p?: string }) {
  return (
    <Waterfall
      steps={[
        { label: "Net sales", expr: `revenue.${p}`, total: true },
        { label: "Cost of sales", expr: `-costOfSales.${p}` },
        { label: "Gross margin", expr: `grossProfit.${p}`, total: true },
        { label: "Research and development", expr: `-rnd.${p}` },
        { label: "Selling, general and admin.", expr: `-sga.${p}` },
        { label: "Operating income", expr: `operatingIncome.${p}`, total: true },
        { label: "Other income, net", expr: `otherIncome.${p}` },
        { label: "Income before taxes", expr: `pretaxIncome.${p}`, total: true },
        { label: "Income taxes", expr: `-incomeTax.${p}` },
        { label: "Net income", expr: `netIncome.${p}`, total: true },
      ]}
    />
  );
}

/**
 * Apple's bridge from net income to free cash flow. The four working-capital lines in the data
 * (receivables, vendor non-trade receivables, inventories, payables) are netted into one step; every
 * other operating adjustment is the remainder that makes the total match reported operating cash flow.
 */
export function AppleCashWaterfall({ p = "FY2026" }: { p?: string }) {
  const wc = `-change.receivables.${p} - change.vendorReceivables.${p} - change.inventory.${p} + change.payables.${p}`;
  return (
    <Waterfall
      steps={[
        { label: "Net income", expr: `netIncome.${p}`, total: true },
        { label: "Depreciation, amortization", expr: `da.${p}` },
        { label: "Stock-based compensation", expr: `sbc.${p}` },
        { label: "Working-capital changes", expr: wc },
        { label: "Other operating items", expr: `cfo.${p} - netIncome.${p} - da.${p} - sbc.${p} - (${wc})` },
        { label: "Cash from operations", expr: `cfo.${p}`, total: true },
        { label: "Capital expenditure", expr: `-capex.${p}` },
        { label: "Free cash flow", expr: `cfo.${p} - capex.${p}`, total: true },
      ]}
    />
  );
}

// ----- Lesson 3 -----

/** Apple's balance sheet as two equal stacks: what it has, and who funded it. */
export function AppleBalanceSheetBars({ p = "FY2026" }: { p?: string }) {
  const total = figure(`totalAssets.${p}`);
  const assets = [
    { label: "Cash and current securities", v: figure(`cash.${p} + securitiesCurrent.${p}`) },
    { label: "Receivables (trade, vendor)", v: figure(`receivables.${p} + vendorReceivables.${p}`) },
    { label: "Inventory, other current", v: figure(`inventory.${p} + otherCurrentAssets.${p}`) },
    { label: "Non-current securities", v: figure(`securitiesNoncurrent.${p}`) },
    { label: "PP&E, net", v: figure(`ppe.${p}`) },
    { label: "Other non-current", v: figure(`totalAssets.${p} - currentAssets.${p} - securitiesNoncurrent.${p} - ppe.${p}`) },
  ];
  const claims = [
    { label: "Accounts payable", v: figure(`payables.${p}`), kind: "op" },
    { label: "Other current liabilities", v: figure(`otherCurrentLiabilities.${p} + deferredRevenue.${p}`), kind: "op" },
    { label: "Debt, all maturities", v: figure(`commercialPaper.${p} + termDebtCurrent.${p} + termDebtNoncurrent.${p}`), kind: "debt" },
    { label: "Other non-current", v: figure(`otherNoncurrentLiabilities.${p}`), kind: "op" },
    { label: "Shareholders' equity", v: figure(`equity.${p}`), kind: "equity" },
  ];
  const top = 50;
  const H = 360;
  const scale = (v: number) => (H * v) / (total || 1);
  const stack = (items: { label: string; v: number }[], x: number, w: number, cls: (i: number) => { className?: string; fill?: string; stroke?: string }) =>
    stackSegments(items, top, scale).map(({ y, h, ...it }, i) => {
      const cy = y + h / 2;
      const two = h >= 40;
      const el = (
        <g key={it.label}>
          <rect x={x} y={y} width={w} height={h} {...cls(i)} />
          {two ? (
            <>
              <text x={x + w / 2} y={cy - 3} textAnchor="middle" className={styles.text} fontWeight={700}>
                {it.label}
              </text>
              <text x={x + w / 2} y={cy + 15} textAnchor="middle" className={styles.text}>
                {bn(it.v)}
              </text>
            </>
          ) : (
            <text x={x + w / 2} y={cy + 5} textAnchor="middle" className={styles.text}>
              <tspan fontWeight={700}>{it.label}</tspan> {bn(it.v)}
            </text>
          )}
        </g>
      );
      return el;
    });
  const currentH = scale(figure(`currentAssets.${p}`));
  const liabH = scale(figure(`totalLiabilities.${p}`));
  const bracket = (x: number, y1: number, y2: number, label: string, side: "left" | "right") => {
    const tx = side === "left" ? x - 12 : x + 12;
    const my = (y1 + y2) / 2;
    return (
      <g>
        <path d={side === "left" ? `M${x + 6},${y1 + 2} H${x} V${y2 - 2} H${x + 6}` : `M${x - 6},${y1 + 2} H${x} V${y2 - 2} H${x - 6}`} className={styles.line} strokeWidth={1.5} />
        <text x={tx} y={my} textAnchor="middle" className={styles.muted} fontSize={13} transform={`rotate(${side === "left" ? -90 : 90} ${tx} ${my})`}>
          {label}
        </text>
      </g>
    );
  };
  return (
    <svg viewBox="0 0 720 425" className={styles.svg} aria-hidden="true">
      <text x="172" y="22" textAnchor="middle" className={styles.title}>
        Assets {bn(total)}
      </text>
      <text x="548" y="22" textAnchor="middle" className={styles.title}>
        Liabilities and equity {bn(figure(`liabilitiesAndEquity.${p}`))}
      </text>
      {stack(assets, 42, 260, (i) => ({ className: i < 3 ? styles.box : styles.boxSoft }))}
      {stack(claims, 418, 260, (i) =>
        claims[i].kind === "equity" ? { fill: "var(--amber)", stroke: "var(--navy)" } : claims[i].kind === "debt" ? { className: styles.boxSoft } : { className: styles.box },
      )}
      <text x="360" y={top + H / 2 + 10} textAnchor="middle" className={styles.title} fontSize={30}>
        =
      </text>
      {bracket(34, top, top + currentH, "Current", "left")}
      {bracket(34, top + currentH, top + H, "Non-current", "left")}
      {bracket(686, top, top + liabH, "Liabilities", "right")}
      {bracket(686, top + liabH, top + H, "Equity", "right")}
    </svg>
  );
}

/**
 * The cash conversion cycle for two hypothetical companies: one whose cash is tied up between paying
 * suppliers and collecting from customers, and one that collects from customers before it pays
 * suppliers. All days are assumptions for illustration.
 */
export function CashCycleTimelines() {
  const x0 = 190;
  const x1 = 650;
  const sx = (d: number) => x0 + ((x1 - x0) * d) / 150;
  const row = (
    y: number,
    title: string,
    sub: string,
    events: { d: number; label: string; up: boolean }[],
    span: [number, number],
    spanLabel: string,
    dark: boolean,
  ) => (
    <g>
      <text x="10" y={y - 6} className={styles.text} fontWeight={700}>
        {title}
      </text>
      <text x="10" y={y + 12} className={styles.muted} fontSize={13}>
        {sub}
      </text>
      <line x1={sx(0)} x2={sx(150)} y1={y} y2={y} className={styles.line} />
      {events.map((e) => (
        <g key={e.label}>
          <line x1={sx(e.d)} x2={sx(e.d)} y1={y - 14} y2={y + 14} className={styles.line} />
          <text x={sx(e.d)} y={e.up ? y - 22 : y + 32} textAnchor="middle" className={styles.text}>
            {e.label} (day {e.d})
          </text>
        </g>
      ))}
      <rect x={sx(span[0])} y={y - 11} width={sx(span[1]) - sx(span[0])} height="22" rx="3" fill={dark ? "var(--navy)" : "var(--amber)"} />
      <text
        x={(sx(span[0]) + sx(span[1])) / 2}
        y={y + 5}
        textAnchor="middle"
        className={styles.text}
        fontWeight={700}
        style={dark ? { fill: "var(--raised)" } : undefined}
      >
        {spanLabel}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 720 240" className={styles.svg} aria-hidden="true">
      {row(
        70,
        "Manufacturer",
        "pays, then collects",
        [
          { d: 0, label: "Buy parts", up: true },
          { d: 30, label: "Pay supplier", up: false },
          { d: 90, label: "Sell", up: true },
          { d: 150, label: "Collect", up: false },
        ],
        [30, 150],
        "its cash tied up: 120 days",
        false,
      )}
      {row(
        190,
        "Negative cycle",
        "collects, then pays",
        [
          { d: 0, label: "Buy parts", up: true },
          { d: 20, label: "Sell", up: false },
          { d: 50, label: "Collect", up: true },
          { d: 120, label: "Pay supplier", up: false },
        ],
        [50, 120],
        "holds cash: 70 days",
        true,
      )}
    </svg>
  );
}

export const figures = { EntryTwoSides, StateAndDiffs, AppleIncomeWaterfall, AppleCashWaterfall, AppleBalanceSheetBars, CashCycleTimelines };
