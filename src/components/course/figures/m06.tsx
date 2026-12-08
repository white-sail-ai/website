// Diagrams for Module 6's lessons. Export each as a named component and add it to `figures`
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

// Secondary text at 13 px in the muted color, so it stays legible.
const mutedFill = { fill: "var(--muted)" };

/** A box with a bold title and up to three lines of text, centered. */
function Block({
  x,
  y,
  w,
  h,
  title,
  lines = [],
  soft = false,
  mutedFrom = Infinity,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  lines?: string[];
  soft?: boolean;
  /** Lines from this index on are drawn in the muted color. */
  mutedFrom?: number;
}) {
  const cx = x + w / 2;
  const top = y + h / 2 - ((lines.length + 1) * 18) / 2 + 13;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" className={soft ? styles.boxSoft : styles.box} />
      <text x={cx} y={top} textAnchor="middle" className={styles.title}>
        {title}
      </text>
      {lines.map((l, i) => (
        <text key={l} x={cx} y={top + 19 + i * 18} textAnchor="middle" className={styles.text} style={i >= mutedFrom ? mutedFill : undefined}>
          {l}
        </text>
      ))}
    </g>
  );
}

/** Lesson 1: how a consumer price index is built, from spending weights and price relatives. */
export function PriceIndexPipeline() {
  return (
    <svg viewBox="0 0 720 270" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-pi" />
      </defs>
      <Block x={10} y={20} w={220} h={100} title="Spending survey" lines={["What households buy:", "weights = each item's", "share of spending"]} />
      <Block x={10} y={150} w={220} h={100} title="Price collection" lines={["The same items, priced", "every month: each item's", "change since the base"]} />
      <Block x={290} y={80} w={200} h={110} title="Weighted average" lines={["of the price changes", "= the index level"]} soft />
      <Block x={550} y={80} w={160} h={110} title="Inflation" lines={["12-month % change", "in the index;", "core drops food", "and energy"]} mutedFrom={2} />

      <path d="M230,70 H260 V115 H288" className={styles.line} markerEnd="url(#m06-pi)" />
      <path d="M230,200 H260 V155 H288" className={styles.line} markerEnd="url(#m06-pi)" />
      <path d="M490,135 H548" className={styles.line} markerEnd="url(#m06-pi)" />
    </svg>
  );
}

/** Lesson 2: monetary policy as a feedback loop, with long lags and late, revised statistics. */
export function PolicyFeedbackLoop() {
  return (
    <svg viewBox="0 0 720 330" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-fb" />
      </defs>
      {/* Target */}
      <text x="40" y="70" textAnchor="middle" className={styles.title}>
        Target
      </text>
      <text x="40" y="90" textAnchor="middle" className={styles.text} style={mutedFill}>
        for inflation
      </text>
      <path d="M76,75 H112" className={styles.line} markerEnd="url(#m06-fb)" />

      {/* Comparison node */}
      <circle cx="128" cy="75" r="14" className={styles.box} />
      <text x="106" y="64" textAnchor="middle" className={styles.text} fontWeight={700}>
        +
      </text>
      <text x="146" y="110" textAnchor="middle" className={styles.text} fontWeight={700}>
        −
      </text>
      <path d="M142,75 H176" className={styles.line} markerEnd="url(#m06-fb)" />
      <text x="159" y="64" textAnchor="middle" className={styles.text} style={mutedFill}>
        gap
      </text>

      {/* Forward path */}
      <Block x={178} y={40} w={150} h={70} title="Central bank" lines={["sets the rate", "by a policy rule"]} mutedFrom={1} />
      <path d="M328,75 H366" className={styles.line} markerEnd="url(#m06-fb)" />
      <Block x={368} y={40} w={130} h={70} title="Policy rate" lines={["the lever"]} mutedFrom={0} />
      <path d="M498,75 H536" className={styles.line} markerEnd="url(#m06-fb)" />
      <Block x={538} y={40} w={172} h={70} title="Transmission" lines={["long, variable lags"]} soft />
      <path d="M624,110 V168" className={styles.line} markerEnd="url(#m06-fb)" />

      {/* Economy */}
      <Block x={538} y={170} w={172} h={70} title="Economy" lines={["spending, hiring,", "prices"]} />
      <path d="M624,298 V242" className={styles.lineSoft} markerEnd="url(#m06-fb)" />
      <text x="600" y="318" textAnchor="middle" className={styles.text} style={mutedFill}>
        Shocks: energy, supply, demand
      </text>

      {/* Feedback path */}
      <path d="M538,205 H452" className={styles.line} markerEnd="url(#m06-fb)" />
      <text x="494" y="196" textAnchor="middle" className={styles.text} fontWeight={700}>
        Inflation
      </text>
      <Block x={270} y={170} w={180} h={70} title="Official statistics" lines={["noisy, late", "and revised"]} soft />
      <path d="M270,205 H128 V91" className={styles.line} markerEnd="url(#m06-fb)" />
      <text x="199" y="226" textAnchor="middle" className={styles.text}>
        Measured inflation
      </text>
    </svg>
  );
}

/** Lesson 3: holding a two-year bond, rolling one-year bonds, or locking in the forward rate. */
export function RollVersusHold() {
  const x0 = 130;
  const x1 = 400;
  const x2 = 670;
  const rows = [
    { y: 60, name: "Hold", segs: [{ a: x0, b: x2, t: "2-year rate, for both years", dashed: false }] },
    {
      y: 140,
      name: "Roll",
      segs: [
        { a: x0, b: x1, t: "1-year rate, known today", dashed: false },
        { a: x1, b: x2, t: "next year's 1-year rate (unknown)", dashed: false },
      ],
    },
    { y: 210, name: "Lock", segs: [{ a: x1, b: x2, t: "forward rate, agreed today", dashed: true }] },
  ];
  return (
    <svg viewBox="0 0 720 290" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-rh" />
      </defs>
      {rows.map((r) => (
        <g key={r.name}>
          <text x="20" y={r.y + 5} className={styles.title}>
            {r.name}
          </text>
          {r.segs.map((s) => (
            <g key={s.t}>
              <path d={`M${s.a + 4},${r.y} H${s.b - 4}`} className={s.dashed ? styles.lineSoft : styles.line} markerEnd="url(#m06-rh)" />
              <text x={(s.a + s.b) / 2} y={r.y - 10} textAnchor="middle" className={styles.text}>
                {s.t}
              </text>
            </g>
          ))}
        </g>
      ))}
      {/* Timeline */}
      <path d={`M${x0},250 H${x2}`} className={styles.lineSoft} />
      {[
        { x: x0, t: "Today" },
        { x: x1, t: "1 year" },
        { x: x2, t: "2 years" },
      ].map((tk) => (
        <g key={tk.t}>
          <path d={`M${tk.x},244 V256`} className={styles.line} />
          <text x={tk.x} y="276" textAnchor="middle" className={styles.text} style={mutedFill}>
            {tk.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Lesson 4: how a policy rate change reaches the discount rate of every asset class. */
export function RateTransmission() {
  const assets = [
    { t: "Bonds", d: "fall about duration × Δr" },
    { t: "Equities", d: "fall about Δr / (r − g)" },
    { t: "Credit", d: "spreads widen on top" },
    { t: "Real estate", d: "cap rates rise" },
  ];
  return (
    <svg viewBox="0 0 720 320" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-rt" />
      </defs>
      {/* The chain from policy to long yields */}
      <Block x={10} y={20} w={200} h={60} title="Policy rate" lines={["set by the central bank"]} mutedFrom={0} />
      <path d="M110,80 V123" className={styles.line} markerEnd="url(#m06-rt)" />
      <Block x={10} y={125} w={200} h={60} title="Short rates" lines={["bills, deposits, loans"]} mutedFrom={0} />
      <path d="M110,185 V223" className={styles.line} markerEnd="url(#m06-rt)" />
      <Block x={10} y={225} w={200} h={80} title="Long-term yields" lines={["expected policy path", "+ term premium"]} mutedFrom={0} />

      {/* Into discount rates */}
      <path d="M210,155 H237 V165 H263" className={styles.line} markerEnd="url(#m06-rt)" />
      <path d="M210,265 H237 V200 H263" className={styles.line} markerEnd="url(#m06-rt)" />
      <Block x={265} y={135} w={180} h={90} title="Discount rates" lines={["risk-free yield", "+ risk premium"]} soft />

      {/* Out to each asset class */}
      {assets.map((a, i) => {
        const y = 20 + i * 75;
        return (
          <g key={a.t}>
            <path d={`M445,180 H470 V${y + 30} H498`} className={styles.line} markerEnd="url(#m06-rt)" />
            <rect x="500" y={y} width="210" height="60" rx="10" className={styles.box} />
            <rect x="500" y={y} width="8" height="60" rx="2" className={styles.accent} />
            <text x="522" y={y + 25} className={styles.title}>
              {a.t}
            </text>
            <text x="522" y={y + 45} className={styles.text}>
              {a.d}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Lesson 6: the deleveraging spiral, a positive feedback loop, with the central bank as breaker. */
export function LeverageSpiral() {
  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-ls" />
      </defs>
      <Block x={30} y={20} w={240} h={76} title="Asset prices fall" lines={["losses on every holder"]} />
      <Block x={450} y={20} w={240} h={76} title="Equity shrinks" lines={["and lenders raise", "haircuts"]} />
      <Block x={450} y={190} w={240} h={76} title="Leverage limit falls" lines={["holders are forced", "to sell"]} />
      <Block x={30} y={190} w={240} h={76} title="Fire sales" lines={["push prices lower"]} />

      <path d="M270,58 H448" className={styles.line} markerEnd="url(#m06-ls)" />
      <path d="M570,96 V188" className={styles.line} markerEnd="url(#m06-ls)" />
      <path d="M450,228 H272" className={styles.line} markerEnd="url(#m06-ls)" />
      <path d="M150,190 V98" className={styles.line} markerEnd="url(#m06-ls)" />

      <text x="360" y="136" textAnchor="middle" className={styles.title}>
        Positive feedback
      </text>
      <text x="360" y="156" textAnchor="middle" className={styles.text} style={mutedFill}>
        each round triggers the next
      </text>

      {/* The breaker */}
      <rect x="110" y="292" width="500" height="36" rx="8" className={styles.boxSoft} />
      <text x="360" y="315" textAnchor="middle" className={styles.text}>
        <tspan fontWeight={700}>Circuit breaker: </tspan>central bank lending, asset purchases
      </text>
      <path d="M360,292 V246" className={styles.lineSoft} markerEnd="url(#m06-ls)" />
    </svg>
  );
}

/** Lesson 6: three episodes, each read as decision, mechanism and effect on asset prices. */
export function CrisisTimeline() {
  // VERIFY: the years and the one-line summaries below match the lesson text, where each claim is
  // wrapped in <Verify> with its source.
  const cols = [
    {
      year: "2008",
      cells: [
        ["Lenders and banks load", "up on mortgage leverage"],
        ["House prices fall; runs", "hit leveraged firms"],
        ["Stocks, credit crash;", "Treasuries rally"],
      ],
    },
    {
      year: "2020",
      cells: [
        ["Lockdowns; then zero", "rates, QE, fiscal aid"],
        ["Dash for cash, then", "a policy backstop"],
        ["A crash, then a fast", "recovery; yields fall"],
      ],
    },
    {
      year: "2022",
      cells: [
        ["Fed hikes fast to", "fight high inflation"],
        ["Every discount rate", "rises at once"],
        ["Stocks and bonds", "fall together"],
      ],
    },
  ];
  const rows = ["Decision", "Mechanism", "Prices"];
  const colX = (i: number) => 125 + i * 198;
  const rowY = (j: number) => 56 + j * 76;
  return (
    <svg viewBox="0 0 720 290" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m06-ct" />
      </defs>
      {/* Timeline across the top */}
      <path d="M125,34 H712" className={styles.lineSoft} markerEnd="url(#m06-ct)" />
      {cols.map((c, i) => (
        <g key={c.year}>
          <circle cx={colX(i) + 92} cy="34" r="6" className={styles.accent} />
          <text x={colX(i) + 92} y="20" textAnchor="middle" className={styles.title}>
            {c.year}
          </text>
        </g>
      ))}
      {rows.map((r, j) => (
        <text key={r} x="10" y={rowY(j) + 35} className={styles.text} fontWeight={700}>
          {r}
        </text>
      ))}
      {cols.map((c, i) =>
        c.cells.map((lines, j) => (
          <g key={`${c.year}-${j}`}>
            <rect x={colX(i)} y={rowY(j)} width="184" height="58" rx="8" className={j === 2 ? styles.box : styles.boxSoft} />
            {lines.map((l, k) => (
              <text key={l} x={colX(i) + 92} y={rowY(j) + 25 + k * 18} textAnchor="middle" className={styles.text}>
                {l}
              </text>
            ))}
            {j < 2 && <path d={`M${colX(i) + 92},${rowY(j) + 58} V${rowY(j) + 74}`} className={styles.line} markerEnd="url(#m06-ct)" />}
          </g>
        )),
      )}
    </svg>
  );
}

export const figures = { PriceIndexPipeline, PolicyFeedbackLoop, RollVersusHold, RateTransmission, LeverageSpiral, CrisisTimeline };
