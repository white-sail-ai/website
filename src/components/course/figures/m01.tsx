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

// Secondary text in the newer diagrams: 13 px (the .text size) in the muted color, so it stays legible.
const mutedFill = { fill: "var(--muted)" };

/** Lesson 2: the players as savers, intermediaries and users, with the central bank behind the banks. */
export function PlayersMap() {
  const savers = ["Households", "Cash-rich companies", "Sovereign wealth funds", "Endowments", "Family offices"];
  const users = ["Companies", "Homebuyers", "Governments", "Startups"];
  const middle = [
    { t: "Asset managers", d: "fund shares in, securities out" },
    { t: "Insurers and pension funds", d: "sell promises, buy assets" },
    { t: "Banks", d: "deposits in, loans out" },
  ];
  return (
    <svg viewBox="0 0 720 400" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m01-pm" />
      </defs>
      {/* Direct finance across the top */}
      <path d="M100,80 V40 H620 V76" className={styles.line} markerEnd="url(#m01-pm)" />
      <text x="360" y="30" textAnchor="middle" className={styles.text} fontWeight={700}>
        Markets: savers buy stocks and bonds directly
      </text>

      {/* Savers */}
      <rect x="10" y="80" width="180" height="220" rx="10" className={styles.box} />
      <text x="100" y="108" textAnchor="middle" className={styles.title}>
        Savers
      </text>
      <text x="100" y="128" textAnchor="middle" className={styles.text} style={mutedFill}>
        have money now
      </text>
      {savers.map((s, i) => (
        <text key={s} x="100" y={160 + i * 26} textAnchor="middle" className={styles.text}>
          {s}
        </text>
      ))}

      {/* Users */}
      <rect x="530" y="80" width="180" height="220" rx="10" className={styles.box} />
      <text x="620" y="108" textAnchor="middle" className={styles.title}>
        Users
      </text>
      <text x="620" y="128" textAnchor="middle" className={styles.text} style={mutedFill}>
        need money now
      </text>
      {users.map((u, i) => (
        <text key={u} x="620" y={160 + i * 26} textAnchor="middle" className={styles.text}>
          {u}
        </text>
      ))}

      {/* Intermediaries */}
      {middle.map((m, i) => {
        const y = 80 + i * 80;
        return (
          <g key={m.t}>
            <rect x="240" y={y} width="240" height="60" rx="8" className={styles.boxSoft} />
            <rect x="245" y={y + 12} width="5" height="36" className={styles.accent} />
            <text x="365" y={y + 25} textAnchor="middle" className={styles.title}>
              {m.t}
            </text>
            <text x="365" y={y + 45} textAnchor="middle" className={styles.text} style={mutedFill}>
              {m.d}
            </text>
            <path d={`M190,${y + 30} H236`} className={styles.line} markerEnd="url(#m01-pm)" />
            <path d={`M480,${y + 30} H526`} className={styles.line} markerEnd="url(#m01-pm)" />
          </g>
        );
      })}

      {/* The central bank stands behind the banks */}
      <rect x="240" y="335" width="240" height="55" rx="8" className={styles.box} />
      <text x="360" y="358" textAnchor="middle" className={styles.title}>
        Central bank
      </text>
      <text x="360" y="378" textAnchor="middle" className={styles.text} style={mutedFill}>
        sets rates, backstops banks
      </text>
      <path d="M360,334 V304" className={styles.lineSoft} markerEnd="url(#m01-pm)" />
    </svg>
  );
}

/** Lesson 3: one dollar from a pension contribution to a startup's payroll, and the cut at each hop. */
export function DollarChain() {
  // Illustrative fee terms ("2 and 20"), not any specific fund's.
  const hops = [
    { t: ["Engineer's", "paycheck"], cut: ["saves part for", "retirement"] },
    { t: ["Pension fund", "(LP)"], cut: ["staff and", "adviser costs"] },
    { t: ["Venture fund", "(GP)"], cut: ["2% a year, plus", "20% of profit"] },
    { t: ["Startup"], cut: ["spends it on", "people, compute"] },
    { t: ["Payroll"], cut: ["pays another", "engineer"] },
  ];
  const w = 124;
  const gap = 23;
  const x0 = 4;
  return (
    <svg viewBox="0 0 720 215" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m01-dc" />
      </defs>
      {hops.map((h, i) => {
        const x = x0 + i * (w + gap);
        const cx = x + w / 2;
        return (
          <g key={h.t.join(" ")}>
            <rect x={x} y="20" width={w} height="100" rx="8" className={styles.box} />
            {h.t.map((line, j) => (
              <text key={line} x={cx} y={(h.t.length === 1 ? 52 : 44) + j * 18} textAnchor="middle" className={styles.title}>
                {line}
              </text>
            ))}
            {h.cut.map((line, j) => (
              <text key={line} x={cx} y={90 + j * 16} textAnchor="middle" className={styles.text} style={mutedFill}>
                {line}
              </text>
            ))}
            {i < hops.length - 1 && <path d={`M${x + w},62 H${x + w + gap - 3}`} className={styles.line} markerEnd="url(#m01-dc)" />}
          </g>
        );
      })}
      {/* The return path, years later */}
      <path d="M507,120 V160 H213 V124" className={styles.lineSoft} markerEnd="url(#m01-dc)" />
      <text x="360" y="182" textAnchor="middle" className={styles.text} fontWeight={700}>
        Years later: exit proceeds flow back, minus carry
      </text>
      <text x="360" y="202" textAnchor="middle" className={styles.text} style={mutedFill}>
        or nothing comes back, if the startup fails
      </text>
    </svg>
  );
}

/** Lesson 4: a new bond issue. Bonds flow right, cash flows left; the issuer pays the bank and the rating agency. */
export function BondDeal() {
  return (
    <svg viewBox="0 0 720 340" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m01-bd" />
      </defs>
      {/* Rating agency, paid by the issuer, read by investors */}
      <rect x="275" y="20" width="170" height="60" rx="8" className={styles.boxSoft} />
      <text x="360" y="45" textAnchor="middle" className={styles.title}>
        Rating agency
      </text>
      <text x="360" y="65" textAnchor="middle" className={styles.text} style={mutedFill}>
        grades the credit
      </text>
      <path d="M95,130 V50 H271" className={styles.lineSoft} markerEnd="url(#m01-bd)" />
      <text x="183" y="42" textAnchor="middle" className={styles.text}>
        rating fee
      </text>
      <path d="M445,50 H625 V126" className={styles.lineSoft} markerEnd="url(#m01-bd)" />
      <text x="535" y="42" textAnchor="middle" className={styles.text}>
        published rating
      </text>

      {/* Issuer, underwriters, investors */}
      <rect x="10" y="130" width="170" height="80" rx="8" className={styles.box} />
      <text x="95" y="160" textAnchor="middle" className={styles.title}>
        Apple (issuer)
      </text>
      <text x="95" y="182" textAnchor="middle" className={styles.text} style={mutedFill}>
        sells new bonds
      </text>

      <rect x="275" y="130" width="170" height="80" rx="8" className={styles.box} />
      <text x="360" y="156" textAnchor="middle" className={styles.title}>
        Underwriters
      </text>
      <text x="360" y="176" textAnchor="middle" className={styles.text} style={mutedFill}>
        a syndicate of banks
      </text>
      <text x="360" y="194" textAnchor="middle" className={styles.text} style={mutedFill}>
        earns the gross spread
      </text>

      <rect x="540" y="130" width="170" height="80" rx="8" className={styles.box} />
      <text x="625" y="156" textAnchor="middle" className={styles.title}>
        Buy side
      </text>
      <text x="625" y="176" textAnchor="middle" className={styles.text} style={mutedFill}>
        bond funds, insurers,
      </text>
      <text x="625" y="194" textAnchor="middle" className={styles.text} style={mutedFill}>
        pension funds
      </text>

      {/* Bonds go right (solid); cash comes back left (dashed) */}
      <path d="M180,152 H271" className={styles.line} markerEnd="url(#m01-bd)" />
      <text x="227" y="144" textAnchor="middle" className={styles.text}>
        new bonds
      </text>
      <path d="M445,152 H536" className={styles.line} markerEnd="url(#m01-bd)" />
      <text x="492" y="144" textAnchor="middle" className={styles.text}>
        bonds
      </text>
      <path d="M540,190 H449" className={styles.lineSoft} markerEnd="url(#m01-bd)" />
      <text x="492" y="208" textAnchor="middle" className={styles.text}>
        cash
      </text>
      <path d="M275,190 H184" className={styles.lineSoft} markerEnd="url(#m01-bd)" />
      <text x="227" y="208" textAnchor="middle" className={styles.text}>
        net cash
      </text>
      <text x="245" y="250" textAnchor="middle" className={styles.text} fontWeight={700}>
        Primary market: Apple receives the cash
      </text>

      {/* Later trades between investors */}
      <path d="M625,214 V246" className={styles.line} markerStart="url(#m01-bd)" markerEnd="url(#m01-bd)" />
      <text x="635" y="234" className={styles.text}>
        resale
      </text>
      <rect x="540" y="250" width="170" height="80" rx="8" className={styles.boxSoft} />
      <text x="625" y="276" textAnchor="middle" className={styles.title}>
        Secondary market
      </text>
      <text x="625" y="296" textAnchor="middle" className={styles.text} style={mutedFill}>
        dealers quote bid, ask
      </text>
      <text x="625" y="314" textAnchor="middle" className={styles.text} style={mutedFill}>
        Apple receives nothing
      </text>
    </svg>
  );
}

/** Lesson 5: the four stages after a trade is agreed. */
export function TradeLifecycle() {
  const stages = [
    { t: "1. Execute", d: ["exchange or dealer", "matches the trade"], when: "seconds" },
    { t: "2. Clear", d: ["CCP novates, nets", "and takes margin"], when: "same day" },
    // VERIFY: US stocks and most bonds settle one business day after the trade (T+1) since May 2024.
    { t: "3. Settle", d: ["cash swaps for", "securities (DvP)"], when: "next business day" },
    { t: "4. Hold", d: ["custodian keeps", "assets, pays income"], when: "until sold" },
  ];
  const w = 146;
  const gap = 40;
  const x0 = 8;
  return (
    <svg viewBox="0 0 720 140" className={styles.svg} aria-hidden="true">
      <defs>
        <Arrow id="m01-tl" />
      </defs>
      {stages.map((s, i) => {
        const x = x0 + i * (w + gap);
        const cx = x + w / 2;
        return (
          <g key={s.t}>
            <rect x={x} y="12" width={w} height="116" rx="8" className={styles.box} />
            <rect x={x + 12} y="20" width={w - 24} height="4" className={styles.accent} />
            <text x={cx} y="42" textAnchor="middle" className={styles.title}>
              {s.t}
            </text>
            {s.d.map((line, j) => (
              <text key={line} x={cx} y={66 + j * 18} textAnchor="middle" className={styles.text}>
                {line}
              </text>
            ))}
            <text x={cx} y="114" textAnchor="middle" className={styles.text} style={mutedFill}>
              {s.when}
            </text>
            {i < stages.length - 1 && <path d={`M${x + w},70 H${x + w + gap - 3}`} className={styles.line} markerEnd="url(#m01-tl)" />}
          </g>
        );
      })}
    </svg>
  );
}

/** Lesson 5: six firms trading bilaterally (15 links) and through a central counterparty (6 links). */
export function BilateralVsCleared() {
  const names = ["A", "B", "C", "D", "E", "F"];
  const r = 105;
  const at = (cx: number, cy: number, i: number) => {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    return { x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) };
  };
  const left = names.map((_, i) => at(180, 150, i));
  const right = names.map((_, i) => at(540, 150, i));
  const link = { fill: "none", stroke: "var(--navy)", strokeOpacity: 0.55, strokeWidth: 1.4 };
  const pairs: [number, number][] = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) pairs.push([i, j]);
  const node = (p: { x: number; y: number }, label: string) => (
    <g key={`${p.x}-${p.y}`}>
      <circle cx={p.x} cy={p.y} r="20" className={styles.box} />
      <text x={p.x} y={p.y + 5} textAnchor="middle" className={styles.title}>
        {label}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 720 330" className={styles.svg} aria-hidden="true">
      {/* Bilateral: every pair linked */}
      {pairs.map(([i, j]) => (
        <line key={`${i}${j}`} x1={left[i].x} y1={left[i].y} x2={left[j].x} y2={left[j].y} style={link} />
      ))}
      {left.map((p, i) => node(p, names[i]))}
      <text x="180" y="300" textAnchor="middle" className={styles.title}>
        Bilateral: 15 links
      </text>
      <text x="180" y="320" textAnchor="middle" className={styles.text} style={mutedFill}>
        each pair is exposed to the other
      </text>

      <path d="M360,20 V280" className={styles.lineSoft} />

      {/* Cleared: every firm linked only to the CCP */}
      {right.map((p) => (
        <line key={`s${p.x}-${p.y}`} x1="540" y1="150" x2={p.x} y2={p.y} style={link} />
      ))}
      <circle cx="540" cy="150" r="36" className={styles.box} />
      <text x="540" y="156" textAnchor="middle" className={styles.title}>
        CCP
      </text>
      {right.map((p, i) => node(p, names[i]))}
      <text x="540" y="300" textAnchor="middle" className={styles.title}>
        Cleared: 6 links
      </text>
      <text x="540" y="320" textAnchor="middle" className={styles.text} style={mutedFill}>
        each firm faces only the CCP
      </text>
    </svg>
  );
}

export const figures = { ThreeProblems, PlayersMap, DollarChain, BondDeal, TradeLifecycle, BilateralVsCleared };
