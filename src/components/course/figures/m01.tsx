// Diagrams for Module 1's lessons. Export each as a named component and add it to `figures`
// below; lessons then place it inside <Figure caption="…" alt="…"> by name. Draw with SVG using the
// site's tokens (var(--navy), var(--amber), var(--paper), var(--raised), var(--muted), var(--rule))
// and the classes in Diagram.module.css. Server components only: no state, no effects.

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

/** Money now flows from savers to users; claims on money later flow back; the middle solves three problems. */
export function ThreeProblems() {
  const problems = [
    { t: "Time", d: "move spending across years" },
    { t: "Risk", d: "pool it, share it, price it" },
    { t: "Information", d: "screen, monitor, disclose" },
  ];
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m01-tp" />
      </defs>
      {/* Savers */}
      <rect x="10" y="80" width="170" height="140" rx="10" className={styles.box} />
      <text x="95" y="112" textAnchor="middle" className={styles.title}>
        Savers
      </text>
      <text x="95" y="138" textAnchor="middle" className={styles.text}>
        Have money now,
      </text>
      <text x="95" y="156" textAnchor="middle" className={styles.text}>
        need it later
      </text>
      <text x="95" y="186" textAnchor="middle" className={styles.muted}>
        households, pension
      </text>
      <text x="95" y="202" textAnchor="middle" className={styles.muted}>
        funds, cash-rich firms
      </text>

      {/* Users */}
      <rect x="540" y="80" width="170" height="140" rx="10" className={styles.box} />
      <text x="625" y="112" textAnchor="middle" className={styles.title}>
        Users
      </text>
      <text x="625" y="138" textAnchor="middle" className={styles.text}>
        Need money now,
      </text>
      <text x="625" y="156" textAnchor="middle" className={styles.text}>
        can repay later
      </text>
      <text x="625" y="186" textAnchor="middle" className={styles.muted}>
        companies, homebuyers,
      </text>
      <text x="625" y="202" textAnchor="middle" className={styles.muted}>
        governments
      </text>

      {/* The middle: intermediaries and markets */}
      <rect x="230" y="60" width="260" height="180" rx="10" className={styles.boxSoft} />
      <text x="360" y="86" textAnchor="middle" className={styles.title}>
        Intermediaries and markets
      </text>
      {problems.map((p, i) => (
        <g key={p.t}>
          <rect x="250" y={102 + i * 44} width="8" height="32" className={styles.accent} />
          <text x="268" y={116 + i * 44} className={styles.text} fontWeight={700}>
            {p.t}
          </text>
          <text x="268" y={132 + i * 44} className={styles.muted}>
            {p.d}
          </text>
        </g>
      ))}

      {/* Flows */}
      <path d="M180,40 H540" className={styles.line} />
      <path d="M95,80 V40 H180" className={styles.line} />
      <path d="M540,40 H625 V78" className={styles.line} markerEnd="url(#m01-tp)" />
      <text x="360" y="30" textAnchor="middle" className={styles.text} fontWeight={700}>
        Money now
      </text>
      <path d="M625,220 V264 H95 V222" className={styles.lineSoft} markerEnd="url(#m01-tp)" />
      <text x="360" y="288" textAnchor="middle" className={styles.text} fontWeight={700}>
        Claims: promises of money later (deposits, bonds, shares)
      </text>
    </svg>
  );
}

export const figures = { ThreeProblems };
