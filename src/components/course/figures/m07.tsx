// Diagrams for Module 7's lessons. Export each as a named component and add it to `figures`
// below; lessons then place it inside <Figure caption="…" alt="…"> by name. Draw with SVG using the
// site's tokens (var(--navy), var(--amber), var(--paper), var(--raised), var(--muted), var(--rule))
// and the classes in Diagram.module.css (see m01.tsx). Server components only: no state, no effects.
//
// Every number in these diagrams is hypothetical and matches the worked examples in the lessons
// (03-option-pricing.mdx, 04-swaps.mdx and 05-uses-and-2008.mdx). If a lesson's numbers change,
// change them here too.

import styles from "./Diagram.module.css";

function Arrow({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" className={styles.arrowHead} />
    </marker>
  );
}

// Secondary labels: the muted color at the body size (13 px), so no diagram text is smaller than 13 px.
const muted = { fill: "var(--muted)" };

/**
 * Lesson 3: a one-step binomial tree. The stock goes from 100 to 120 or 80; a call struck at 100 pays
 * 20 or 0. Half a share plus a loan of 38.10 at 5% replicates the call, so it costs 11.90.
 */
export function OneStepTree() {
  return (
    <svg viewBox="0 0 720 360" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m07-tree" />
      </defs>
      {/* Today */}
      <rect x="20" y="105" width="200" height="112" rx="10" className={styles.box} />
      <text x="120" y="133" textAnchor="middle" className={styles.title}>
        Today
      </text>
      <text x="120" y="158" textAnchor="middle" className={styles.text}>
        Stock $100
      </text>
      <text x="120" y="180" textAnchor="middle" className={styles.text}>
        Call (strike $100): ?
      </text>
      <text x="120" y="202" textAnchor="middle" className={styles.text} style={muted}>
        interest 5% per period
      </text>

      {/* Up and down states */}
      <rect x="480" y="20" width="220" height="90" rx="10" className={styles.box} />
      <text x="590" y="47" textAnchor="middle" className={styles.title}>
        Up: stock × 1.2
      </text>
      <text x="590" y="72" textAnchor="middle" className={styles.text}>
        Stock $120
      </text>
      <text x="590" y="94" textAnchor="middle" className={styles.text}>
        Call pays $20
      </text>

      <rect x="480" y="212" width="220" height="90" rx="10" className={styles.box} />
      <text x="590" y="239" textAnchor="middle" className={styles.title}>
        Down: stock × 0.8
      </text>
      <text x="590" y="264" textAnchor="middle" className={styles.text}>
        Stock $80
      </text>
      <text x="590" y="286" textAnchor="middle" className={styles.text}>
        Call pays $0
      </text>

      {/* Branches, labeled with the risk-neutral probabilities */}
      <path d="M220,140 L476,66" className={styles.line} markerEnd="url(#m07-tree)" />
      <path d="M220,182 L476,256" className={styles.line} markerEnd="url(#m07-tree)" />
      <text x="330" y="90" textAnchor="middle" className={styles.text}>
        q = 0.625
      </text>
      <text x="330" y="248" textAnchor="middle" className={styles.text}>
        1 − q = 0.375
      </text>

      {/* The replicating portfolio */}
      <text x="360" y="332" textAnchor="middle" className={styles.text} fontWeight={700}>
        Replicate: hold 0.5 shares, borrow $38.10. Cost today: $50 − $38.10 = $11.90
      </text>
      <text x="360" y="352" textAnchor="middle" className={styles.text} style={muted}>
        Pays $60 − $40 = $20 if up, $40 − $40 = $0 if down: the same as the call
      </text>
    </svg>
  );
}

/**
 * Lesson 4: a company with fixed-rate bonds enters a receive-fixed swap. It keeps paying its
 * bondholders 5.00% and, net, pays SOFR plus 0.51 percentage points.
 */
export function SwapFlows() {
  return (
    <svg viewBox="0 36 720 196" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m07-swap" />
      </defs>
      <rect x="10" y="50" width="170" height="90" rx="10" className={styles.box} />
      <text x="95" y="86" textAnchor="middle" className={styles.title}>
        Bondholders
      </text>
      <text x="95" y="110" textAnchor="middle" className={styles.text} style={muted}>
        own fixed-rate bonds
      </text>

      <rect x="275" y="50" width="170" height="90" rx="10" className={styles.box} />
      <rect x="287" y="62" width="146" height="4" className={styles.accent} />
      <text x="360" y="92" textAnchor="middle" className={styles.title}>
        Company
      </text>
      <text x="360" y="116" textAnchor="middle" className={styles.text} style={muted}>
        issued the bonds
      </text>

      <rect x="540" y="50" width="170" height="90" rx="10" className={styles.box} />
      <text x="625" y="86" textAnchor="middle" className={styles.title}>
        Swap dealer
      </text>
      <text x="625" y="110" textAnchor="middle" className={styles.text} style={muted}>
        the counterparty
      </text>

      {/* Coupons to bondholders */}
      <path d="M275,95 H184" className={styles.line} markerEnd="url(#m07-swap)" />
      <text x="227" y="85" textAnchor="middle" className={styles.text}>
        5.00% fixed
      </text>

      {/* The swap: fixed in, floating out */}
      <path d="M540,78 H449" className={styles.line} markerEnd="url(#m07-swap)" />
      <text x="492" y="68" textAnchor="middle" className={styles.text}>
        4.49% fixed
      </text>
      <path d="M445,114 H536" className={styles.line} markerEnd="url(#m07-swap)" />
      <text x="492" y="132" textAnchor="middle" className={styles.text}>
        SOFR
      </text>

      <text x="360" y="186" textAnchor="middle" className={styles.text} fontWeight={700}>
        Net cost to the company: 5.00% − 4.49% + SOFR = SOFR + 0.51 points
      </text>
      <text x="360" y="210" textAnchor="middle" className={styles.text} style={muted}>
        The bonds don&apos;t change. Only net payments move; the notional is never exchanged.
      </text>
    </svg>
  );
}

/** Lesson 4: a credit default swap. Premiums one way; a payment of (1 − R) × notional the other, only on default. */
export function CdsFlows() {
  return (
    <svg viewBox="0 34 720 214" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m07-cds" />
      </defs>
      <rect x="10" y="40" width="200" height="90" rx="10" className={styles.box} />
      <text x="110" y="78" textAnchor="middle" className={styles.title}>
        Protection buyer
      </text>
      <text x="110" y="102" textAnchor="middle" className={styles.text} style={muted}>
        pays to be insured
      </text>

      <rect x="510" y="40" width="200" height="90" rx="10" className={styles.box} />
      <text x="610" y="78" textAnchor="middle" className={styles.title}>
        Protection seller
      </text>
      <text x="610" y="102" textAnchor="middle" className={styles.text} style={muted}>
        a dealer, fund or insurer
      </text>

      {/* Premium leg */}
      <path d="M210,72 H506" className={styles.line} markerEnd="url(#m07-cds)" />
      <text x="360" y="62" textAnchor="middle" className={styles.text}>
        premium: spread × notional, quarterly
      </text>
      {/* Protection leg */}
      <path d="M510,104 H214" className={styles.line} markerEnd="url(#m07-cds)" />
      <text x="360" y="124" textAnchor="middle" className={styles.text}>
        payout: (1 − R) × notional, on default
      </text>

      {/* The reference entity is not a party to the contract */}
      <rect x="260" y="172" width="200" height="66" rx="10" className={styles.boxSoft} />
      <text x="360" y="198" textAnchor="middle" className={styles.title}>
        Reference entity
      </text>
      <text x="360" y="222" textAnchor="middle" className={styles.text} style={muted}>
        the borrower insured
      </text>
      <path d="M256,205 H110 V134" className={styles.lineSoft} />
      <text x="183" y="197" textAnchor="middle" className={styles.text}>
        may hold its bonds
      </text>
      <path d="M464,205 H610 V136" className={styles.lineSoft} markerEnd="url(#m07-cds)" />
      <text x="537" y="197" textAnchor="middle" className={styles.text}>
        credit event
      </text>
    </svg>
  );
}

/**
 * Lesson 5: tranching. A pool's cash pays the senior tranche first; its losses hit the equity
 * tranche first. Illustrative sizes: equity 5, mezzanine 10, senior 85 per 100 of loans.
 */
export function TrancheWaterfall() {
  const tranches = [
    { y: 20, h: 150, title: "Senior tranche ($85)", line: "hit only if losses exceed 15%", note: "paid first, rated highest", cls: styles.box },
    // Heights follow the order of the sizes, not their scale, so the small tranches have room for text.
    { y: 176, h: 80, title: "Mezzanine ($10)", line: "absorbs losses from 5% to 15%", note: null, cls: styles.boxSoft },
    { y: 262, h: 60, title: "Equity ($5)", line: "absorbs the first 5% of losses", note: null, cls: styles.boxSoft },
  ];
  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m07-tr" />
      </defs>
      {/* The pool */}
      <rect x="10" y="95" width="190" height="150" rx="10" className={styles.box} />
      <text x="105" y="126" textAnchor="middle" className={styles.title}>
        Pool of loans
      </text>
      <text x="105" y="152" textAnchor="middle" className={styles.text}>
        $100 of mortgages
      </text>
      <text x="105" y="186" textAnchor="middle" className={styles.text} style={muted}>
        borrowers pay
      </text>
      <text x="105" y="204" textAnchor="middle" className={styles.text} style={muted}>
        interest and principal
      </text>
      <path d="M200,130 H326" className={styles.line} markerEnd="url(#m07-tr)" />
      <text x="263" y="120" textAnchor="middle" className={styles.text}>
        cash
      </text>

      {/* The tranches */}
      {tranches.map((t) => (
        <g key={t.title}>
          <rect x="330" y={t.y} width="250" height={t.h} rx="8" className={t.cls} />
          <text x="455" y={t.y + (t.note ? t.h / 2 - 14 : 28)} textAnchor="middle" className={styles.title}>
            {t.title}
          </text>
          <text x="455" y={t.y + (t.note ? t.h / 2 + 10 : 50)} textAnchor="middle" className={styles.text}>
            {t.line}
          </text>
          {t.note && (
            <text x="455" y={t.y + t.h / 2 + 32} textAnchor="middle" className={styles.text} style={muted}>
              {t.note}
            </text>
          )}
        </g>
      ))}
      <rect x="336" y="268" width="6" height="48" className={styles.accent} />

      {/* Directions: cash top-down, losses bottom-up */}
      <path d="M600,30 V150" className={styles.line} markerEnd="url(#m07-tr)" />
      <text x="612" y="62" className={styles.text}>
        Cash pays
      </text>
      <text x="612" y="80" className={styles.text}>
        from the
      </text>
      <text x="612" y="98" className={styles.text}>
        top down
      </text>
      <path d="M600,316 V196" className={styles.line} markerEnd="url(#m07-tr)" />
      <text x="612" y="250" className={styles.text}>
        Losses hit
      </text>
      <text x="612" y="268" className={styles.text}>
        from the
      </text>
      <text x="612" y="286" className={styles.text}>
        bottom up
      </text>
    </svg>
  );
}

export const figures = { OneStepTree, SwapFlows, CdsFlows, TrancheWaterfall };
