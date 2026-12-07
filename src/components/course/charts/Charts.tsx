import { calc, getFigure } from "@/lib/course/figures";
import { namesIn } from "@/lib/course/expr";
import type { Fmt } from "@/lib/course/format";
import { BarsChart, type Bar } from "./BarsChart";
import { XYChart, type Axis, type Marker, type RefLine } from "./XYChart";

// Charts for lessons, written in MDX without code. The server computes every point (from expressions
// and the data files), and a small client component draws it with hover and a data table.

function check(expr: string, where: string, vars: string[] = []) {
  for (const n of namesIn(expr)) if (!vars.includes(n) && !getFigure(n)) throw new Error(`${where}: unknown name "${n}" in "${expr}"`);
}

type Fn = { expr: string; label: string; dashed?: boolean };

/**
 * Plots expressions of one variable:
 *   <FunctionChart alt="…" x={{ name: "r", min: 0, max: 0.15, label: "Discount rate", fmt: "pct" }}
 *     y={{ label: "Present value", fmt: "usd" }} fns={[{ expr: "1000 / (1 + r)^10", label: "$1,000 in 10 years" }]} />
 * Expressions may use figure keys (revenue.FY2026) as well as the variable.
 */
export function FunctionChart({
  alt,
  caption,
  x,
  y = {},
  fns,
  samples = 160,
  markers,
  xLines,
  yLines,
  height,
}: {
  alt: string;
  caption?: string;
  x: Axis & { name?: string; min: number; max: number };
  y?: Axis;
  fns: Fn[];
  samples?: number;
  /** A marker without `y` sits on the first curve at its `x`. */
  markers?: (Omit<Marker, "y"> & { y?: number })[];
  xLines?: RefLine[];
  yLines?: RefLine[];
  height?: number;
}) {
  if (!alt?.trim()) throw new Error("<FunctionChart> needs alt text");
  const name = x.name ?? "x";
  const placed: Marker[] = (markers ?? []).map((m) => ({ ...m, y: m.y ?? calc(fns[0].expr, { [name]: m.x }) ?? 0 }));
  const series = fns.map((f) => {
    check(f.expr, "<FunctionChart>", [name]);
    const points: [number, number][] = [];
    for (let i = 0; i <= samples; i++) {
      const xv = x.min + ((x.max - x.min) * i) / samples;
      const yv = calc(f.expr, { [name]: xv });
      if (yv !== null && Number.isFinite(yv)) points.push([xv, yv]);
    }
    return { label: f.label, points, dashed: f.dashed };
  });
  const tableXs = Array.from({ length: 11 }, (_, i) => x.min + ((x.max - x.min) * i) / 10);
  const table = tableXs.map((xv) => ({ x: xv, values: fns.map((f) => calc(f.expr, { [name]: xv })) }));
  return (
    <XYChart
      alt={alt}
      caption={caption}
      series={series}
      x={x}
      y={y}
      markers={placed}
      xLines={xLines}
      yLines={yLines}
      height={height}
      table={table}
    />
  );
}

type Point = [number, number | string];

/**
 * A line chart from points. A y value may be a number (for an illustrative series) or a figure key or
 * expression ("revenue.FY2024"), so real company data still comes from the data files.
 */
export function LineChart({
  alt,
  caption,
  series,
  x = {},
  y = {},
  markers,
  xLines,
  yLines,
  height,
}: {
  alt: string;
  caption?: string;
  series: { label: string; points: Point[]; dashed?: boolean }[];
  x?: Axis;
  y?: Axis;
  markers?: Marker[];
  xLines?: RefLine[];
  yLines?: RefLine[];
  height?: number;
}) {
  if (!alt?.trim()) throw new Error("<LineChart> needs alt text");
  const resolved = series.map((s) => ({
    label: s.label,
    dashed: s.dashed,
    points: s.points
      .map(([xv, yv]): [number, number] | null => {
        if (typeof yv === "number") return [xv, yv];
        check(yv, "<LineChart>");
        const v = calc(yv);
        return v === null ? null : [xv, v];
      })
      .filter((p): p is [number, number] => p !== null),
  }));
  return <XYChart alt={alt} caption={caption} series={resolved} x={x} y={y} markers={markers} xLines={xLines} yLines={yLines} height={height} />;
}

/**
 * Bars: <BarChart alt="…" fmt="usd-bn" bars={[{ label: "iPhone", k: "revenue.iphone.FY2026" }, …]} />
 * Each bar takes `k` (a figure key), `expr` (an expression) or `value` (an illustrative number).
 */
export function BarChart({
  alt,
  caption,
  bars,
  fmt = "num",
  digits,
  valueLabel,
  horizontal,
}: {
  alt: string;
  caption?: string;
  bars: { label: string; k?: string; expr?: string; value?: number; group?: string }[];
  fmt?: Fmt;
  digits?: number;
  valueLabel?: string;
  horizontal?: boolean;
}) {
  if (!alt?.trim()) throw new Error("<BarChart> needs alt text");
  const resolved: Bar[] = bars.map((b) => {
    if (b.k) {
      const f = getFigure(b.k);
      if (!f) throw new Error(`<BarChart>: no figure "${b.k}"`);
      return { label: b.label, value: f.value, group: b.group };
    }
    if (b.expr) {
      check(b.expr, "<BarChart>");
      return { label: b.label, value: calc(b.expr), group: b.group };
    }
    if (typeof b.value !== "number") throw new Error(`<BarChart>: bar "${b.label}" needs k, expr or value`);
    return { label: b.label, value: b.value, group: b.group };
  });
  return <BarsChart alt={alt} caption={caption} bars={resolved} fmt={fmt} digits={digits} valueLabel={valueLabel} horizontal={horizontal} />;
}
