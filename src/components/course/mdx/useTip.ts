"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Shared behavior for the tooltips on glossary terms and sourced numbers: open on hover or focus
 * (in CSS), open on a first tap on touch screens, close on Escape or a tap elsewhere, and keep the
 * box inside the window.
 */
export function useTip() {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  // Measure the box once it's visible and nudge it left (or right) if it would leave the window.
  // The width comes from the document, not window.innerWidth: on phones an open box that sticks
  // out widens the layout viewport, so innerWidth would grow to fit the very overflow we're fixing.
  const place = () =>
    requestAnimationFrame(() => {
      const el = tip.current;
      const box = el?.getBoundingClientRect();
      if (!el || !box?.width) return;
      const current = parseFloat(el.style.translate) || 0;
      const left = box.left - current;
      const right = box.right - current;
      const width = document.documentElement.clientWidth;
      let next = 0;
      if (right > width - 12) next = width - 12 - right;
      if (left + next < 12) next = 12 - left;
      if (next !== current) setShift(next);
    });

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  return { open, setOpen, shift, root, tip, place };
}
