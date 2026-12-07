"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import styles from "./Glossary.module.css";

export type GlossaryEntry = {
  id: string;
  term: string;
  aliases: string[];
  definition: string;
  related: { id: string; term: string }[];
  module: { id: string; number: number; title: string };
};

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'");

const letterOf = (term: string) => {
  const c = fold(term).match(/[a-z0-9]/)?.[0] ?? "#";
  return /[0-9]/.test(c) ? "#" : c.toUpperCase();
};

/**
 * The glossary, filtered as you type. Every entry is in the page's HTML (for search engines and for
 * links from lessons to /learn/glossary#term); the filter only hides entries.
 */
export function GlossarySearch({ entries }: { entries: GlossaryEntry[] }) {
  const inputId = useId();
  const [query, setQuery] = useState("");

  // Arriving from a lesson's term link: clear any filter so the target is visible, then mark it.
  useEffect(() => {
    const show = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id || !entries.some((e) => e.id === id)) return;
      setQuery("");
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [entries]);

  const q = fold(query.trim());
  const shown = useMemo(
    () =>
      q
        ? entries.filter(
            (e) => fold(e.term).includes(q) || e.aliases.some((a) => fold(a).includes(q)) || fold(e.definition).includes(q),
          )
        : entries,
    [entries, q],
  );

  const groups = useMemo(() => {
    const map = new Map<string, GlossaryEntry[]>();
    for (const e of shown) {
      const l = letterOf(e.term);
      map.set(l, [...(map.get(l) ?? []), e]);
    }
    return [...map.entries()];
  }, [shown]);

  return (
    <div className={styles.glossary}>
      <div className={styles.searchRow} role="search">
        <label htmlFor={inputId} className={styles.searchLabel}>
          Search {entries.length} terms
        </label>
        <input
          id={inputId}
          type="search"
          className={styles.search}
          value={query}
          placeholder="e.g. duration, free cash flow, P/E"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className={styles.count} aria-live="polite">
          {q ? `${shown.length} ${shown.length === 1 ? "match" : "matches"}` : ""}
        </p>
      </div>

      {!q && (
        <nav aria-label="Glossary letters" className={styles.letters}>
          {groups.map(([l]) => (
            <a key={l} href={`#letter-${l}`}>
              {l}
            </a>
          ))}
        </nav>
      )}

      {shown.length === 0 && <p className={styles.empty}>No terms match &ldquo;{query}&rdquo;. Try a shorter word.</p>}

      {groups.map(([letter, list]) => (
        <section key={letter} aria-labelledby={`letter-${letter}`} className={styles.group}>
          <h2 id={`letter-${letter}`} className={styles.letter}>
            {letter}
          </h2>
          <dl className={styles.list}>
            {list.map((e) => (
              <div key={e.id} id={e.id} className={styles.entry}>
                <dt className={styles.term}>
                  {e.term}
                  {e.aliases.length > 0 && <span className={styles.aliases}> ({e.aliases.join(", ")})</span>}
                </dt>
                <dd className={styles.definition}>
                  <p>{e.definition}</p>
                  <p className={styles.meta}>
                    Covered in{" "}
                    <Link href={`/learn/${e.module.id}`}>
                      Module {e.module.number}: {e.module.title}
                    </Link>
                    {e.related.length > 0 && (
                      <>
                        {" · See also "}
                        {e.related.map((r, i) => (
                          <span key={r.id}>
                            {i > 0 && ", "}
                            <a href={`#${r.id}`} onClick={() => setQuery("")}>
                              {r.term}
                            </a>
                          </span>
                        ))}
                      </>
                    )}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
