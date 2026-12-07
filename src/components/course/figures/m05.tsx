// Diagrams for Module 5's lessons. Export each as a named component and add it to `figures`
// below; lessons then place it inside <Figure caption="…" alt="…"> by name. Draw with SVG using the
// site's tokens (var(--navy), var(--amber), var(--paper), var(--raised), var(--muted), var(--rule))
// and the classes in Diagram.module.css (see m01.tsx). Server components only: no state, no effects.

import styles from "./Diagram.module.css";

// Illustrative monthly excess returns (market, stock) in percent: 48 simulated months, generated with
// a true beta of 1.2 and idiosyncratic noise. Not real data: no VERIFY needed.
const POINTS: [number, number][] = [
  [0.8, 5.6], [-5.7, -13.6], [6.2, 13.6], [6.9, 3.5], [4.0, 0.8], [0.1, 3.9], [-4.6, -1.3], [7.2, 5.7],
  [2.3, 3.5], [2.3, -5.4], [2.0, 1.3], [2.1, -1.3], [0.0, -4.2], [5.4, 8.4], [-5.1, -4.0], [0.6, -8.0],
  [-5.4, -6.1], [-0.8, -5.4], [2.1, -1.1], [4.1, 7.7], [-4.9, -5.6], [2.1, 12.6], [-6.0, -0.6], [2.9, 8.8],
  [4.0, 6.0], [0.7, -3.7], [0.1, -2.8], [3.7, 8.2], [0.4, -4.0], [-5.1, -2.8], [4.1, 7.1], [-2.3, 1.3],
  [2.3, 3.1], [2.4, 11.7], [2.8, 5.9], [-2.7, -2.1], [5.6, 14.1], [-3.3, -2.0], [-3.9, -6.4], [-6.8, -7.6],
  [5.7, 9.5], [8.1, 8.8], [1.3, 6.0], [-1.8, -6.5], [3.6, 8.8], [-1.5, -0.2], [2.5, 9.0], [5.0, 0.5],
];

/** Least-squares fit of y on x: slope, intercept and R². */
function fit(points: [number, number][]) {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p[0], 0) / n;
  const my = points.reduce((s, p) => s + p[1], 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (const [x, y] of points) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
  }
  const beta = sxy / sxx;
  return { beta, alpha: my - beta * mx, r2: (sxy * sxy) / (sxx * syy) };
}

/** A stock's monthly excess returns against the market's, with the regression line: beta is the slope, alpha the intercept. */
export function CharacteristicLine() {
  const { beta, alpha, r2 } = fit(POINTS);
  // Plot area: x from -10% to 10% maps to 70..450 px; y from -16% to 16% maps to 340..20 px.
  const px = (x: number) => 260 + x * 19;
  const py = (y: number) => 180 - y * 10;
  const xTicks = [-10, -5, 0, 5, 10];
  const yTicks = [-15, -10, -5, 0, 5, 10, 15];
  const resid: [number, number] = [2.1, 12.6];
  const pct = (v: number) => (v < 0 ? `−${Math.abs(v)}%` : `${v}%`);
  return (
    <svg viewBox="0 0 720 400" className={styles.svg} aria-hidden="true">
      {/* Frame and zero lines */}
      <rect x="70" y="20" width="380" height="320" fill="none" stroke="var(--rule)" strokeWidth="1" />
      <line x1={px(0)} x2={px(0)} y1="20" y2="340" stroke="var(--rule)" strokeWidth="1.5" />
      <line x1="70" x2="450" y1={py(0)} y2={py(0)} stroke="var(--rule)" strokeWidth="1.5" />
      {xTicks.map((t) => (
        <text key={`x${t}`} x={px(t)} y="360" textAnchor="middle" className={styles.text}>
          {pct(t)}
        </text>
      ))}
      {yTicks.map((t) => (
        <text key={`y${t}`} x="62" y={py(t) + 4} textAnchor="end" className={styles.text}>
          {pct(t)}
        </text>
      ))}
      <text x="260" y="390" textAnchor="middle" className={styles.text} fontWeight={700}>
        Market excess return, per month
      </text>
      <text x="16" y="180" textAnchor="middle" className={styles.text} fontWeight={700} transform="rotate(-90 16 180)">
        Stock excess return, per month
      </text>

      {/* The months */}
      {POINTS.map(([x, y], i) => (
        <circle key={i} cx={px(x)} cy={py(y)} r="3.5" fill="var(--navy)" fillOpacity="0.5" />
      ))}

      {/* Residual for one month */}
      <line x1={px(resid[0])} x2={px(resid[0])} y1={py(resid[1])} y2={py(alpha + beta * resid[0])} className={styles.lineSoft} />

      {/* Regression line and intercept */}
      <line x1={px(-10)} y1={py(alpha - 10 * beta)} x2={px(10)} y2={py(alpha + 10 * beta)} stroke="var(--amber)" strokeWidth="2.5" />
      <circle cx={px(0)} cy={py(alpha)} r="5.5" fill="var(--amber)" stroke="var(--raised)" strokeWidth="2" />

      {/* Key */}
      <circle cx="486" cy="52" r="4" fill="var(--navy)" fillOpacity="0.5" />
      <text x="500" y="57" className={styles.text}>
        Each dot is one month
      </text>

      <line x1="478" x2="494" y1="100" y2="100" stroke="var(--amber)" strokeWidth="2.5" />
      <text x="500" y="105" className={styles.text} fontWeight={700}>
        Regression line
      </text>
      <text x="500" y="125" className={styles.text}>
        Slope = beta, here {beta.toFixed(2)}
      </text>

      <circle cx="486" cy="168" r="5" fill="var(--amber)" />
      <text x="500" y="173" className={styles.text} fontWeight={700}>
        Intercept = alpha
      </text>
      <text x="500" y="193" className={styles.text}>
        here {alpha.toFixed(2)}% a month
      </text>

      <line x1="486" x2="486" y1="226" y2="254" className={styles.lineSoft} />
      <text x="500" y="236" className={styles.text} fontWeight={700}>
        Gap to the line = residual
      </text>
      <text x="500" y="256" className={styles.text}>
        the idiosyncratic part
      </text>

      <text x="478" y="300" className={styles.text}>
        R² = {r2.toFixed(2)}: the market explains
      </text>
      <text x="478" y="320" className={styles.text}>
        that share of the variance
      </text>
    </svg>
  );
}

/** The three forms of the efficient market hypothesis as nested information sets. */
export function EfficiencyLevels() {
  const levels = [
    {
      x: 10, y: 10, w: 700, h: 310, cls: styles.boxSoft, title: "Strong form", rules: "Rules out: insider profits",
      lines: ["All information, public and private, is in the price:", "not even insiders earn excess returns"],
    },
    {
      x: 34, y: 96, w: 652, h: 210, cls: styles.boxSoft, title: "Semi-strong form", rules: "Rules out: fundamental analysis",
      lines: ["All public information is in the price: filings,", "news and analysts' reports earn no excess return"],
    },
    {
      x: 58, y: 182, w: 604, h: 108, cls: styles.box, title: "Weak form", rules: "Rules out: technical analysis",
      lines: ["Past prices and trading volume are in the price:", "chart patterns and trend rules earn no excess return"],
    },
  ];
  return (
    <svg viewBox="0 0 720 330" className={styles.svg} aria-hidden="true">
      {levels.map((l) => (
        <g key={l.title}>
          <rect x={l.x} y={l.y} width={l.w} height={l.h} rx="10" className={l.cls} />
          <rect x={l.x + 14} y={l.y + 14} width="6" height="22" className={styles.accent} />
          <text x={l.x + 28} y={l.y + 31} className={styles.title}>
            {l.title}
          </text>
          <text x={l.x + l.w - 18} y={l.y + 31} textAnchor="end" className={styles.text} style={{ fill: "var(--navy)" }} fontWeight={700}>
            {l.rules}
          </text>
          {l.lines.map((t, i) => (
            <text key={t} x={l.x + 28} y={l.y + 54 + i * 18} className={styles.text}>
              {t}
            </text>
          ))}
        </g>
      ))}
    </svg>
  );
}

export const figures = { CharacteristicLine, EfficiencyLevels };
