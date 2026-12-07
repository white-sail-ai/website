// Scales and ticks for the hand-written SVG charts and labs. No chart library.

export type Scale = ((v: number) => number) & { domain: [number, number]; range: [number, number]; invert: (px: number) => number };

export function linear(domain: [number, number], range: [number, number]): Scale {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  const f = ((v: number) => r0 + (v - d0) * k) as Scale;
  f.domain = domain;
  f.range = range;
  f.invert = (px: number) => (k === 0 ? d0 : d0 + (px - r0) / k);
  return f;
}

/** Round tick values covering [min, max], about `count` of them, on 1-2-5 steps. */
export function ticks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) return [min];
  const span = max - min;
  const raw = span / Math.max(1, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => span / s <= count + 0.5) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

/** Expand [min, max] to round tick values so the data never touches the frame awkwardly. */
export function nice(min: number, max: number, count = 5): [number, number] {
  if (min === max) return [min - 1, max + 1];
  const t = ticks(min, max, count);
  const step = t.length > 1 ? t[1] - t[0] : 1;
  return [Math.floor(min / step) * step, Math.ceil(max / step) * step];
}

/**
 * Like nice(), but also makes the ends of the range fall on the ticks that ticks() will draw for it:
 * widening a range can change the tick step (a step of 20 on [-80, 40] becomes 50), so it widens
 * again with the new step until the two agree.
 */
export function niceDomain(min: number, max: number, count = 5): [number, number] {
  let d = nice(min, max, count);
  for (let i = 0; i < 4; i++) {
    const t = ticks(d[0], d[1], count);
    if (t.length < 2) break;
    const step = t[1] - t[0];
    const next: [number, number] = [Math.floor(d[0] / step + 1e-9) * step, Math.ceil(d[1] / step - 1e-9) * step];
    if (Math.abs(next[0] - d[0]) < step * 1e-9 && Math.abs(next[1] - d[1]) < step * 1e-9) break;
    d = next;
  }
  return d;
}

/** The categorical order, validated on the paper surface (#fbf8f1): blue, orange, teal, violet. */
export const SERIES = ["#2f62b5", "#e07b1f", "#0a9a8a", "#8a5cd6"];
/** A chart with one series uses the brand navy. */
export const SINGLE = "#1a3263";

export function seriesColor(i: number, count: number) {
  return count === 1 ? SINGLE : SERIES[i % SERIES.length];
}
