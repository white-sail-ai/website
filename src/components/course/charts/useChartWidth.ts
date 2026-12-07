"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The width to lay a chart out at, in CSS pixels, so its text is drawn at its real size on any
 * screen. Server rendering and the first client render use `max` (the same markup on both, so
 * hydration matches); after that the chart follows its container's width, between `min` and `max`.
 * Wider containers scale the `max`-wide drawing up.
 */
export function useChartWidth<T extends HTMLElement = HTMLDivElement>(max = 640, min = 300) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const W = width === null ? max : Math.max(min, Math.min(max, width));
  return [ref, W] as const;
}
