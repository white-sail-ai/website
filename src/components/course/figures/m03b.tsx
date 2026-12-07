// Diagrams for the second half of Module 3's lessons (m03.tsx holds the first half's; the module
// was drafted in two parts). Export each as a named component and add it to `figures` below; lessons
// then place it inside <Figure caption="…" alt="…"> by name. Server components only.

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

// Secondary text at the course's 13px minimum, in the muted color.
const quiet = { fill: "var(--muted)", fontSize: 13 } as const;

/**
 * The links between the statements as roll-forwards: each balance-sheet line at the start of the year,
 * the flows that change it (and which statement reports them), and the same line at the end.
 */
export function StatementLinks() {
  const lanes = [
    { name: "Cash", flow: "+ net change in cash", from: ["cash flow statement: CFO + CFI + CFF"] },
    { name: "Working capital", flow: "+ change in operating working capital", from: ["cash flow statement, operating section"] },
    { name: "PP&E", flow: "+ capital expenditure − depreciation", from: ["capex: cash flow statement, investing", "depreciation: income statement"] },
    { name: "Debt", flow: "+ debt issued − debt repaid", from: ["cash flow statement, financing section"] },
    { name: "Equity", flow: "+ net income − dividends − buybacks", from: ["net income: income statement", "dividends and buybacks: cash flow statement"] },
  ];
  const top = 64;
  const pitch = 74;
  const h = 64;
  return (
    <svg viewBox="0 0 720 490" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m03b-links" />
      </defs>

      {/* Column headers */}
      <text x="80" y="26" textAnchor="middle" className={styles.title}>
        Balance sheet
      </text>
      <text x="80" y="45" textAnchor="middle" style={quiet}>
        start of year
      </text>
      <text x="360" y="26" textAnchor="middle" className={styles.title}>
        Flows during the year
      </text>
      <text x="360" y="45" textAnchor="middle" style={quiet}>
        income statement and cash flow statement
      </text>
      <text x="640" y="26" textAnchor="middle" className={styles.title}>
        Balance sheet
      </text>
      <text x="640" y="45" textAnchor="middle" style={quiet}>
        end of year
      </text>

      {lanes.map((lane, i) => {
        const y = top + i * pitch;
        const mid = y + h / 2;
        return (
          <g key={lane.name}>
            <rect x="10" y={y} width="140" height={h} rx="8" className={styles.box} />
            <text x="80" y={mid + 5} textAnchor="middle" className={styles.text} fontWeight={700}>
              {lane.name}
            </text>

            <rect x="180" y={y} width="360" height={h} rx="8" className={styles.boxSoft} />
            <text x="360" y={y + (lane.from.length > 1 ? 21 : 27)} textAnchor="middle" className={styles.text} fontWeight={700}>
              {lane.flow}
            </text>
            {lane.from.map((line, j) => (
              <text key={line} x="360" y={y + (lane.from.length > 1 ? 39 + j * 17 : 46)} textAnchor="middle" style={quiet}>
                {line}
              </text>
            ))}

            <rect x="570" y={y} width="140" height={h} rx="8" className={styles.box} />
            <text x="640" y={mid + 5} textAnchor="middle" className={styles.text} fontWeight={700}>
              {lane.name}
            </text>

            <path d={`M150,${mid} H177`} className={styles.line} markerEnd="url(#m03b-links)" />
            <path d={`M540,${mid} H567`} className={styles.line} markerEnd="url(#m03b-links)" />
          </g>
        );
      })}

      {/* The invariant holds in both snapshots */}
      <text x="80" y="440" textAnchor="middle" className={styles.text} fontWeight={700}>
        A = L + E
      </text>
      <text x="640" y="440" textAnchor="middle" className={styles.text} fontWeight={700}>
        A = L + E
      </text>

      <text x="360" y="462" textAnchor="middle" className={styles.text}>
        Two more links run between the flow statements: operating cash flow
      </text>
      <text x="360" y="480" textAnchor="middle" className={styles.text}>
        starts from net income and adds back depreciation.
      </text>
    </svg>
  );
}

/** ROE split into margin, turnover and leverage, with the margin split again into three ratios. */
export function DuPontTree() {
  const second = [
    { cx: 130, name: "Net margin", f: "Net income ÷ Revenue", role: "profitability" },
    { cx: 360, name: "Asset turnover", f: "Revenue ÷ Assets", role: "efficiency" },
    { cx: 590, name: "Equity multiplier", f: "Assets ÷ Equity", role: "financing" },
  ];
  const third = [
    { cx: 85, name: "Tax burden", f: "Net income ÷ Pretax" },
    { cx: 250, name: "Interest burden", f: "Pretax ÷ EBIT" },
    { cx: 415, name: "EBIT margin", f: "EBIT ÷ Revenue" },
  ];
  return (
    <svg viewBox="0 0 720 304" className={styles.svg} aria-hidden="true">
      {/* Root */}
      <rect x="210" y="10" width="300" height="64" rx="8" className={styles.box} />
      <text x="360" y="36" textAnchor="middle" className={styles.title}>
        Return on equity (ROE)
      </text>
      <text x="360" y="58" textAnchor="middle" className={styles.text}>
        Net income ÷ Shareholders&apos; equity
      </text>

      {/* Bus to the three factors */}
      <path d="M360,74 V100 M130,100 H590 M130,100 V124 M360,100 V124 M590,100 V124" className={styles.line} />

      {second.map((n) => (
        <g key={n.name}>
          <rect x={n.cx - 100} y="124" width="200" height="72" rx="8" className={styles.box} />
          <text x={n.cx} y="147" textAnchor="middle" className={styles.text} fontWeight={700}>
            {n.name}
          </text>
          <text x={n.cx} y="166" textAnchor="middle" className={styles.text}>
            {n.f}
          </text>
          <text x={n.cx} y="185" textAnchor="middle" style={quiet}>
            {n.role}
          </text>
        </g>
      ))}
      <text x="245" y="165" textAnchor="middle" className={styles.title}>
        ×
      </text>
      <text x="475" y="165" textAnchor="middle" className={styles.title}>
        ×
      </text>

      {/* Bus from net margin to its three parts */}
      <path d="M130,196 V214 M85,214 H415 M85,214 V236 M250,214 V236 M415,214 V236" className={styles.lineSoft} />

      {third.map((n) => (
        <g key={n.name}>
          <rect x={n.cx - 75} y="236" width="150" height="58" rx="8" className={styles.boxSoft} />
          <text x={n.cx} y="259" textAnchor="middle" className={styles.text} fontWeight={700}>
            {n.name}
          </text>
          <text x={n.cx} y="279" textAnchor="middle" className={styles.text}>
            {n.f}
          </text>
        </g>
      ))}
      <text x="167.5" y="270" textAnchor="middle" className={styles.title}>
        ×
      </text>
      <text x="332.5" y="270" textAnchor="middle" className={styles.title}>
        ×
      </text>

      <text x="590" y="236" textAnchor="middle" style={quiet}>
        rises as equity shrinks,
      </text>
      <text x="590" y="254" textAnchor="middle" style={quiet}>
        through debt or buybacks
      </text>
    </svg>
  );
}

export const figures = { StatementLinks, DuPontTree };
