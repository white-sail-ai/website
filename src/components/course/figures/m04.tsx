// Diagrams for Module 4's lessons 1 to 4 (m04b.tsx holds the second half's). Export each as a named
// component and add it to `figures` below; lessons then place it inside <Figure caption="…" alt="…">
// by name. Draw with SVG using the site's tokens (var(--navy), var(--amber), var(--paper),
// var(--raised), var(--muted), var(--rule)) and the classes in Diagram.module.css (see m01.tsx).
// Server components only: no state, no effects. Every diagram here is schematic: no real figures.

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

// Secondary text at 13 px (the .text size) in the muted color, so it stays legible.
const mutedFill = { fill: "var(--muted)" };

/** Lesson 1: an annuity, a perpetuity and a growing perpetuity as cash flow timelines. */
export function CashFlowPatterns() {
  const rows = [
    { name: "Annuity", note: "n equal payments", growth: 1, periods: 5, forever: false, pv: ["PV = C/r ×", "[1 − 1/(1 + r)ⁿ]"], formulaContinues: true },
    { name: "Perpetuity", note: "equal, forever", growth: 1, periods: 6, forever: true, pv: ["PV = C/r"] },
    { name: "Growing perpetuity", note: "rising by 1 + g, forever", growth: 1.15, periods: 6, forever: true, pv: ["PV = C/(r − g)", "only if g < r"] },
  ];
  const tx = (t: number) => 215 + 40 * t;
  return (
    <svg viewBox="0 0 720 320" className={styles.svg} aria-hidden="true">
      {rows.map((row, i) => {
        const y0 = 8 + i * 104;
        const base = y0 + 72;
        return (
          <g key={row.name}>
            {/* Name and description */}
            <text x="12" y={y0 + 40} className={styles.title}>
              {row.name}
            </text>
            <text x="12" y={y0 + 62} className={styles.text} style={mutedFill}>
              {row.note}
            </text>

            {/* Time axis with ticks */}
            <path d={`M205,${base} H500`} className={styles.line} />
            {Array.from({ length: row.periods + 1 }, (_, t) => (
              <g key={t}>
                <path d={`M${tx(t)},${base} V${base + 5}`} className={styles.line} />
                <text x={tx(t)} y={base + 21} textAnchor="middle" className={styles.text}>
                  {!row.forever && t === row.periods ? "n" : t}
                </text>
              </g>
            ))}
            {row.forever && (
              <text x="483" y={base + 21} textAnchor="middle" className={styles.text}>
                …
              </text>
            )}

            {/* Payments as bars, from period 1 */}
            {Array.from({ length: row.periods }, (_, k) => {
              const t = k + 1;
              const h = 22 * row.growth ** k;
              return <rect key={t} x={tx(t) - 7} y={base - h} width="14" height={h} className={styles.accent} />;
            })}
            <text x={tx(1)} y={base - 28} textAnchor="middle" className={styles.text} fontWeight={700}>
              C
            </text>

            {/* Present value */}
            {row.pv.map((line, j) => (
              <text
                key={line}
                x="525"
                y={y0 + 40 + j * 22}
                // A second line continues the formula (the annuity) or is a condition on it (muted).
                className={j === 0 || row.formulaContinues ? styles.title : styles.text}
                style={j === 0 || row.formulaContinues ? undefined : mutedFill}
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** Lesson 2: the business is financed by debt and equity at market value; WACC blends their costs. */
export function WaccBlend() {
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m04-wacc" />
      </defs>
      {/* The business */}
      <rect x="20" y="40" width="200" height="220" rx="10" className={styles.box} />
      <text x="120" y="120" textAnchor="middle" className={styles.title}>
        Operating assets
      </text>
      <text x="120" y="144" textAnchor="middle" className={styles.text}>
        worth V today
      </text>
      <text x="120" y="176" textAnchor="middle" className={styles.text} style={mutedFill}>
        produce free cash flow
      </text>
      <text x="120" y="196" textAnchor="middle" className={styles.text} style={mutedFill}>
        for all investors
      </text>

      <text x="245" y="156" textAnchor="middle" className={styles.title}>
        =
      </text>

      {/* Debt */}
      <rect x="270" y="40" width="200" height="60" rx="8" className={styles.boxSoft} />
      <rect x="270" y="40" width="6" height="60" className={styles.accent} />
      <text x="373" y="64" textAnchor="middle" className={styles.title}>
        Debt, D
      </text>
      <text x="373" y="86" textAnchor="middle" className={styles.text} style={mutedFill}>
        cost of debt, after tax
      </text>

      {/* Equity */}
      <rect x="270" y="110" width="200" height="150" rx="8" className={styles.boxSoft} />
      <rect x="270" y="110" width="6" height="150" className={styles.accent} />
      <text x="373" y="152" textAnchor="middle" className={styles.title}>
        Equity, E
      </text>
      <text x="373" y="176" textAnchor="middle" className={styles.text}>
        cost of equity
      </text>
      <text x="373" y="206" textAnchor="middle" className={styles.text} style={mutedFill}>
        CAPM: risk-free rate
      </text>
      <text x="373" y="226" textAnchor="middle" className={styles.text} style={mutedFill}>
        + beta × equity premium
      </text>

      {/* Into the blend */}
      <path d="M470,70 H490 V125 H506" className={styles.line} markerEnd="url(#m04-wacc)" />
      <path d="M470,185 H506" className={styles.line} markerEnd="url(#m04-wacc)" />

      <rect x="510" y="95" width="200" height="120" rx="10" className={styles.box} />
      <text x="610" y="122" textAnchor="middle" className={styles.title}>
        WACC
      </text>
      <text x="610" y="148" textAnchor="middle" className={styles.text}>
        (E/V) × cost of equity
      </text>
      <text x="610" y="170" textAnchor="middle" className={styles.text}>
        + (D/V) × after-tax
      </text>
      <text x="610" y="190" textAnchor="middle" className={styles.text}>
        cost of debt
      </text>

      <text x="365" y="288" textAnchor="middle" className={styles.text} style={mutedFill}>
        V = D + E, each measured at market value, not book value
      </text>
    </svg>
  );
}

/** Lesson 4: match the multiple's numerator and denominator to the same claimholders. */
export function MultiplesMatch() {
  return (
    <svg viewBox="0 0 720 284" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m04-mm" />
      </defs>
      {/* The two values */}
      <rect x="20" y="20" width="280" height="64" rx="10" className={styles.box} />
      <text x="160" y="46" textAnchor="middle" className={styles.title}>
        Enterprise value
      </text>
      <text x="160" y="68" textAnchor="middle" className={styles.text} style={mutedFill}>
        all investors: lenders and owners
      </text>

      <rect x="420" y="20" width="280" height="64" rx="10" className={styles.box} />
      <text x="560" y="46" textAnchor="middle" className={styles.title}>
        Equity value
      </text>
      <text x="560" y="68" textAnchor="middle" className={styles.text} style={mutedFill}>
        shareholders only
      </text>

      <path d="M300,52 H416" className={styles.line} markerEnd="url(#m04-mm)" />
      <text x="360" y="42" textAnchor="middle" className={styles.text} fontWeight={700}>
        − net debt
      </text>
      <text x="360" y="74" textAnchor="middle" className={styles.text} style={mutedFill}>
        (debt − cash)
      </text>

      {/* Divide by the matching measure */}
      <path d="M160,84 V126" className={styles.line} markerEnd="url(#m04-mm)" />
      <text x="172" y="110" className={styles.text} style={mutedFill}>
        divide by
      </text>
      <path d="M560,84 V126" className={styles.line} markerEnd="url(#m04-mm)" />
      <text x="572" y="110" className={styles.text} style={mutedFill}>
        divide by
      </text>

      <rect x="20" y="130" width="280" height="64" rx="8" className={styles.boxSoft} />
      <rect x="20" y="130" width="6" height="64" className={styles.accent} />
      <text x="163" y="156" textAnchor="middle" className={styles.title}>
        Revenue, EBITDA, EBIT
      </text>
      <text x="163" y="178" textAnchor="middle" className={styles.text} style={mutedFill}>
        measured before interest
      </text>

      <rect x="420" y="130" width="280" height="64" rx="8" className={styles.boxSoft} />
      <rect x="420" y="130" width="6" height="64" className={styles.accent} />
      <text x="563" y="156" textAnchor="middle" className={styles.title}>
        Net income, EPS
      </text>
      <text x="563" y="178" textAnchor="middle" className={styles.text} style={mutedFill}>
        measured after interest
      </text>

      {/* The resulting multiples */}
      <text x="160" y="226" textAnchor="middle" className={styles.text} fontWeight={700}>
        EV/Revenue · EV/EBITDA · EV/EBIT
      </text>
      <text x="560" y="226" textAnchor="middle" className={styles.text} fontWeight={700}>
        P/E = price ÷ EPS
      </text>

      <text x="360" y="266" textAnchor="middle" className={styles.text} style={mutedFill}>
        Mixed pairs, such as price ÷ EBITDA or EV ÷ net income, compare different claims
      </text>
    </svg>
  );
}

export const figures = { CashFlowPatterns, WaccBlend, MultiplesMatch };
