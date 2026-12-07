"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useProgress } from "../progress/ProgressProvider";
import styles from "./Lab.module.css";

// The controls every interactive lab shares: a labelled slider, a number field, a choice of options,
// stat readouts and a download helper. Each control has a visible label, a 44px target and a value
// a screen reader announces.

export function LabPanel({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  const id = useId();
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <h2 id={id} className={styles.panelTitle}>
        {title}
      </h2>
      {note && <p className={styles.note}>{note}</p>}
      {children}
    </section>
  );
}

export function Controls({ children }: { children: ReactNode }) {
  return <div className={styles.controls}>{children}</div>;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  /** The value as shown and announced, e.g. "8.0%". */
  display: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className={styles.control}>
      <div className={styles.controlTop}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className={styles.value}>
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className={styles.range}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={display}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  hint?: string;
}) {
  const id = useId();
  const [text, setText] = useState(String(value));
  const last = useRef(value);
  // Follow outside changes (a reset, a preset) without fighting the user's typing.
  useEffect(() => {
    if (value !== last.current) {
      last.current = value;
      setText(String(value));
    }
  }, [value]);
  return (
    <div className={styles.control}>
      <label htmlFor={id} className={styles.controlTop}>
        {label}
      </label>
      <span className={styles.numberWrap}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          className={styles.number}
          value={text}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            setText(e.target.value);
            const v = Number(e.target.value);
            if (e.target.value.trim() !== "" && Number.isFinite(v)) {
              const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
              last.current = clamped;
              onChange(clamped);
            }
          }}
        />
        {suffix && <span className={styles.suffix}>{suffix}</span>}
      </span>
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}

/** A row of mutually exclusive choices, as native radios (arrow keys move between them). */
export function Choice<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  /** null: nothing chosen yet. */
  value: T | null;
  onChange: (v: T) => void;
}) {
  const name = useId();
  return (
    <fieldset className={styles.choice}>
      <legend>{legend}</legend>
      <div className={styles.choiceRow}>
        {options.map((o) => (
          <label key={o.value} className={styles.choiceOption} data-checked={value === o.value ? "" : undefined}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Readouts({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <dl className={styles.readouts} aria-label={label}>
      {children}
    </dl>
  );
}

export function Readout({ label, value, note, emphasis }: { label: string; value: ReactNode; note?: ReactNode; emphasis?: boolean }) {
  return (
    <div className={styles.readout} data-emphasis={emphasis ? "" : undefined}>
      <dt>{label}</dt>
      <dd>
        <span className={styles.readoutValue}>{value}</span>
        {note && <span className={styles.readoutNote}>{note}</span>}
      </dd>
    </div>
  );
}

/** Saves text to a file in the browser: nothing is uploaded. */
export function downloadText(filename: string, text: string, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * A piece of writing kept in this browser's course progress (so export/import carries it), saved a
 * moment after the learner stops typing.
 */
export function useDraft(key: string, initial = ""): [string, (text: string) => void, { saved: boolean }] {
  const { progress, actions } = useProgress();
  // null until the learner types here: until then, show what's stored (or the starting text).
  const [local, setLocal] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Text typed but not yet saved, so leaving the page (or this lab) mid-pause doesn't lose it.
  const pending = useRef<string | null>(null);
  const save = useRef(actions.saveDraft);
  const text = local ?? progress.drafts[key]?.text ?? initial;

  useEffect(() => {
    save.current = actions.saveDraft;
  });

  // The store writes synchronously before its first await, so a save started here lands even as
  // the page goes away.
  useEffect(() => {
    const flush = () => {
      clearTimeout(timer.current);
      if (pending.current === null) return;
      void save.current(key, pending.current);
      pending.current = null;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [key]);

  const update = (next: string) => {
    setLocal(next);
    setSaved(false);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (pending.current !== next) return;
      pending.current = null;
      await save.current(key, next);
      setSaved(true);
    }, 600);
  };
  return [text, update, { saved }];
}
