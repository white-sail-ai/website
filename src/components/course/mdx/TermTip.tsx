"use client";

import { useId, useRef, type ReactNode } from "react";
import styles from "./Term.module.css";
import { useTip } from "./useTip";

/**
 * A glossary term in running text. Hover or focus shows the definition; on a touch screen the first
 * tap shows it and a second tap (or the link inside) opens the glossary. Escape closes it.
 */
export function TermTip({ id, term, definition, children }: { id: string; term: string; definition: string; children: ReactNode }) {
  const tipId = useId();
  const { open, setOpen, shift, root, tip, place } = useTip();
  const touch = useRef(false);

  return (
    <span ref={root} className={styles.term} data-open={open ? "" : undefined} onMouseEnter={place} onFocus={place}>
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
            place();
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

/**
 * A number taken from the course data, with what it is and where it comes from on hover, focus or
 * tap. Numbers from hypothetical arithmetic don't use this: they have nothing to source.
 */
export function NumTip({ value, title, lines, children }: { value: string; title: string; lines: string[]; children: ReactNode }) {
  const tipId = useId();
  const { open, setOpen, shift, root, tip, place } = useTip();

  return (
    <span ref={root} className={styles.term} data-open={open ? "" : undefined} onMouseEnter={place} onFocus={place}>
      <data
        className={styles.num}
        value={value}
        tabIndex={0}
        aria-describedby={tipId}
        onClick={() => {
          setOpen(!open);
          place();
        }}
      >
        {children}
      </data>
      <span ref={tip} id={tipId} role="tooltip" className={styles.tip} style={{ translate: `${shift}px 0` }}>
        <span className={styles.tipTerm}>{title}</span>
        {lines.map((line) => (
          <span key={line} className={styles.tipLine}>
            {line}
          </span>
        ))}
      </span>
    </span>
  );
}
