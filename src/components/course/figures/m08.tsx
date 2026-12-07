// Diagrams for Module 8's lessons. Export each as a named component and add it to `figures`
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

// Secondary text: 13 px (the .text size) in the muted color, so it stays legible.
const mutedFill = { fill: "var(--muted)" };

type Step = { t: string; d: [string, string] };

// Three columns of step boxes: 214 wide with 34 between them, so 27 characters of 13 px text fit.
const W = 214;
const XS = [5, 253, 501];

/** A step box with a title and two lines of text, centered on its column. */
function StepBox({ x, y, step, soft }: { x: number; y: number; step: Step; soft?: boolean }) {
  const cx = x + W / 2;
  return (
    <g>
      <rect x={x} y={y} width={W} height="84" rx="8" className={soft ? styles.boxSoft : styles.box} />
      <text x={cx} y={y + 28} textAnchor="middle" className={styles.title}>
        {step.t}
      </text>
      <text x={cx} y={y + 50} textAnchor="middle" className={styles.text}>
        {step.d[0]}
      </text>
      <text x={cx} y={y + 69} textAnchor="middle" className={styles.text} style={mutedFill}>
        {step.d[1]}
      </text>
    </g>
  );
}

/** Lesson 1: the fundamental long-only process, from screen to sell, with its two feedback loops. */
export function LongOnlyProcess() {
  const top: Step[] = [
    { t: "1. Screen", d: ["thousands of stocks down", "to a few dozen to study"] },
    { t: "2. Research", d: ["the business, its rivals,", "management, the 10-K"] },
    { t: "3. Model and value", d: ["forecast the cash flows;", "compare value with price"] },
  ];
  // The bottom row runs right to left: size, monitor, sell.
  const bottom: Step[] = [
    { t: "4. Size the position", d: ["conviction, downside,", "liquidity, active weight"] },
    { t: "5. Monitor", d: ["is the thesis intact?", "watch what would break it"] },
    { t: "6. Sell discipline", d: ["thesis broken, value", "reached, or a better idea"] },
  ];
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m08-lo" />
      </defs>
      {top.map((s, i) => (
        <StepBox key={s.t} x={XS[i]} y={20} step={s} />
      ))}
      {bottom.map((s, i) => (
        <StepBox key={s.t} x={XS[2 - i]} y={196} step={s} />
      ))}
      {/* Forward flow */}
      <path d="M219,62 H249" className={styles.line} markerEnd="url(#m08-lo)" />
      <path d="M467,62 H497" className={styles.line} markerEnd="url(#m08-lo)" />
      <path d="M608,104 V192" className={styles.line} markerEnd="url(#m08-lo)" />
      <path d="M501,238 H471" className={styles.line} markerEnd="url(#m08-lo)" />
      <path d="M253,238 H223" className={styles.line} markerEnd="url(#m08-lo)" />
      {/* Feedback */}
      <path d="M360,196 V108" className={styles.lineSoft} markerEnd="url(#m08-lo)" />
      <text x="372" y="156" className={styles.text} style={mutedFill}>
        new facts reopen the thesis
      </text>
      <path d="M112,196 V108" className={styles.lineSoft} markerEnd="url(#m08-lo)" />
      <text x="124" y="156" className={styles.text} style={mutedFill}>
        cash goes to the next idea
      </text>
    </svg>
  );
}

/** Lesson 2: a long/short book per $100 of capital. Gross adds the two sides; net subtracts them. */
export function LongShortBook() {
  // Scale: 1 percentage point of capital = 1 px. Zero line at y = 176.
  const zero = 176;
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <text x="20" y="20" className={styles.text} style={mutedFill}>
        Exposure as a percentage of the fund&apos;s capital (illustrative)
      </text>

      {/* Zero line */}
      <path d={`M60,${zero} H540`} className={styles.line} />
      <text x="52" y={zero + 5} textAnchor="end" className={styles.text} style={mutedFill}>
        0%
      </text>

      {/* Longs: +120 */}
      <rect x="90" y={zero - 120} width="110" height="120" className={styles.box} />
      <text x="145" y={zero - 128} textAnchor="middle" className={styles.title}>
        Longs +120%
      </text>
      <text x="145" y={zero - 55} textAnchor="middle" className={styles.text}>
        stocks owned
      </text>

      {/* Shorts: -80 */}
      <rect x="240" y={zero} width="110" height="80" className={styles.boxSoft} />
      <rect x="240" y={zero} width="6" height="80" className={styles.accent} />
      <text x="295" y={zero + 104} textAnchor="middle" className={styles.title}>
        Shorts −80%
      </text>
      <text x="298" y={zero + 45} textAnchor="middle" className={styles.text}>
        sold short
      </text>

      {/* Net: +40 */}
      <rect x="390" y={zero - 40} width="110" height="40" className={styles.box} />
      <text x="445" y={zero - 48} textAnchor="middle" className={styles.title}>
        Net +40%
      </text>
      <text x="445" y={zero + 22} textAnchor="middle" className={styles.text} style={mutedFill}>
        longs − shorts
      </text>

      {/* Gross bracket, spanning the top of the longs to the bottom of the shorts */}
      <path d={`M560,${zero - 120} H572 V${zero + 80} H560`} className={styles.line} />
      <text x="584" y={zero - 30} className={styles.title}>
        Gross 200%
      </text>
      <text x="584" y={zero - 10} className={styles.text} style={mutedFill}>
        longs + shorts
      </text>
      <path d={`M200,${zero - 120} H556`} className={styles.lineSoft} />
      <path d={`M350,${zero + 80} H556`} className={styles.lineSoft} />
    </svg>
  );
}

/** Lesson 4: the quant research loop, with the trap that waits at each step. */
export function QuantResearchLoop() {
  const top: Step[] = [
    { t: "1. Hypothesis", d: ["why should this pay?", "trap: a story fit to data"] },
    { t: "2. Data", d: ["as known on each date", "trap: look-ahead, survivors"] },
    { t: "3. Backtest", d: ["simulate, with costs", "trap: overfitting"] },
  ];
  // The bottom row runs right to left.
  const bottom: Step[] = [
    { t: "4. Out-of-sample", d: ["data never touched", "trap: reuse until in-sample"] },
    { t: "5. Live, small", d: ["then scale with care", "trap: impact, capacity"] },
    { t: "6. Monitor, retire", d: ["live versus backtest", "trap: crowding, decay"] },
  ];
  return (
    <svg viewBox="0 0 720 300" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m08-ql" />
      </defs>
      {top.map((s, i) => (
        <StepBox key={s.t} x={XS[i]} y={20} step={s} />
      ))}
      {bottom.map((s, i) => (
        <StepBox key={s.t} x={XS[2 - i]} y={196} step={s} soft={i === 2} />
      ))}
      <path d="M219,62 H249" className={styles.line} markerEnd="url(#m08-ql)" />
      <path d="M467,62 H497" className={styles.line} markerEnd="url(#m08-ql)" />
      <path d="M608,104 V192" className={styles.line} markerEnd="url(#m08-ql)" />
      <path d="M501,238 H471" className={styles.line} markerEnd="url(#m08-ql)" />
      <path d="M253,238 H223" className={styles.line} markerEnd="url(#m08-ql)" />
      <path d="M112,196 V108" className={styles.lineSoft} markerEnd="url(#m08-ql)" />
      <text x="360" y="144" textAnchor="middle" className={styles.text} fontWeight={700}>
        Most ideas fail a test and go back to step 1.
      </text>
      <text x="360" y="164" textAnchor="middle" className={styles.text} style={mutedFill}>
        Every retry uses up some of the test data&apos;s honesty.
      </text>
    </svg>
  );
}

export const figures = { LongOnlyProcess, LongShortBook, QuantResearchLoop };
