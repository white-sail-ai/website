"use client";

import { useId, useRef, useState } from "react";
import { formatNumber, type Fmt } from "@/lib/course/format";
import { linear, niceDomain, seriesColor, ticks } from "./scale";
import { useChartWidth } from "./useChartWidth";
import styles from "./Chart.module.css";

export type Axis = { label?: string; fmt?: Fmt; digits?: number; min?: number; max?: number };
export type Series = { label: string; points: [number, number][]; dashed?: boolean };
/**
 * A labeled point. The label goes in whichever corner around the point is clear of lines and other
 * labels; `place` fixes it up-right, up-left, down-right or down-left instead.
 */
export type Marker = { x: number; y: number; label: string; place?: "ne" | "nw" | "se" | "sw" };
export type RefLine = { at: number; label?: string };

export type XYChartProps = {
  alt: string;
  caption?: string;
  series: Series[];
  markers?: Marker[];
  xLines?: RefLine[];
  yLines?: RefLine[];
  x: Axis;
  y: Axis;
  height?: number;
  /** Rows of the data table; the chart samples its own if omitted. */
  table?: { x: number; values: (number | null)[] }[];
};

// The right margin holds the end labels, which only multi-series charts have, sized to the
// longest label (about 7 px a character at 12.5 px bold). The left margin holds the y tick labels
// (about 6.8 px a character at 12.5 px) and the rotated axis title outside them.
const margins = (labelRoom: number, tickChars: number) => ({
  top: 20,
  right: labelRoom ? labelRoom : 24,
  bottom: 52,
  left: Math.max(68, Math.ceil(tickChars * 6.8) + 34),
});

type Box = { x0: number; x1: number; y0: number; y1: number };
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** How many plotted lines pass through a box (each polyline counts once). */
function crossings(b: Box, lines: [number, number][][]) {
  let n = 0;
  for (const pts of lines) {
    for (let k = 1; k < pts.length; k++) {
      const [x1, y1] = pts[k - 1];
      const [x2, y2] = pts[k];
      if (Math.max(x1, x2) < b.x0 || Math.min(x1, x2) > b.x1 || Math.max(y1, y2) < b.y0 || Math.min(y1, y2) > b.y1) continue;
      let hit = false;
      for (let t = 0; t <= 1 && !hit; t += 0.0625) {
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        hit = x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
      }
      if (hit) {
        n++;
        break;
      }
    }
  }
  return n;
}

const fmt = (v: number, a: Axis) => formatNumber(v, a.fmt ?? "num", "", a.digits);

/**
 * A line chart drawn as SVG: one axis pair, hairline grid, 2px lines, a legend for two or more
 * series plus direct labels at the line ends, a crosshair with values on hover, and the data as a
 * table underneath for keyboard and screen-reader users.
 */
export function XYChart({ alt, caption, series, markers = [], xLines = [], yLines = [], x, y, height = 340, table }: XYChartProps) {
  const id = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  // Laid out at the container's width, so text keeps its size on a phone.
  const [plotRef, W] = useChartWidth();
  const narrow = W < 520;

  // Direct labels at the line ends for two to four series, when they fit; the legend always names
  // the series, so a narrow chart or long labels drop them.
  const longest = Math.max(0, ...series.map((s) => s.label.length));
  const labelRoom = Math.max(56, Math.ceil(longest * 7.2) + 16);
  const labelled = series.length > 1 && series.length <= 4 && !narrow && labelRoom <= 170;
  const all = series.flatMap((s) => s.points);
  const xs = all.map((p) => p[0]).concat(markers.map((m) => m.x), xLines.map((l) => l.at));
  const ys = all.map((p) => p[1]).concat(markers.map((m) => m.y), yLines.map((l) => l.at));
  const xDomain: [number, number] = [x.min ?? Math.min(...xs), x.max ?? Math.max(...xs)];
  const yRaw: [number, number] = [y.min ?? Math.min(0, ...ys), y.max ?? Math.max(...ys)];
  const yCount = narrow ? 4 : 5;
  // Rounded out so that both ends of the axis carry a tick, unless the lesson fixed the range.
  const yDomain = y.min !== undefined && y.max !== undefined ? yRaw : niceDomain(yRaw[0], yRaw[1], yCount);
  const xt = ticks(xDomain[0], xDomain[1], narrow ? 4 : 6).filter((v) => x.fmt !== "year" || Number.isInteger(Math.round(v * 1e6) / 1e6));
  const yt = ticks(yDomain[0], yDomain[1], yCount);
  const M = margins(labelled ? labelRoom : 0, Math.max(...yt.map((v) => fmt(v, y).length)));
  const H = height;
  const sx = linear(xDomain, [M.left, W - M.right]);
  const sy = linear(yDomain, [H - M.bottom, M.top]);
  const clampY = (v: number) => Math.max(M.top - 6, Math.min(H - M.bottom + 6, sy(v)));

  const path = (pts: [number, number][]) =>
    pts
      .filter((p) => Number.isFinite(p[1]) && p[1] >= yDomain[0] - (yDomain[1] - yDomain[0]) && p[1] <= yDomain[1] + (yDomain[1] - yDomain[0]))
      .map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${clampY(p[1]).toFixed(1)}`)
      .join("");

  // Nearest point of each series to the hovered x.
  const at = (s: Series, xv: number) => {
    let best = s.points[0];
    for (const p of s.points) if (Math.abs(p[0] - xv) < Math.abs(best[0] - xv)) best = p;
    return best;
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    if (px < M.left || px > W - M.right) return setHover(null);
    setHover(sx.invert(px));
  };

  const rows =
    table ??
    (() => {
      const base = series[0]?.points ?? [];
      const step = Math.max(1, Math.ceil(base.length / 11));
      return base
        .filter((_, i) => i % step === 0 || i === base.length - 1)
        .map((p) => ({ x: p[0], values: series.map((s) => at(s, p[0])?.[1] ?? null) }));
    })();

  // Direct labels at line ends, nudged apart if they collide (only when there are few series).
  const ends = series
    .map((s, i) => {
      const last = s.points[s.points.length - 1];
      return { i, y: last ? clampY(last[1]) : 0, label: s.label, reaches: last ? sx(last[0]) >= W - M.right - 24 : false };
    })
    .filter((e) => e.reaches);
  if (labelled) {
    ends.sort((a, b) => a.y - b.y);
    const before = ends.reduce((sum, e) => sum + e.y, 0);
    for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
    // Spreading only pushes labels down; shift the group back up so it straddles the line ends.
    const drift = Math.min((ends.reduce((sum, e) => sum + e.y, 0) - before) / ends.length, ends[0].y - M.top);
    for (const e of ends) e.y -= drift;
  }

  // Labels for reference lines and markers go where they cross no plotted line, other label or
  // marker dot, when such a place exists; a lesson can fix a marker's corner with `place`.
  const taken: Box[] = labelled ? ends.map((e) => ({ x0: W - M.right + 6, x1: W, y0: e.y - 11, y1: e.y + 3 })) : [];
  const dots: Box[] = markers.map((m) => ({ x0: sx(m.x) - 6, x1: sx(m.x) + 6, y0: sy(m.y) - 6, y1: sy(m.y) + 6 }));
  const lines = series.map((s) => s.points.filter((p) => Number.isFinite(p[1])).map((p) => [sx(p[0]), clampY(p[1])] as [number, number]));
  const right = labelled ? W - M.right : W - 4;
  const cost = (b: Box, own?: Box) =>
    10 * crossings(b, lines) +
    10 * [...taken, ...dots].filter((t) => t !== own && overlaps(b, t)).length +
    5 * Number(b.x0 < M.left - 2 || b.x1 > right || b.y0 < 0 || b.y1 > H - M.bottom + 2);
  const pick = <T extends { box: Box }>(options: T[], own?: Box) => {
    let best = options[0];
    let bestCost = Infinity;
    options.forEach((o, i) => {
      const c = cost(o.box, own) + i * 0.1;
      if (c < bestCost) [best, bestCost] = [o, c];
    });
    taken.push(best.box);
    return best;
  };
  const textBox = (x: number, y: number, label: string, anchor: "start" | "end", charW = 7): Box => {
    const w = label.length * charW + 4;
    return { x0: anchor === "start" ? x - 2 : x - w + 2, x1: anchor === "start" ? x + w - 2 : x + 2, y0: y - 11, y1: y + 3 };
  };
  const yLabels = yLines.map((l) => {
    if (!l.label) return null;
    const x = W - M.right - 4;
    return pick([sy(l.at) - 6, sy(l.at) + 15].map((y) => ({ x, y, box: textBox(x, y, l.label!, "end", 6.6) })));
  });
  const xLabels = xLines.map((l) => {
    if (!l.label) return null;
    return pick(
      ([["start", sx(l.at) + 6], ["end", sx(l.at) - 6]] as const).map(([anchor, x]) => ({ x, y: M.top + 12, anchor, box: textBox(x, M.top + 12, l.label!, anchor, 6.6) })),
    );
  });
  const corners = { ne: [false, false], nw: [true, false], se: [false, true], sw: [true, true] } as const;
  const markerLabels = markers.map((m, i) => {
    const order: (keyof typeof corners)[] = m.place
      ? [m.place, ({ ne: "nw", nw: "ne", se: "sw", sw: "se" } as const)[m.place]]
      : ["ne", "nw", "se", "sw"];
    // The corners next to the point first, then the same corners a line further away.
    return pick(
      [0, 16].flatMap((away) =>
        order.map((c) => {
          const [left, below] = corners[c];
          const x = left ? sx(m.x) - 9 : sx(m.x) + 9;
          const y = below ? sy(m.y) + 20 + away : sy(m.y) - 9 - away;
          const anchor = left ? ("end" as const) : ("start" as const);
          return { x, y, anchor, box: textBox(x, y, m.label, anchor) };
        }),
      ),
      dots[i],
    );
  });

  return (
    <figure className={styles.figure}>
      {series.length > 1 && (
        <ul className={styles.legend} aria-hidden="true">
          {series.map((s, i) => (
            <li key={s.label}>
              <svg viewBox="0 0 24 8" className={styles.key}>
                <line x1="0" y1="4" x2="24" y2="4" stroke={seriesColor(i, series.length)} strokeWidth="2.5" strokeDasharray={s.dashed ? "5 4" : undefined} />
              </svg>
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.plot} ref={plotRef}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={styles.svg}
          role="img"
          aria-label={alt}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {yt.map((v) => (
            <g key={`y${v}`}>
              <line x1={M.left} x2={W - M.right} y1={sy(v)} y2={sy(v)} className={v === 0 ? styles.zero : styles.grid} />
              <text x={M.left - 10} y={sy(v)} className={styles.tickY}>
                {fmt(v, y)}
              </text>
            </g>
          ))}
          {xt.map((v) => (
            <text key={`x${v}`} x={sx(v)} y={H - M.bottom + 20} className={styles.tickX}>
              {fmt(v, x)}
            </text>
          ))}
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} className={styles.axis} />
          {x.label && (
            <text x={(M.left + W - M.right) / 2} y={H - 8} className={styles.axisLabel}>
              {x.label}
            </text>
          )}
          {y.label && (
            <text x={14} y={(M.top + H - M.bottom) / 2} className={styles.axisLabel} transform={`rotate(-90 14 ${(M.top + H - M.bottom) / 2})`}>
              {y.label}
            </text>
          )}
          {xLines.map((l, i) => (
            <g key={`xl${l.at}`}>
              <line x1={sx(l.at)} x2={sx(l.at)} y1={M.top} y2={H - M.bottom} className={styles.ref} />
              {xLabels[i] && (
                <text x={xLabels[i].x} y={xLabels[i].y} textAnchor={xLabels[i].anchor} className={styles.refLabel}>
                  {l.label}
                </text>
              )}
            </g>
          ))}
          {yLines.map((l, i) => (
            <g key={`yl${l.at}`}>
              <line x1={M.left} x2={W - M.right} y1={sy(l.at)} y2={sy(l.at)} className={styles.ref} />
              {yLabels[i] && (
                <text x={yLabels[i].x} y={yLabels[i].y} className={styles.refLabel} textAnchor="end">
                  {l.label}
                </text>
              )}
            </g>
          ))}
          {series.map((s, i) => (
            <path
              key={s.label}
              d={path(s.points)}
              fill="none"
              stroke={seriesColor(i, series.length)}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeDasharray={s.dashed ? "6 5" : undefined}
            />
          ))}
          {labelled &&
            ends.map((e) => (
              <text key={`end${e.i}`} x={W - M.right + 8} y={e.y} className={styles.endLabel}>
                {series[e.i].label}
              </text>
            ))}
          {markers.map((m, i) => (
            <g key={`m${m.x}-${m.y}`}>
              <circle cx={sx(m.x)} cy={sy(m.y)} r={5} className={styles.marker} />
              {m.label && (
                <text x={markerLabels[i].x} y={markerLabels[i].y} textAnchor={markerLabels[i].anchor} className={styles.markerLabel}>
                  {m.label}
                </text>
              )}
            </g>
          ))}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={sx(hover)} x2={sx(hover)} y1={M.top} y2={H - M.bottom} className={styles.crosshair} />
              {series.map((s, i) => {
                const p = at(s, hover);
                return p && Number.isFinite(p[1]) ? (
                  <circle key={s.label} cx={sx(p[0])} cy={clampY(p[1])} r={4.5} fill={seriesColor(i, series.length)} className={styles.dot} />
                ) : null;
              })}
            </g>
          )}
        </svg>
        {hover !== null && series[0] && (
          <div
            className={styles.tooltip}
            style={{ left: `${(sx(at(series[0], hover)[0]) / W) * 100}%` }}
            data-flip={sx(hover) > W * 0.6 ? "" : undefined}
            aria-hidden="true"
          >
            <p className={styles.tooltipHead}>
              {x.label ?? "x"}: {fmt(at(series[0], hover)[0], x)}
            </p>
            {series.map((s, i) => {
              const p = at(s, hover);
              return (
                <p key={s.label} className={styles.tooltipRow}>
                  <span className={styles.swatch} style={{ background: seriesColor(i, series.length) }} />
                  {series.length > 1 ? `${s.label}: ` : ""}
                  <strong>{p && Number.isFinite(p[1]) ? fmt(p[1], y) : "n/a"}</strong>
                </p>
              );
            })}
          </div>
        )}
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
                <th scope="col">{x.label ?? "x"}</th>
                {series.map((s) => (
                  <th scope="col" key={s.label}>
                    {s.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.x}>
                  <td>{fmt(r.x, x)}</td>
                  {r.values.map((v, i) => (
                    <td key={i}>{v === null || !Number.isFinite(v) ? "n/a" : fmt(v, y)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
