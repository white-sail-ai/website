// Diagrams for Module 9's lessons. Export each as a named component and add it to `figures`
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
const dashed = { strokeDasharray: "5 4" };

/**
 * Lesson 1: the main kinds of financial data placed by how often they update (across) and how much of
 * the market they cover (up). A qualitative map, not measured positions.
 */
export function DataLandscapeMap() {
  type Kind = "public" | "alt" | "private";
  // Box width: about 7 px per character at 13 px, plus padding.
  const items: { label: string; x: number; y: number; kind: Kind }[] = [
    { label: "Filings (10-K, 10-Q)", x: 210, y: 50, kind: "public" },
    { label: "Daily prices", x: 440, y: 50, kind: "public" },
    { label: "Earnings call transcripts", x: 245, y: 105, kind: "public" },
    { label: "Trades, quotes, order books", x: 590, y: 105, kind: "public" },
    { label: "News and press releases", x: 500, y: 160, kind: "public" },
    { label: "Web traffic and app data", x: 470, y: 215, kind: "alt" },
    { label: "Private-company data", x: 205, y: 270, kind: "private" },
    { label: "Card spend panels", x: 430, y: 270, kind: "alt" },
    { label: "Private fund valuations", x: 205, y: 325, kind: "private" },
    { label: "Satellite and geolocation", x: 395, y: 325, kind: "alt" },
  ];
  const box = (kind: Kind) => (kind === "public" ? styles.box : styles.boxSoft);
  const legend: { label: string; kind: Kind }[] = [
    { label: "Public, traditional", kind: "public" },
    { label: "Alternative data", kind: "alt" },
    { label: "Private markets", kind: "private" },
  ];
  return (
    <svg viewBox="0 0 720 425" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-dl" />
      </defs>
      {/* Axes */}
      <path d="M110,372 V22" className={styles.line} markerEnd="url(#m09-dl)" />
      <path d="M110,372 H702" className={styles.line} markerEnd="url(#m09-dl)" />
      <text x="24" y="197" textAnchor="middle" transform="rotate(-90 24 197)" className={styles.text} fontWeight={700}>
        How much of the market it covers
      </text>
      <text x="102" y="40" textAnchor="end" className={styles.text} style={mutedFill}>
        Broad
      </text>
      <text x="102" y="360" textAnchor="end" className={styles.text} style={mutedFill}>
        Narrow
      </text>
      <text x="116" y="392" className={styles.text} style={mutedFill}>
        Quarterly or slower
      </text>
      <text x="420" y="392" textAnchor="middle" className={styles.text} style={mutedFill}>
        Daily
      </text>
      <text x="700" y="392" textAnchor="end" className={styles.text} style={mutedFill}>
        Continuous
      </text>
      <text x="406" y="416" textAnchor="middle" className={styles.text} fontWeight={700}>
        How often it updates
      </text>

      {/* Data types */}
      {items.map((it) => {
        const w = it.label.length * 7 + 18;
        return (
          <g key={it.label}>
            <rect
              x={it.x - w / 2}
              y={it.y - 15}
              width={w}
              height="30"
              rx="15"
              className={box(it.kind)}
              style={it.kind === "private" ? dashed : undefined}
            />
            <text x={it.x} y={it.y + 5} textAnchor="middle" className={styles.text}>
              {it.label}
            </text>
          </g>
        );
      })}

      {/* Legend */}
      {legend.map((l, i) => (
        <g key={l.label}>
          <rect x="545" y={20 + i * 22} width="22" height="14" rx="7" className={box(l.kind)} style={l.kind === "private" ? dashed : undefined} />
          <text x="575" y={32 + i * 22} className={styles.text}>
            {l.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * Lesson 2: one fiscal year reported in three annual reports, and what a backtest may use on four
 * dates. No dates are drawn; the lesson gives them.
 */
export function SameYearThreeFilings() {
  const filings = [
    { x: 300, t: "FY2024 10-K", d: ["fiscal 2024 as", "first reported"] },
    { x: 460, t: "FY2025 10-K", d: ["fiscal 2024 again,", "as a comparative"] },
    { x: 620, t: "FY2026 10-K", d: ["fiscal 2024 a third", "time: this course"] },
  ];
  const dates = [
    { x: 250, k: "A" },
    { x: 380, k: "B" },
    { x: 540, k: "C" },
    { x: 680, k: "D" },
  ];
  const notes = [
    { x: 20, y: 236, k: "A", t: "nothing for fiscal 2024 yet" },
    { x: 20, y: 262, k: "B", t: "the value as first reported" },
    { x: 370, y: 236, k: "C", t: "the value in the FY2025 10-K" },
    { x: 370, y: 262, k: "D", t: "the value in the FY2026 10-K" },
  ];
  return (
    <svg viewBox="0 0 720 280" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-py" />
      </defs>
      {/* The period itself */}
      <rect x="20" y="20" width="180" height="50" rx="8" className={styles.box} />
      <text x="110" y="42" textAnchor="middle" className={styles.title}>
        Fiscal 2024
      </text>
      <text x="110" y="61" textAnchor="middle" className={styles.text} style={mutedFill}>
        the period
      </text>
      <path d="M200,70 V100" className={styles.lineSoft} />
      <text x="200" y="88" textAnchor="end" className={styles.text} style={mutedFill}>
        year end
      </text>

      {/* Time axis */}
      <path d="M20,100 H704" className={styles.line} markerEnd="url(#m09-py)" />
      <text x="704" y="82" textAnchor="end" className={styles.text} style={mutedFill}>
        time
      </text>

      {/* The three filings */}
      {filings.map((f) => (
        <g key={f.t}>
          <rect x={f.x - 5} y="95" width="10" height="10" transform={`rotate(45 ${f.x} 100)`} className={styles.accent} />
          <path d={`M${f.x},106 V120`} className={styles.line} />
          <rect x={f.x - 75} y="120" width="150" height="74" rx="8" className={styles.boxSoft} />
          <text x={f.x} y="142" textAnchor="middle" className={styles.title}>
            {f.t}
          </text>
          {f.d.map((line, j) => (
            <text key={line} x={f.x} y={162 + j * 17} textAnchor="middle" className={styles.text} style={mutedFill}>
              {line}
            </text>
          ))}
        </g>
      ))}

      {/* Backtest dates on the axis */}
      {dates.map((d) => (
        <g key={d.k}>
          <circle cx={d.x} cy="100" r="11" className={styles.box} />
          <text x={d.x} y="105" textAnchor="middle" className={styles.text} fontWeight={700}>
            {d.k}
          </text>
        </g>
      ))}

      {/* What each backtest date may use */}
      <text x="20" y="214" className={styles.text} fontWeight={700}>
        A backtest dated at each letter may use, for fiscal 2024:
      </text>
      {notes.map((n) => (
        <g key={n.k}>
          <text x={n.x} y={n.y} className={styles.text} fontWeight={700}>
            {n.k}
          </text>
          <text x={n.x + 20} y={n.y} className={styles.text}>
            {n.t}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Lesson 3: four eras of computing in markets. Each era starts later and none has ended. No dates. */
export function AIEraTimeline() {
  const eras = [
    { x: 20, t: "Rules and expert systems", d: "hand-written logic: program trading, credit rules" },
    { x: 150, t: "Quant and statistical learning", d: "models fit to numbers: factors, stat arb, trees" },
    { x: 290, t: "NLP and sentiment", d: "text as counts and vectors: news, filings" },
    { x: 430, t: "LLMs and agents", d: "reading, drafting, using tools" },
  ];
  return (
    <svg viewBox="0 0 720 320" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-era" />
      </defs>
      {eras.map((e, i) => {
        const y = 20 + i * 64;
        return (
          <g key={e.t}>
            <rect x={e.x} y={y} width={700 - e.x} height="52" rx="8" className={styles.boxSoft} />
            <rect x={e.x + 8} y={y + 10} width="6" height="32" className={styles.accent} />
            <text x={e.x + 24} y={y + 23} className={styles.title}>
              {e.t}
            </text>
            <text x={e.x + 24} y={y + 42} className={styles.text} style={mutedFill}>
              {e.d}
            </text>
          </g>
        );
      })}
      <path d="M20,290 H704" className={styles.line} markerEnd="url(#m09-era)" />
      <text x="20" y="312" className={styles.text} style={mutedFill}>
        earlier
      </text>
      <text x="700" y="312" textAnchor="end" className={styles.text} style={mutedFill}>
        today: every era still runs
      </text>
    </svg>
  );
}

/** Lesson 5: retrieval-augmented generation. Index the documents once; answer each question from retrieved passages, with citations. */
export function RagPipeline() {
  const top = [
    { t: "Documents", d: "10-Ks, calls, news" },
    { t: "Split", d: "into passages" },
    { t: "Embed", d: "text to vectors" },
    { t: "Vector index", d: "vectors + sources" },
  ];
  const bottom = [
    { t: "Question", d: "in plain English" },
    { t: "Retrieve top k", d: "nearest passages" },
    { t: "Language model", d: "answers from them" },
    { t: "Cited answer", d: "check each source" },
  ];
  const w = 145;
  const gap = 30;
  const x = (i: number) => 20 + i * (w + gap);
  const lane = (row: typeof top, y: number, h: number, soft: boolean) =>
    row.map((b, i) => (
      <g key={b.t}>
        <rect x={x(i)} y={y} width={w} height={h} rx="8" className={soft ? styles.boxSoft : styles.box} />
        <text x={x(i) + w / 2} y={y + h / 2 - 3} textAnchor="middle" className={styles.title}>
          {b.t}
        </text>
        <text x={x(i) + w / 2} y={y + h / 2 + 16} textAnchor="middle" className={styles.text} style={mutedFill}>
          {b.d}
        </text>
        {i < row.length - 1 && <path d={`M${x(i) + w},${y + h / 2} H${x(i + 1) - 4}`} className={styles.line} markerEnd="url(#m09-rag)" />}
      </g>
    ));
  return (
    <svg viewBox="0 0 720 290" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-rag" />
      </defs>
      <text x="20" y="24" className={styles.text} fontWeight={700}>
        Indexing, done ahead of time
      </text>
      {lane(top, 36, 56, true)}
      {/* The index serves the query lane */}
      <path d={`M${x(3) + w / 2},92 V128 H${x(1) + w / 2} V166`} className={styles.lineSoft} markerEnd="url(#m09-rag)" />
      <text x={x(2) + w / 2} y="121" textAnchor="middle" className={styles.text} style={mutedFill}>
        search by similarity
      </text>
      <text x="20" y="156" className={styles.text} fontWeight={700}>
        Answering, for each question
      </text>
      {lane(bottom, 170, 60, false)}
      <text x="360" y="272" textAnchor="middle" className={styles.text}>
        Grounding: the answer may use only what was retrieved, and says where each claim came from.
      </text>
    </svg>
  );
}

/** Lesson 7: an LLM's training data covers the backtest window, so the backtest's outcomes are already in the weights. */
export function LookAheadLeak() {
  return (
    <svg viewBox="0 0 720 250" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-lk" />
      </defs>
      {/* What the model was trained on */}
      <rect x="20" y="40" width="480" height="62" rx="8" className={styles.boxSoft} />
      <text x="40" y="66" className={styles.title}>
        Text the model was trained on
      </text>
      <text x="40" y="88" className={styles.text} style={mutedFill}>
        filings, news, prices and later commentary on all of them
      </text>

      {/* The training cutoff */}
      <path d="M500,28 V226" className={styles.line} style={dashed} />
      <text x="508" y="34" className={styles.text} fontWeight={700}>
        training cutoff
      </text>

      {/* Time axis */}
      <path d="M20,130 H704" className={styles.line} markerEnd="url(#m09-lk)" />
      <text x="704" y="120" textAnchor="end" className={styles.text} style={mutedFill}>
        time
      </text>

      {/* The backtest window sits inside the training data */}
      <rect x="190" y="150" width="270" height="62" rx="8" className={styles.box} />
      <rect x="198" y="160" width="6" height="42" className={styles.accent} />
      <text x="214" y="176" className={styles.title}>
        Backtest window
      </text>
      <text x="214" y="197" className={styles.text} style={mutedFill}>
        outcomes already in the weights
      </text>

      {/* The only clean test is after the cutoff */}
      <rect x="512" y="150" width="190" height="62" rx="8" className={styles.boxSoft} />
      <text x="526" y="176" className={styles.title}>
        Clean test window
      </text>
      <text x="526" y="197" className={styles.text} style={mutedFill}>
        after the cutoff; short
      </text>
    </svg>
  );
}

/** Lessons 5 and 8: the module's map: largely solved, partly solved and open, and who is responsible in each. */
export function SolvedSpectrum() {
  const cols = [
    {
      t: "Largely solved",
      items: ["Extraction from documents", "Summaries", "Search with citations", "Screening, KYC, fraud", "Execution algorithms"],
      who: "People: spot-check",
    },
    {
      t: "Partly solved",
      items: ["Financial models", "Memo drafts", "Due-diligence review", "Comps selection"],
      who: "People: verify",
    },
    {
      t: "Open",
      items: ["Return forecasting", "Calibrated uncertainty", "Long-horizon reasoning", "Judgment and accountability"],
      who: "People: decide",
    },
  ];
  const w = 220;
  const gap = 15;
  return (
    <svg viewBox="0 0 720 310" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m09-sp" />
      </defs>
      {cols.map((c, i) => {
        const x = 10 + i * (w + gap);
        const cx = x + w / 2;
        return (
          <g key={c.t}>
            <rect x={x} y="14" width={w} height="236" rx="10" className={i === 2 ? styles.box : styles.boxSoft} />
            <rect x={x + 16} y="24" width={w - 32} height="4" className={styles.accent} />
            <text x={cx} y="50" textAnchor="middle" className={styles.title}>
              {c.t}
            </text>
            {c.items.map((item, j) => (
              <text key={item} x={cx} y={82 + j * 26} textAnchor="middle" className={styles.text}>
                {item}
              </text>
            ))}
            <path d={`M${x + 16},212 H${x + w - 16}`} stroke="var(--rule)" strokeWidth="1" />
            <text x={cx} y="236" textAnchor="middle" className={styles.text} fontWeight={700}>
              {c.who}
            </text>
          </g>
        );
      })}
      <path d="M20,272 H704" className={styles.line} markerEnd="url(#m09-sp)" />
      <text x="20" y="298" className={styles.text} style={mutedFill}>
        answers can be checked today
      </text>
      <text x="700" y="298" textAnchor="end" className={styles.text} style={mutedFill}>
        ground truth arrives years later, if ever
      </text>
    </svg>
  );
}

export const figures = { DataLandscapeMap, SameYearThreeFilings, AIEraTimeline, RagPipeline, LookAheadLeak, SolvedSpectrum };
