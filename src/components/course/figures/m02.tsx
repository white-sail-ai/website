// Diagrams for Module 2's lessons. Export each as a named component and add it to `figures`
// below; lessons then place it inside <Figure caption="…" alt="…"> by name. Draw with SVG using the
// site's tokens (var(--navy), var(--amber), var(--paper), var(--raised), var(--muted), var(--rule))
// and the classes in Diagram.module.css (see m01.tsx). Server components only: no state, no effects.
//
// Every number in these diagrams is hypothetical and matches the worked examples in the lessons
// (02-fixed-income.mdx and 06-market-microstructure.mdx).

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

const fmt = (n: number) => n.toLocaleString("en-US");
// Secondary labels: the muted color at the body size (13 px), so no diagram text is smaller than 13 px.
const muted = { fill: "var(--muted)" };

/**
 * A hypothetical default: a business worth 600 pays its claims from the top of the capital structure
 * down. Outline = what each class is owed; amber fill = what it is paid.
 */
export function CapitalStructureWaterfall() {
  const value = 600;
  const claims = [
    { label: "Bankruptcy costs", owed: 40 },
    { label: "Secured loans", owed: 300 },
    { label: "Senior unsecured bonds", owed: 400 },
    { label: "Subordinated notes", owed: 150 },
    { label: "Preferred stock", owed: 50 },
    { label: "Common stock", owed: null },
  ];
  let left = value;
  const rows = claims.map((c) => {
    const paid = c.owed === null ? left : Math.min(left, c.owed);
    left -= paid;
    return { ...c, paid, left };
  });

  const scale = 0.45; // px per unit of value: the largest claim (400) is 180 px wide
  const barX = 210;
  const top = 64;
  const rowH = 42;
  const H = top + rows.length * rowH + 52;

  return (
    <svg viewBox={`0 0 720 ${H}`} className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m02-wf" />
      </defs>
      <text x="16" y="24" className={styles.title}>
        Value of the business in default: {fmt(value)}
      </text>
      <text x="16" y="50" className={styles.text} style={muted}>
        Claim, most senior first
      </text>
      <text x={barX} y="50" className={styles.text} style={muted}>
        Owed (outline) and paid (fill)
      </text>
      <text x="415" y="50" className={styles.text} style={muted}>
        Paid of owed
      </text>
      <text x="655" y="50" textAnchor="middle" className={styles.text} style={muted}>
        Value left
      </text>

      <path d={`M600,${top + 4} V${top + rows.length * rowH - 10}`} className={styles.line} markerEnd="url(#m02-wf)" />

      {rows.map((r, i) => {
        const y = top + i * rowH;
        const owedW = r.owed === null ? 60 : r.owed * scale;
        const paidW = r.paid * scale;
        const pct = r.owed ? Math.round((r.paid / r.owed) * 100) : null;
        return (
          <g key={r.label}>
            <text x="16" y={y + 19} className={styles.text}>
              {r.label}
            </text>
            {r.owed === null ? (
              <rect x={barX} y={y + 4} width={owedW} height="22" rx="3" className={styles.lineSoft} />
            ) : (
              <rect x={barX} y={y + 4} width={owedW} height="22" rx="3" className={styles.box} />
            )}
            {paidW > 0 && <rect x={barX} y={y + 4} width={paidW} height="22" rx="3" className={styles.accent} />}
            <text x="415" y={y + 19} className={styles.text}>
              {r.owed === null ? "Residual: nothing left" : `${fmt(r.paid)} of ${fmt(r.owed)} (${pct}%)`}
            </text>
            <text x="655" y={y + 19} textAnchor="middle" className={styles.text} fontWeight={700}>
              {fmt(r.left)}
            </text>
          </g>
        );
      })}

      {/* Legend */}
      <rect x="16" y={H - 30} width="16" height="14" rx="2" className={styles.accent} />
      <text x="40" y={H - 18} className={styles.text}>
        Paid
      </text>
      <rect x="96" y={H - 30} width="16" height="14" rx="2" className={styles.box} />
      <text x="120" y={H - 18} className={styles.text}>
        Owed but not paid
      </text>
      <text x="300" y={H - 18} className={styles.text} style={muted}>
        Hypothetical figures, in millions of dollars
      </text>
    </svg>
  );
}

/**
 * A hypothetical limit order book for a stock trading near $100, with the part of the ask side that a
 * 6,000-share market buy consumes shaded amber.
 */
export function OrderBookLadder() {
  const asks = [
    { price: "100.12", size: 5000 },
    { price: "100.08", size: 3000 },
    { price: "100.05", size: 2000 },
    { price: "100.03", size: 1000 },
    { price: "100.02", size: 500 },
  ];
  const bids = [
    { price: "100.00", size: 800 },
    { price: "99.99", size: 1200 },
    { price: "99.97", size: 2000 },
    { price: "99.94", size: 3000 },
    { price: "99.90", size: 5000 },
  ];
  // Fill a market buy of 6,000 from the best (lowest) ask upward.
  let remaining = 6000;
  const filled = new Map<string, number>();
  for (const a of [...asks].reverse()) {
    const take = Math.min(remaining, a.size);
    filled.set(a.price, take);
    remaining -= take;
  }

  const k = 0.04; // px per share: 5,000 shares = 200 px
  const rowH = 26;
  const askTop = 44;
  const gapTop = askTop + asks.length * rowH;
  const bidTop = gapTop + 30;
  const H = bidTop + bids.length * rowH + 50;
  const priceX = 320;
  const priceW = 80;
  const askX = priceX + priceW + 10; // 410
  const bidEnd = priceX - 10; // 310

  return (
    <svg viewBox={`0 0 720 ${H}`} className={styles.svg} aria-hidden="true">
      <text x="210" y="26" textAnchor="middle" className={styles.title}>
        Bids: buy orders
      </text>
      <text x={priceX + priceW / 2} y="26" textAnchor="middle" className={styles.title}>
        Price
      </text>
      <text x="510" y="26" textAnchor="middle" className={styles.title}>
        Asks: sell orders
      </text>

      {asks.map((a, i) => {
        const y = askTop + i * rowH;
        const w = a.size * k;
        const f = (filled.get(a.price) ?? 0) * k;
        const best = i === asks.length - 1;
        return (
          <g key={a.price}>
            <rect x={priceX} y={y} width={priceW} height={rowH - 4} rx="3" className={styles.boxSoft} />
            <text x={priceX + priceW / 2} y={y + 16} textAnchor="middle" className={styles.text} fontWeight={best ? 700 : 400}>
              {a.price}
            </text>
            <rect x={askX} y={y} width={w} height={rowH - 4} rx="3" className={styles.boxSoft} />
            {f > 0 && <rect x={askX} y={y} width={f} height={rowH - 4} rx="3" className={styles.accent} />}
            <text x={askX + w + 8} y={y + 16} className={styles.text}>
              {fmt(a.size)}
            </text>
          </g>
        );
      })}

      <text x={priceX + priceW / 2} y={gapTop + 19} textAnchor="middle" className={styles.text} fontWeight={700}>
        Spread 0.02, midpoint 100.01
      </text>

      {bids.map((b, i) => {
        const y = bidTop + i * rowH;
        const w = b.size * k;
        const best = i === 0;
        return (
          <g key={b.price}>
            <rect x={priceX} y={y} width={priceW} height={rowH - 4} rx="3" className={styles.boxSoft} />
            <text x={priceX + priceW / 2} y={y + 16} textAnchor="middle" className={styles.text} fontWeight={best ? 700 : 400}>
              {b.price}
            </text>
            <rect x={bidEnd - w} y={y} width={w} height={rowH - 4} rx="3" className={styles.boxSoft} />
            <text x={bidEnd - w - 8} y={y + 16} textAnchor="end" className={styles.text}>
              {fmt(b.size)}
            </text>
          </g>
        );
      })}

      {/* Legend */}
      <rect x="40" y={H - 28} width="16" height="14" rx="2" className={styles.accent} />
      <text x="64" y={H - 16} className={styles.text}>
        Taken by a market buy of 6,000 shares
      </text>
      <rect x="400" y={H - 28} width="16" height="14" rx="2" className={styles.boxSoft} />
      <text x="424" y={H - 16} className={styles.text}>
        Resting limit orders, in shares
      </text>
    </svg>
  );
}

export const figures = { CapitalStructureWaterfall, OrderBookLadder };
