"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./Term.module.css";

/**
 * A glossary term in running text. Hover or focus shows the definition; on a touch screen the first
 * tap shows it and a second tap (or the link inside) opens the glossary. Escape closes it.
 */
export function TermTip({ id, term, definition, children }: { id: string; term: string; definition: string; children: ReactNode }) {
  const tipId = useId();
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const touch = useRef(false);
  const root = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);

  // Keep the box inside the window: measure it once it's visible and nudge it left if needed.
  const place = () => {
    const box = tip.current?.getBoundingClientRect();
    if (!box) return;
    const overflow = box.right + shift - (window.innerWidth - 12);
    if (overflow > 0) setShift(-overflow);
    else if (box.left + shift < 12) setShift(12 - box.left);
  };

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

  return (
    <span
      ref={root}
      className={styles.term}
      data-open={open ? "" : undefined}
      onMouseEnter={() => requestAnimationFrame(place)}
      onFocus={() => requestAnimationFrame(place)}
    >
      <a
        href={`/learn/glossary#${id}`}
        className={styles.link}
        aria-describedby={tipId}
        onPointerDown={(e) => {
          touch.current = e.pointerType !== "mouse";
        }}
        onClick={(e) => {
          if (touch.current && !open) {
            e.preventDefault();
            setOpen(true);
            requestAnimationFrame(place);
          }
        }}
      >
        {children}
      </a>
      <span ref={tip} id={tipId} role="tooltip" className={styles.tip} style={{ translate: `${shift}px 0` }}>
        <span className={styles.tipTerm}>{term}</span> {definition}{" "}
        <a href={`/learn/glossary#${id}`} className={styles.tipLink} tabIndex={-1}>
          Glossary
        </a>
      </span>
    </span>
  );
}
