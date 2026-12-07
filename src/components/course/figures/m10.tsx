// Diagrams for Module 10's lessons. Export each as a named component and add it to `figures`
// below; lessons then place it inside <Figure caption="…" alt="…"> by name. Draw with SVG using the
// site's tokens (var(--navy), var(--amber), var(--paper), var(--raised), var(--muted), var(--rule))
// and the classes in Diagram.module.css (see m01.tsx). Server components only: no state, no effects.

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

// Secondary text: 13 px (the .text size) in the muted color.
const mutedFill = { fill: "var(--muted)" };

/**
 * Lesson 1: the memo's six parts as a pipeline. Parts 1 to 5 run from the thesis to the decision; the
 * decision's triggers send you back to the inputs; part 6, the AI log, sits beside the chain and
 * checks it. Boxes are 210 wide: titles up to about 22 characters at 15 px, lines up to about 26 at 13 px.
 */
export function MemoParts() {
  const W = 210;
  const H = 112;
  const boxes = [
    { x: 10, y: 34, t: "1. Company and lens", l: ["What you believe, and", "as which kind of investor"], m: "from Module 8", soft: false },
    { x: 255, y: 34, t: "2. The business", l: ["How it makes money, in", "sourced, dated numbers"], m: "from Module 3", soft: false },
    { x: 500, y: 34, t: "3. Value, two ways", l: ["A range, and the inputs", "that move it most"], m: "from Module 4", soft: false },
    { x: 500, y: 206, t: "4. Risks and a hedge", l: ["What moves those inputs,", "and one way to limit it"], m: "from Modules 5 to 7", soft: false },
    { x: 255, y: 206, t: "5. Decision", l: ["Invest, watch or pass,", "and three triggers"], m: "from Module 8", soft: false },
    { x: 10, y: 206, t: "6. AI log", l: ["The checks you ran on", "every tool's output"], m: "from Module 9", soft: true },
  ];
  return (
    <svg viewBox="0 0 720 330" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m10-parts" />
      </defs>
      {boxes.map((b) => (
        <g key={b.t}>
          <rect x={b.x} y={b.y} width={W} height={H} rx="10" className={b.soft ? styles.boxSoft : styles.box} strokeDasharray={b.soft ? "6 4" : undefined} />
          <text x={b.x + W / 2} y={b.y + 28} textAnchor="middle" className={styles.title}>
            {b.t}
          </text>
          {b.l.map((line, i) => (
            <text key={line} x={b.x + W / 2} y={b.y + 54 + i * 18} textAnchor="middle" className={styles.text}>
              {line}
            </text>
          ))}
          <text x={b.x + W / 2} y={b.y + 98} textAnchor="middle" className={styles.text} style={mutedFill}>
            {b.m}
          </text>
        </g>
      ))}

      {/* The chain: 1 → 2 → 3, down to 4, back along the bottom to 5 */}
      <path d="M220,90 H253" className={styles.line} markerEnd="url(#m10-parts)" />
      <path d="M465,90 H498" className={styles.line} markerEnd="url(#m10-parts)" />
      <path d="M605,146 V204" className={styles.line} markerEnd="url(#m10-parts)" />
      <path d="M500,262 H467" className={styles.line} markerEnd="url(#m10-parts)" />

      {/* Feedback: the triggers re-test the inputs */}
      <path d="M360,206 V148" className={styles.lineSoft} markerEnd="url(#m10-parts)" />
      <text x="372" y="182" className={styles.text} fontWeight={700}>
        Triggers re-test the inputs
      </text>

      {/* The title row: what the whole thing is */}
      <text x="360" y="20" textAnchor="middle" className={styles.text} style={mutedFill}>
        A decision record: each part feeds the next, and someone else can check every step
      </text>
    </svg>
  );
}

export const figures = { MemoParts };
