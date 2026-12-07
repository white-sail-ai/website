"use client";

import { useEffect, useRef, useState } from "react";
import { formatNumber } from "@/lib/course/format";
import { linear, SERIES, ticks } from "../../charts/scale";
import chart from "../../charts/Chart.module.css";
import styles from "./Frontier.module.css";
import type { Point } from "./frontier";

// The risk-return plane for the frontier explorer: volatility across, expected return up. Hand-drawn
// SVG because the frontier is not a function of volatility (it has an upper and a lower half), and
// the points need distinct shapes. Lines and shapes always come with a text label or a legend entry,
// so color is never the only cue. The drawing is laid out for the width it gets (one SVG unit is
// about one CSS pixel), so labels stay readable on a phone.

export type Curve = { upper: Point[]; lower: Point[] };
export type PlotPoint = { name: string; sigma: number; mu: number; kind: "asset" | "new" | "mvp" | "tangency" | "rf" };

type Frame = { W: number; H: number; M: { top: number; right: number; bottom: number; left: number } };

function frame(width: number): Frame {
  const W = Math.max(300, Math.min(640, Math.round(width)));
  const narrow = W < 480;
  return { W, H: narrow ? Math.round(W * 1.1) : 420, M: { top: 16, right: narrow ? 12 : 18, bottom: 54, left: 62 } };
}
const CLIP = "m05-frontier-clip";
const COLOR = { now: SERIES[0], before: SERIES[1], cml: SERIES[2], added: SERIES[3] };

const pct = (v: number, digits = 0) => formatNumber(v, "pct", "", digits);

// Rough label width at 13px bold, enough to keep labels apart.
const textWidth = (s: string) => s.length * 7.4 + 4;

type Box = { x0: number; y0: number; x1: number; y1: number };
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Puts each label beside its point where it fits, avoiding other points and labels already placed. */
function placeLabels(points: { x: number; y: number; text: string; label: boolean }[], { W, H, M }: Frame) {
  const markers: Box[] = points.map((p) => ({ x0: p.x - 8, y0: p.y - 8, x1: p.x + 8, y1: p.y + 8 }));
  const placed: Box[] = [];
  return points.map((p) => {
    if (!p.label) return null;
    const w = textWidth(p.text);
    const h = 15;
    const options: { x: number; y: number; anchor: "start" | "end" | "middle" }[] = [
      { x: p.x + 11, y: p.y + 4.5, anchor: "start" },
      { x: p.x - 11, y: p.y + 4.5, anchor: "end" },
      { x: p.x + 8, y: p.y - 10, anchor: "start" },
      { x: p.x + 8, y: p.y + 20, anchor: "start" },
      { x: p.x - 8, y: p.y - 10, anchor: "end" },
      { x: p.x - 8, y: p.y + 20, anchor: "end" },
      { x: p.x, y: p.y - 13, anchor: "middle" },
      { x: p.x, y: p.y + 24, anchor: "middle" },
    ];
    const boxOf = (o: (typeof options)[number]): Box => {
      const x0 = o.anchor === "start" ? o.x : o.anchor === "end" ? o.x - w : o.x - w / 2;
      return { x0, y0: o.y - h + 3, x1: x0 + w, y1: o.y + 3 };
    };
    const inside = (b: Box) => b.x0 >= M.left + 3 && b.x1 <= W - 2 && b.y0 >= 0 && b.y1 <= H - M.bottom - 2;
    // A label must not cover another point or label, and must sit nearer its own point than any other.
    const gap = (b: Box, q: { x: number; y: number }) => Math.hypot(Math.max(b.x0 - q.x, 0, q.x - b.x1), Math.max(b.y0 - q.y, 0, q.y - b.y1));
    const free = (b: Box, self: number) =>
      !placed.some((q) => overlaps(b, q)) &&
      !markers.some((m, i) => i !== self && overlaps(b, m)) &&
      !points.some((q, i) => i !== self && gap(b, q) < gap(b, p));
    const self = points.indexOf(p);
    // Of the positions that fit, prefer the one clearest of other points (in the order above when
    // several are clear enough).
    const clearance = (b: Box) => Math.min(14, ...points.map((q, i) => (i === self ? Infinity : gap(b, q) - gap(b, p))));
    const fits = options.filter((o) => inside(boxOf(o)) && free(boxOf(o), self));
    const choice = fits.length
      ? fits.reduce((best, o) => (clearance(boxOf(o)) > clearance(boxOf(best)) ? o : best))
      : (options.find((o) => inside(boxOf(o))) ?? options[0]);
    placed.push(boxOf(choice));
    return choice;
  });
}

function Shape({ kind, x, y }: { kind: PlotPoint["kind"]; x: number; y: number }) {
  switch (kind) {
    case "new":
      return <path d={`M${x},${y - 7.5} L${x + 7.5},${y} L${x},${y + 7.5} L${x - 7.5},${y} Z`} fill={COLOR.added} stroke="var(--raised)" strokeWidth={1.5} />;
    case "mvp":
      return <rect x={x - 5.5} y={y - 5.5} width={11} height={11} fill="var(--raised)" stroke="var(--navy)" strokeWidth={2.25} />;
    case "tangency":
      return <path d={`M${x},${y - 8} L${x + 7.5},${y + 5.5} L${x - 7.5},${y + 5.5} Z`} fill="var(--amber)" stroke="var(--navy)" strokeWidth={1.5} strokeLinejoin="round" />;
    case "rf":
      return <circle cx={x} cy={y} r={4.5} fill={COLOR.cml} stroke="var(--raised)" strokeWidth={1.5} />;
    default:
      return <circle cx={x} cy={y} r={5.5} fill="var(--navy)" stroke="var(--raised)" strokeWidth={1.5} />;
  }
}

/** A small key for the legend: a line sample or a point shape. */
export function LegendKey({ kind }: { kind: "now" | "before" | "cml" | PlotPoint["kind"] }) {
  if (kind === "now" || kind === "before" || kind === "cml")
    return (
      <svg viewBox="0 0 26 10" className={styles.key} aria-hidden="true">
        <line x1="1" y1="5" x2="25" y2="5" stroke={COLOR[kind]} strokeWidth="2.5" strokeDasharray={kind === "before" ? "6 4" : undefined} />
      </svg>
    );
  return (
    <svg viewBox="0 0 18 18" className={styles.keyPoint} aria-hidden="true">
      <Shape kind={kind} x={9} y={9} />
    </svg>
  );
}

export function FrontierChart({
  alt,
  xMax,
  yMin,
  yMax,
  now,
  before,
  cml,
  points,
}: {
  alt: string;
  xMax: number;
  yMin: number;
  yMax: number;
  now: Curve | null;
  before: Curve | null;
  /** The capital market line: from the risk-free rate with this slope (the best Sharpe ratio). */
  cml: { rf: number; slope: number } | null;
  points: PlotPoint[];
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fr = frame(width);
  const { W, H, M } = fr;
  const narrow = W < 480;
  const sx = linear([0, xMax], [M.left, W - M.right]);
  const sy = linear([yMin, yMax], [H - M.bottom, M.top]);
  const xt = ticks(0, xMax, narrow ? 4 : 6);
  const yt = ticks(yMin, yMax, narrow ? 5 : 6);
  const yDigits = yt.length > 1 && Math.round((yt[1] - yt[0]) * 1000) % 10 !== 0 ? 1 : 0;

  const d = (pts: Point[]) =>
    pts
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map((p, i) => `${i ? "L" : "M"}${sx(Math.min(p[0], xMax * 3)).toFixed(1)},${sy(p[1]).toFixed(1)}`)
      .join("");

  const shown = points.filter((p) => p.sigma >= 0 && p.sigma <= xMax && p.mu >= yMin && p.mu <= yMax);
  // On a narrow chart only the plain circles get names; the square, triangle and diamond are
  // named in the legend, which leaves room for the rest.
  const px = shown.map((p) => ({ x: sx(p.sigma), y: sy(p.mu), text: p.name, label: !narrow || p.kind === "asset" || p.kind === "rf" }));
  const labels = placeLabels(px, fr);

  return (
    <div ref={wrap}>
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={alt}>
      <defs>
        <clipPath id={CLIP}>
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
        </clipPath>
      </defs>
      {yt.map((v) => (
        <g key={`y${v}`}>
          <line x1={M.left} x2={W - M.right} y1={sy(v)} y2={sy(v)} className={Math.abs(v) < 1e-12 ? chart.zero : chart.grid} />
          <text x={M.left - 10} y={sy(v)} className={`${chart.tickY} ${styles.tick}`}>
            {pct(v, yDigits)}
          </text>
        </g>
      ))}
      {xt.map((v) => (
        <g key={`x${v}`}>
          <line x1={sx(v)} x2={sx(v)} y1={M.top} y2={H - M.bottom} className={chart.grid} />
          <text x={sx(v)} y={H - M.bottom + 20} className={`${chart.tickX} ${styles.tick}`}>
            {pct(v)}
          </text>
        </g>
      ))}
      <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} className={chart.axis} />
      <line x1={M.left} x2={M.left} y1={M.top} y2={H - M.bottom} className={chart.axis} />
      <text x={(M.left + W - M.right) / 2} y={H - 10} className={chart.axisLabel}>
        {narrow ? "Volatility (annual)" : "Volatility (standard deviation of annual return)"}
      </text>
      <text x={16} y={(M.top + H - M.bottom) / 2} className={chart.axisLabel} transform={`rotate(-90 16 ${(M.top + H - M.bottom) / 2})`}>
        Expected annual return
      </text>

      <g clipPath={`url(#${CLIP})`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        {before && (
          <g stroke={COLOR.before} strokeDasharray="7 5">
            <path d={d(before.lower)} strokeWidth={1.25} opacity={0.55} />
            <path d={d(before.upper)} strokeWidth={2.25} />
          </g>
        )}
        {cml && <path d={`M${sx(0)},${sy(cml.rf)} L${sx(xMax)},${sy(cml.rf + cml.slope * xMax)}`} stroke={COLOR.cml} strokeWidth={2} />}
        {now && (
          <g stroke={COLOR.now}>
            <path d={d(now.lower)} strokeWidth={1.5} opacity={0.5} />
            <path d={d(now.upper)} strokeWidth={2.75} />
          </g>
        )}
      </g>

      {shown.map((p, i) => {
        const l = labels[i];
        return (
          <g key={`${p.kind}-${p.name}`}>
            <Shape kind={p.kind} x={px[i].x} y={px[i].y} />
            {l && (
              <text x={l.x} y={l.y} textAnchor={l.anchor} className={`${chart.markerLabel} ${styles.pointLabel}`}>
                {p.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
    </div>
  );
}
