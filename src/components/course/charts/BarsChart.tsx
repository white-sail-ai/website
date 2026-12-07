"use client";

import { useId, useState } from "react";
import { formatNumber, type Fmt } from "@/lib/course/format";
import { linear, nice, SERIES, SINGLE, ticks } from "./scale";
import { useChartWidth } from "./useChartWidth";
import styles from "./Chart.module.css";

export type Bar = { label: string; value: number | null; group?: string };

export type BarsChartProps = {
  alt: string;
  caption?: string;
  bars: Bar[];
  fmt?: Fmt;
  digits?: number;
  /** Axis label for the values. */
  valueLabel?: string;
  /** Bars run left to right (good for long labels); columns otherwise. */
  horizontal?: boolean;
};


/**
 * Bars from a single baseline, 4px rounded at the data end, value at the tip, a tooltip on hover and
 * the numbers as a table underneath. Bars in a named `group` take the categorical colors, with a
 * legend; otherwise one series in navy.
 */
export function BarsChart({ alt, caption, bars, fmt = "num", digits, valueLabel, horizontal }: BarsChartProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const groups = [...new Set(bars.map((b) => b.group).filter(Boolean))] as string[];
  const color = (b: Bar) => (groups.length > 1 ? SERIES[groups.indexOf(b.group!) % SERIES.length] : SINGLE);
  const values = bars.map((b) => b.value ?? 0);
  const [lo, hi] = nice(Math.min(0, ...values), Math.max(0, ...values));
  const show = (v: number | null) => (v === null ? "[pending]" : formatNumber(v, fmt, "", digits));
  const longest = Math.max(...bars.map((b) => b.label.length));
  // Laid out at the container's width, so text keeps its size on a phone.
  const [wrapRef, W] = useChartWidth();
  const narrow = W < 520;
  const horiz = horizontal ?? (bars.length > 6 || longest > 12 || (narrow && bars.length > 3));
  // On a narrow screen a long label goes above its bar instead of beside it.
  const above = horiz && narrow && 18 + longest * 7.4 > W * 0.4;

  let chart;
  if (horiz) {
    const left = above ? 4 : Math.min(220, 18 + longest * 7.4);
    const right = narrow ? 72 : 90;
    const row = above ? 52 : 34;
    const top = above ? 18 : 0;
    // The value axis's title, when there is one, goes below the tick labels with room for descenders.
    const foot = valueLabel ? 20 : 0;
    const H = bars.length * row + 44 + foot;
    const s = linear([lo, hi], [left, W - right]);
    chart = (
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={alt} onPointerLeave={() => setHover(null)}>
        {ticks(lo, hi, 5).map((v) => (
          <g key={v}>
            <line x1={s(v)} x2={s(v)} y1={8} y2={H - 30 - foot} className={v === 0 ? styles.zero : styles.grid} />
            <text x={s(v)} y={H - 12 - foot} className={styles.tickX}>
              {formatNumber(v, fmt, "", digits)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const y = 12 + top + i * row;
          const v = b.value ?? 0;
          const x0 = s(Math.min(0, v));
          const w = Math.max(1, Math.abs(s(v) - s(0)));
          const r = Math.min(4, w / 2);
          const end = v >= 0 ? x0 + w : x0;
          return (
            <g key={`${b.label}|${b.group ?? ""}|${i}`} onPointerEnter={() => setHover(i)} opacity={hover === null || hover === i ? 1 : 0.55}>
              {above ? (
                <text x={left} y={y - 8} className={styles.barLabelAbove}>
                  {b.label}
                </text>
              ) : (
                <text x={left - 10} y={y + 11} className={styles.tickY}>
                  {b.label}
                </text>
              )}
              <path
                d={
                  v >= 0
                    ? `M${x0},${y} h${w - r} a${r},${r} 0 0 1 ${r},${r} v${22 - 2 * r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - r)}Z`
                    : `M${x0 + w},${y} h${-(w - r)} a${r},${r} 0 0 0 ${-r},${r} v${22 - 2 * r} a${r},${r} 0 0 0 ${r},${r} h${w - r}Z`
                }
                fill={color(b)}
              />
              <text x={v >= 0 ? end + 8 : end - 8} y={y + 11} className={styles.value} textAnchor={v >= 0 ? "start" : "end"}>
                {show(b.value)}
              </text>
            </g>
          );
        })}
        {valueLabel && (
          <text x={(left + W - right) / 2} y={H - 6} className={styles.axisLabel}>
            {valueLabel}
          </text>
        )}
      </svg>
    );
  } else {
    const H = 320;
    const M = { top: 24, bottom: 52, left: 64, right: 16 };
    const s = linear([lo, hi], [H - M.bottom, M.top]);
    // Grouped bars that share labels (FY2024 dividends, FY2024 buybacks) stand side by side in one
    // band per label; otherwise each bar has its own band.
    const cats = [...new Set(bars.map((b) => b.label))];
    const clustered = groups.length > 1 && cats.length < bars.length;
    const band = (W - M.left - M.right) / (clustered ? cats.length : bars.length);
    const bw = clustered ? Math.min(40, (band * 0.8) / groups.length - 4) : Math.min(24 * 2, band * 0.56);
    const centerOf = (b: Bar, i: number) =>
      clustered
        ? M.left + band * (cats.indexOf(b.label) + 0.5) + (groups.indexOf(b.group!) - (groups.length - 1) / 2) * (bw + 4)
        : M.left + band * (i + 0.5);
    chart = (
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={alt} onPointerLeave={() => setHover(null)}>
        {ticks(lo, hi, 5).map((v) => (
          <g key={v}>
            <line x1={M.left} x2={W - M.right} y1={s(v)} y2={s(v)} className={v === 0 ? styles.zero : styles.grid} />
            <text x={M.left - 10} y={s(v)} className={styles.tickY}>
              {formatNumber(v, fmt, "", digits)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = centerOf(b, i);
          const v = b.value ?? 0;
          const top = s(Math.max(0, v));
          const h = Math.max(1, Math.abs(s(v) - s(0)));
          const r = Math.min(4, h / 2, bw / 2);
          const x = cx - bw / 2;
          return (
            <g key={`${b.label}|${b.group ?? ""}|${i}`} onPointerEnter={() => setHover(i)} opacity={hover === null || hover === i ? 1 : 0.55}>
              <path
                d={
                  v >= 0
                    ? `M${x},${top + h} v${-(h - r)} a${r},${r} 0 0 1 ${r},${-r} h${bw - 2 * r} a${r},${r} 0 0 1 ${r},${r} v${h - r}Z`
                    : `M${x},${top} v${h - r} a${r},${r} 0 0 0 ${r},${r} h${bw - 2 * r} a${r},${r} 0 0 0 ${r},${-r} v${-(h - r)}Z`
                }
                fill={color(b)}
              />
              <text x={cx} y={v >= 0 ? top - 8 : top + h + 16} className={styles.valueCenter}>
                {show(b.value)}
              </text>
              {!clustered && (
                <text x={cx} y={H - M.bottom + 20} className={styles.tickX}>
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
        {clustered &&
          cats.map((c, ci) => (
            <text key={`cat-${c}`} x={M.left + band * (ci + 0.5)} y={H - M.bottom + 20} className={styles.tickX}>
              {c}
            </text>
          ))}
        {valueLabel && (
          <text x={14} y={(M.top + H - M.bottom) / 2} className={styles.axisLabel} transform={`rotate(-90 14 ${(M.top + H - M.bottom) / 2})`}>
            {valueLabel}
          </text>
        )}
      </svg>
    );
  }

  return (
    <figure className={styles.figure}>
      {groups.length > 1 && (
        <ul className={styles.legend} aria-hidden="true">
          {groups.map((g, i) => (
            <li key={g}>
              <span className={styles.swatch} style={{ background: SERIES[i % SERIES.length] }} />
              {g}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.plot} ref={wrapRef}>
        {chart}
      </div>
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      <details className={styles.table}>
        <summary>Show the data</summary>
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-labelledby={`${id}-t`}>
          <table>
            <caption id={`${id}-t`} className="sr-only">
              {alt}
            </caption>
            <thead>
              <tr>
                <th scope="col">Item</th>
                {groups.length > 1 && <th scope="col">Group</th>}
                <th scope="col">{valueLabel ?? "Value"}</th>
              </tr>
            </thead>
            <tbody>
              {bars.map((b, i) => (
                <tr key={`${b.label}|${b.group ?? ""}|${i}`}>
                  <td>{b.label}</td>
                  {groups.length > 1 && <td>{b.group}</td>}
                  <td>{show(b.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
