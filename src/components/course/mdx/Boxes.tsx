import { useId, type ReactNode } from "react";
import styles from "./Mdx.module.css";

// The lesson boxes. Each is a server component: plain HTML, no JavaScript in the browser.

function LensGlyph() {
  // Two brackets around a dot: an engineer's view of the idea.
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4H5v16h3M16 4h3v16h-3" />
      <circle cx="12" cy="12" r="2.6" className={styles.accent} />
    </svg>
  );
}

function ExampleGlyph() {
  // A ruled ledger page with a total line.
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
      <circle cx="17" cy="16" r="1.8" className={styles.accent} />
    </svg>
  );
}

function NoteGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </svg>
  );
}

function WarningGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3 22 20H2Z" />
      <path d="M12 10v4.5M12 17.5v.5" />
    </svg>
  );
}

/** The analogy box: the concept in terms an engineer already knows. */
export function EngineersLens({ title, children }: { title?: string; children: ReactNode }) {
  const id = useId();
  return (
    <aside className={`${styles.box} ${styles.lens}`} aria-labelledby={id}>
      <p className={styles.boxLabel} id={id}>
        <LensGlyph />
        Engineer&apos;s lens{title ? <span className="sr-only">: {title}</span> : null}
      </p>
      {title && (
        <p className={styles.boxTitle} aria-hidden="true">
          {title}
        </p>
      )}
      {children}
    </aside>
  );
}

/** A full derivation, folded open by default: the math is part of the lesson, not an extra. */
export function Derivation({ title, open = true, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className={styles.derivation} open={open}>
      <summary>
        <span className={styles.summaryText}>
          <span>Derivation</span>
          {title}
        </span>
      </summary>
      <div className={styles.derivationBody}>{children}</div>
    </details>
  );
}

/** A step-by-step calculation, usually with Apple's numbers from data/apple.json. */
export function WorkedExample({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className={`${styles.box} ${styles.example}`} aria-labelledby={id}>
      <p className={styles.boxLabel}>
        <ExampleGlyph />
        Worked example
      </p>
      <p className={styles.boxTitle} id={id}>
        {title}
      </p>
      {children}
    </section>
  );
}

export function KeyTakeaways({ children }: { children: ReactNode }) {
  return (
    <section className={`${styles.box} ${styles.takeaways}`} aria-labelledby="key-takeaways">
      <h2 id="key-takeaways">Key takeaways</h2>
      {children}
    </section>
  );
}

export function Callout({ type = "note", title, children }: { type?: "note" | "warning"; title?: string; children: ReactNode }) {
  return (
    <aside className={styles.callout} data-type={type} role="note">
      <p className={styles.boxLabel}>
        {type === "warning" ? <WarningGlyph /> : <NoteGlyph />}
        {title ?? (type === "warning" ? "Watch out" : "Note")}
      </p>
      {children}
    </aside>
  );
}

/**
 * A diagram or chart with its caption. `alt` describes what the picture shows for people who can't
 * see it; it is required, and the build fails without it.
 */
export function Figure({ caption, alt, children }: { caption?: ReactNode; alt: string; children: ReactNode }) {
  if (!alt?.trim()) throw new Error("<Figure> needs an alt description");
  return (
    <figure className={styles.figure}>
      <div className={styles.figureFrame} role="img" aria-label={alt}>
        {children}
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
