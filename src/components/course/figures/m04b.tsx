// Diagrams for the second half of Module 4's lessons (m04.tsx holds the first half's; the module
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
// Labels inside a fill: white on the dark fills, ink on the light ones.
const ON_DARK = "#ffffff";
const ON_LIGHT = "var(--ink)";
// A neutral fill for "not a holder of a category" (the unissued option pool).
const NEUTRAL = "rgb(26 50 99 / 0.22)";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

/* ----- Lesson 5: from enterprise value to value per share (schematic) ----- */

/** A schematic waterfall: EV, plus cash, minus each senior claim, equals equity value; then per share. */
export function EvToEquityBridge() {
  const base = 250;
  const w = 44;
  // Schematic levels (pixels from the baseline), not data.
  const ev = 190;
  const steps = [
    { label: ["Enterprise", "value"], from: 0, to: ev, fill: "var(--navy)" },
    { label: ["+ Cash and", "investments"], from: ev, to: ev + 30, fill: TEAL },
    { label: ["− Debt and", "debt-like"], from: ev + 30, to: ev - 40, fill: ORANGE },
    { label: ["− Preferred", "stock"], from: ev - 40, to: ev - 60, fill: ORANGE },
    { label: ["− Minority", "interest"], from: ev - 60, to: ev - 75, fill: ORANGE },
    { label: ["= Equity", "value"], from: 0, to: ev - 75, fill: "var(--navy)" },
  ];
  const cx = (i: number) => 60 + i * 90;
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m04b-bridge" />
      </defs>
      <line x1="20" x2="555" y1={base} y2={base} stroke="var(--rule)" strokeWidth="1" />
      {steps.map((s, i) => {
        const top = base - Math.max(s.from, s.to);
        const h = Math.abs(s.to - s.from);
        return (
          <g key={s.label.join(" ")}>
            <rect x={cx(i) - w / 2} y={top} width={w} height={h} rx="3" fill={s.fill} />
            {i < steps.length - 1 && (
              <line
                x1={cx(i) + w / 2}
                x2={cx(i + 1) - w / 2}
                y1={base - s.to}
                y2={base - s.to}
                stroke="var(--muted)"
                strokeWidth="1"
              />
            )}
            <text x={cx(i)} y={base + 22} textAnchor="middle" className={styles.text}>
              {s.label[0]}
            </text>
            <text x={cx(i)} y={base + 39} textAnchor="middle" className={styles.text}>
              {s.label[1]}
            </text>
          </g>
        );
      })}
      <path d="M534,175 H570" className={styles.line} markerEnd="url(#m04b-bridge)" />
      <rect x="574" y="139" width="140" height="74" rx="8" className={styles.box} />
      <text x="644" y="163" textAnchor="middle" className={styles.text} fontWeight={700}>
        Value per share
      </text>
      <text x="644" y="182" textAnchor="middle" className={styles.text}>
        = equity value
      </text>
      <text x="644" y="200" textAnchor="middle" className={styles.text}>
        ÷ diluted shares
      </text>
    </svg>
  );
}

/* ----- Lesson 6: ownership across funding rounds (hypothetical startup) ----- */

type Holder = "Founders" | "Option pool" | "Seed" | "Series A" | "Series B";

const HOLDERS: { name: Holder; fill: string; ink: string }[] = [
  { name: "Founders", fill: BLUE, ink: ON_DARK },
  { name: "Option pool", fill: NEUTRAL, ink: ON_LIGHT },
  { name: "Seed", fill: ORANGE, ink: ON_LIGHT },
  { name: "Series A", fill: TEAL, ink: ON_LIGHT },
  { name: "Series B", fill: VIOLET, ink: ON_DARK },
];

/**
 * The lesson's cap table, rebuilt from its stated terms: founders start with 7,000,000 shares; each
 * round sells investment / post-money and tops the pool up to a share of post-money shares, the top-up
 * counted in the pre-money (so the post-money share count is S / (1 − f − q)).
 */
function capTable() {
  const rounds: { name: Holder; invest: number; pre: number; pool: number | null }[] = [
    { name: "Seed", invest: 2e6, pre: 8e6, pool: 0.1 },
    { name: "Series A", invest: 8e6, pre: 24e6, pool: 0.15 },
    { name: "Series B", invest: 20e6, pre: 80e6, pool: null },
  ];
  const shares: Record<Holder, number> = { Founders: 7e6, "Option pool": 0, Seed: 0, "Series A": 0, "Series B": 0 };
  const snapshot = () => {
    const total = Object.values(shares).reduce((a, b) => a + b, 0);
    return HOLDERS.map((h) => shares[h.name] / total);
  };
  const rows = [{ label: "Founding", shares: snapshot() }];
  for (const r of rounds) {
    const f = r.invest / (r.pre + r.invest);
    const others = Object.entries(shares)
      .filter(([k]) => r.pool === null || k !== "Option pool")
      .reduce((a, [, v]) => a + v, 0);
    const total = others / (1 - f - (r.pool ?? 0));
    if (r.pool !== null) shares["Option pool"] = r.pool * total;
    shares[r.name] = f * total;
    rows.push({ label: `After ${r.name === "Seed" ? "seed" : r.name}`, shares: snapshot() });
  }
  return rows;
}

const pctLabel = (x: number) => `${Number((x * 100).toFixed(1))}%`;

/** Four 100% bars: fully diluted ownership at founding and after each round. */
export function CapTableOwnership() {
  const rows = capTable();
  const x0 = 150;
  const width = 560;
  const barH = 28;
  const gap = 2;
  const legendX = [150, 253, 367, 445, 542];
  return (
    <svg viewBox="0 0 720 236" className={styles.svg} aria-hidden="true">
      {HOLDERS.map((h, i) => (
        <g key={h.name}>
          <rect x={legendX[i]} y="12" width="14" height="14" rx="3" fill={h.fill} />
          <text x={legendX[i] + 20} y="24" className={styles.text}>
            {h.name}
          </text>
        </g>
      ))}
      {rows.map((row, r) => {
        const y = 52 + r * 46;
        let x = x0;
        return (
          <g key={row.label}>
            <text x={x0 - 12} y={y + 19} textAnchor="end" className={styles.text}>
              {row.label}
            </text>
            {row.shares.map((s, i) => {
              if (s <= 0) return null;
              const w = s * width;
              const left = x;
              x += w;
              const label = pctLabel(s);
              const fits = label.length * 7.5 + 12 <= w - gap;
              return (
                <g key={HOLDERS[i].name}>
                  <rect x={left} y={y} width={Math.max(1, w - gap)} height={barH} rx="4" fill={HOLDERS[i].fill} />
                  {fits && (
                    <text x={left + 7} y={y + 19} className={styles.text} fill={HOLDERS[i].ink} style={{ fill: HOLDERS[i].ink }}>
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/* ----- Lesson 7: where an LBO's equity value comes from (hypothetical deal) ----- */

/**
 * The lesson's buyout, from its stated assumptions: EBITDA 50 ($M), bought at 10x with 6x debt at
 * 9%, 60% of EBITDA converted to cash before interest, every spare dollar repaying debt, exit in year 5.
 */
function lbo(growth: number, exitMultiple: number) {
  const ebitda0 = 50;
  const entryMultiple = 10;
  const debt0 = 6 * ebitda0;
  let debt = debt0;
  for (let t = 1; t <= 5; t++) debt = debt * 1.09 - 0.6 * ebitda0 * (1 + growth) ** t;
  const ebitda5 = ebitda0 * (1 + growth) ** 5;
  const entry = entryMultiple * ebitda0 - debt0;
  const steps = [
    entryMultiple * (ebitda5 - ebitda0), // EBITDA growth at the entry multiple
    (exitMultiple - entryMultiple) * ebitda5, // change in the multiple
    debt0 - debt, // debt paydown
  ];
  const exit = entry + steps[0] + steps[1] + steps[2];
  return { entry, steps, exit, moic: exit / entry, irr: (exit / entry) ** (1 / 5) - 1 };
}

const signed = (v: number) => (Math.round(v) === 0 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(Math.round(v))}`);
const pct1 = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(1)}%`;

/** Two waterfalls on one scale: entry equity, the three drivers, exit equity; base case and downside. */
export function LboValueBridge() {
  const cases = [
    { title: "Base case", sub: "EBITDA +8% a year, exit at 10x", ...lbo(0.08, 10) },
    { title: "Downside", sub: "EBITDA −4% a year, exit at 8x", ...lbo(-0.04, 8) },
  ];
  const base = 290;
  const scale = 200 / 520; // pixels per $ million
  const y = (v: number) => base - v * scale;
  const w = 24;
  const labels = [
    ["Entry", "equity"],
    ["EBITDA", "change"],
    ["Multiple", "change"],
    ["Debt", "paydown"],
    ["Exit", "equity"],
  ];
  const stepFill = [BLUE, ORANGE, TEAL];
  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <line x1="360" x2="360" y1="12" y2="322" stroke="var(--rule)" strokeWidth="1" />
      {cases.map((c, p) => {
        const px = p * 360;
        const cx = (k: number) => px + 45 + k * 66;
        const bars: { from: number; to: number; fill: string; text: string }[] = [
          { from: 0, to: c.entry, fill: "var(--navy)", text: String(Math.round(c.entry)) },
        ];
        let level = c.entry;
        c.steps.forEach((s, k) => {
          bars.push({ from: level, to: level + s, fill: stepFill[k], text: signed(s) });
          level += s;
        });
        bars.push({ from: 0, to: c.exit, fill: "var(--navy)", text: String(Math.round(c.exit)) });
        return (
          <g key={c.title}>
            <text x={px + 20} y="28" className={styles.title}>
              {c.title}: {c.moic.toFixed(2)}x MOIC, {pct1(c.irr)} IRR
            </text>
            <text x={px + 20} y="48" className={styles.muted}>
              {c.sub}
            </text>
            <line x1={px + 15} x2={px + 345} y1={base} y2={base} stroke="var(--muted)" strokeWidth="1" />
            {bars.map((b, k) => {
              const top = y(Math.max(b.from, b.to));
              const h = Math.max(2, Math.abs(b.to - b.from) * scale);
              return (
                <g key={labels[k].join(" ")}>
                  <rect x={cx(k) - w / 2} y={Math.min(top, base - 2)} width={w} height={h} rx="3" fill={b.fill} />
                  {k < bars.length - 1 && (
                    <line
                      x1={cx(k) + w / 2}
                      x2={cx(k + 1) - w / 2}
                      y1={y(b.to)}
                      y2={y(b.to)}
                      stroke="var(--muted)"
                      strokeWidth="1"
                    />
                  )}
                  <text x={cx(k)} y={top - 7} textAnchor="middle" className={styles.text}>
                    {b.text}
                  </text>
                  <text x={cx(k)} y={base + 20} textAnchor="middle" className={styles.text}>
                    {labels[k][0]}
                  </text>
                  <text x={cx(k)} y={base + 37} textAnchor="middle" className={styles.text}>
                    {labels[k][1]}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export const figures = { EvToEquityBridge, CapTableOwnership, LboValueBridge };
