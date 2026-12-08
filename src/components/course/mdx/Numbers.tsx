import type { ReactNode } from "react";
import { applePeriods, calc, formatNumber, getFigure, type Figure, type Fmt } from "@/lib/course/figures";
import { namesIn } from "@/lib/course/expr";
import styles from "./Mdx.module.css";
import { NumTip } from "./TermTip";

// Numbers in lessons are never typed into the prose: they come from content/course/data/ through
// these components. A figure still marked VERIFY prints as [VERIFY] in development so it can't be
// missed, and as "[figure pending]" in a production build.

const isDev = process.env.NODE_ENV !== "production";

function Pending({ label }: { label: string }) {
  return isDev ? (
    <mark className={styles.verify} title={`VERIFY: ${label}`}>
      [VERIFY]
    </mark>
  ) : (
    <span className={styles.pending} title={`${label}: pending verification`}>
      [figure pending]
    </span>
  );
}

function describe(f: Figure) {
  const parts = [`${f.label}, ${f.period}`];
  if (f.source) parts.push(`Source: ${f.source.title}${f.source.filed ? `, filed ${f.source.filed}` : ""}`);
  if (f.concept) parts.push(f.concept);
  return parts.join(". ");
}

const sourceLine = (f: Figure) => (f.source ? `Source: ${f.source.title}${f.source.filed ? `, filed ${f.source.filed}` : ""}.` : "Source: to be confirmed.");
/** The source, then any caveat the data carries (a missing month, a proxy measure). */
const tipLines = (f: Figure) => [sourceLine(f), ...(f.note && f.status !== "VERIFY" ? [f.note] : [])];

function need(key: string, where: string): Figure {
  const f = getFigure(key);
  if (!f) throw new Error(`${where}: no figure "${key}" in content/course/data (apple.json, macro.json or peers.json)`);
  return f;
}

/** One Apple figure: <Apple k="revenue.FY2026" /> prints "$478.8 billion" with its source on hover. */
export function Apple({ k, fmt = "auto", digits }: { k: string; fmt?: Fmt; digits?: number }) {
  const f = need(k, "<Apple>");
  if (f.text) {
    return (
      <NumTip value={f.text} title={`${f.label}, ${f.period}`} lines={tipLines(f)}>
        {f.text}
      </NumTip>
    );
  }
  if (f.value === null) return <Pending label={f.label} />;
  return (
    <NumTip value={String(f.value)} title={`${f.label}, ${f.period}`} lines={tipLines(f)}>
      {formatNumber(f.value, fmt, f.unit, digits)}
    </NumTip>
  );
}

/**
 * The dates of an Apple fiscal year, from apple.json: <ApplePeriod p="FY2026" /> prints
 * "September 28, 2025 to September 26, 2026". Apple's year ends on the last Saturday of September.
 */
export function ApplePeriod({ p }: { p: string }) {
  const period = applePeriods[p];
  if (!period) throw new Error(`<ApplePeriod>: no period "${p}" in apple.json`);
  const long = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  return (
    <>
      {long(period.start)} to {long(period.end)}
    </>
  );
}

/** A macro series from macro.json by FRED id: <Macro k="DGS10" />. */
export function Macro({ k, fmt = "pct", digits }: { k: string; fmt?: Fmt; digits?: number }) {
  return <Apple k={`macro.${k}`} fmt={fmt} digits={digits} />;
}

/** A peer company's figure from peers.json: <Peer k="MSFT.revenue" />. */
export function Peer({ k, fmt = "auto", digits }: { k: string; fmt?: Fmt; digits?: number }) {
  return <Apple k={`peers.${k}`} fmt={fmt} digits={digits} />;
}

/**
 * A derived number: <Calc expr="grossProfit.FY2026 / revenue.FY2026" fmt="pct" />. Names are figure
 * keys; plain numbers are fine for hypothetical inputs ("1000 / (1 + 5%)^3").
 */
export function Calc({ expr, fmt = "num", digits, unit = "" }: { expr: string; fmt?: Fmt; digits?: number; unit?: string }) {
  const names = namesIn(expr);
  for (const name of names) need(name, `<Calc expr="${expr}">`);
  const value = calc(expr);
  const figures = names.map((n) => getFigure(n)!);
  if (value === null) return <Pending label={`Calculation ${expr} uses a figure still to be verified`} />;
  const text = formatNumber(value, fmt, unit, digits);
  // Arithmetic on hypothetical inputs has nothing to source, so it reads as plain text.
  if (!figures.length) {
    return (
      <data className={styles.numPlain} value={String(value)}>
        {text}
      </data>
    );
  }
  const inputs = [...new Map(figures.map((f) => [`${f.label}|${f.period}`, `${f.label}, ${f.period}`])).values()];
  const sources = [...new Set(figures.map(sourceLine))];
  return (
    <NumTip value={String(value)} title="Calculated from" lines={[...inputs, ...sources]}>
      {text}
    </NumTip>
  );
}

/**
 * A factual claim that isn't from the data files (a date, an event, a market statistic) and needs a
 * person to check it. Renders the text as is; in development it is highlighted. The note says what
 * to check and where. scripts/course/verify-report.mjs lists every one in docs/course/VERIFY.md.
 */
export function Verify({ note, children }: { note: string; children: ReactNode }) {
  if (!note?.trim()) throw new Error("<Verify> needs a note saying what to check");
  return isDev ? (
    <span className={styles.verifyText} title={`VERIFY: ${note}`}>
      {children}
    </span>
  ) : (
    <>{children}</>
  );
}

type Row = { label?: string; k?: string; expr?: string; fmt?: Fmt; digits?: number; bold?: boolean; indent?: number };

/**
 * A financial statement excerpt from apple.json: rows of figure keys, one column per fiscal year.
 * `k: "revenue"` reads revenue.FY2026, revenue.FY2025, ...; `expr` may use {p} for the period, e.g.
 * "grossProfit.{p} / revenue.{p}".
 */
export function StatementTable({
  caption,
  periods = ["FY2026", "FY2025"],
  rows,
  fmt = "usd-m",
}: {
  caption: string;
  periods?: string[];
  rows: Row[];
  fmt?: Fmt;
}) {
  const unitLabel = fmt === "usd-m" ? "$ millions" : fmt === "usd-b" ? "$ billions" : "";
  const cell = (row: Row, period: string) => {
    if (!row.k && !row.expr) return "";
    const key = row.k ? `${row.k}.${period}` : undefined;
    const f = key ? need(key, `<StatementTable caption="${caption}">`) : undefined;
    const expr = row.expr?.replaceAll("{p}", period);
    if (expr) for (const n of namesIn(expr)) need(n, `<StatementTable caption="${caption}">`);
    const value = f ? f.value : calc(expr!);
    if (value === null) return <Pending label={f?.label ?? expr!} />;
    const rowFmt = row.fmt ?? fmt;
    // In a table the unit is in the header, so millions print as plain grouped numbers.
    const text =
      rowFmt === "usd-m"
        ? formatNumber(value / 1e6, "num", "", row.digits ?? 0)
        : rowFmt === "usd-b"
          ? formatNumber(value / 1e9, "num", "", row.digits ?? 1)
          : formatNumber(value, rowFmt, f?.unit ?? "", row.digits);
    return (
      <data value={String(value)} title={f ? describe(f) : `Computed: ${expr}`}>
        {text}
      </data>
    );
  };
  return (
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={caption}>
      <table className={styles.statement}>
        <caption>
          {caption}
          {unitLabel ? ` (${unitLabel})` : ""}
        </caption>
        <thead>
          <tr>
            <th scope="col">Line item</th>
            {periods.map((p) => (
              <th scope="col" key={p}>
                {p}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} data-bold={row.bold ? "" : undefined}>
              <td data-indent={row.indent ?? 0}>{row.label ?? (row.k ? need(`${row.k}.${periods[0]}`, "<StatementTable>").label : "")}</td>
              {periods.map((p) => (
                <td key={p}>{cell(row, p)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The Apple figures a lesson's source refers to, for its "Data sources" list. */
export function figureKeysIn(source: string): string[] {
  const keys = new Set<string>();
  for (const m of source.matchAll(/<(Apple|Macro|Peer)\s+[^>]*?k="([^"]+)"/g)) {
    keys.add(m[1] === "Macro" ? `macro.${m[2]}` : m[1] === "Peer" ? `peers.${m[2]}` : m[2]);
  }
  for (const m of source.matchAll(/expr(?:=|:\s*)"([^"]+)"/g)) {
    try {
      for (const n of namesIn(m[1].replaceAll("{p}", "FY2026"))) if (getFigure(n)) keys.add(n);
    } catch {
      // Not an expression this list can read; the component itself will report the error.
    }
  }
  for (const m of source.matchAll(/k:\s*"([^"]+)"/g)) {
    if (getFigure(`${m[1]}.FY2026`)) keys.add(`${m[1]}.FY2026`);
    else if (getFigure(m[1])) keys.add(m[1]);
  }
  return [...keys].filter((k) => getFigure(k));
}

/** The data behind a page's numbers, one list item per source, for its "Sources and credits" section. */
export function DataSourceItems({ keys }: { keys: string[] }) {
  if (!keys.length) return null;
  const figures = keys.map((k) => getFigure(k)!);
  const bySource = new Map<string, { title: string; url?: string; filed?: string | null; items: Figure[] }>();
  for (const f of figures) {
    const id = f.source?.url ?? "pending";
    if (!bySource.has(id)) bySource.set(id, { title: f.source?.title ?? "To be sourced (VERIFY)", url: f.source?.url, filed: f.source?.filed, items: [] });
    bySource.get(id)!.items.push(f);
  }
  return (
    <>
      {[...bySource.values()].map((s) => (
        <li key={s.title}>
          {s.url ? (
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
            </a>
          ) : (
            s.title
          )}
          {s.filed ? `, filed ${s.filed}` : ""}.{" "}
          {Object.entries(Object.groupBy(s.items, (f) => f.period)).map(([period, items], i) => (
            <span key={period}>
              {i > 0 && " "}
              {period[0].toUpperCase() + period.slice(1)}: {(items ?? []).map((f) => f.label).join("; ")}.
            </span>
          ))}
        </li>
      ))}
    </>
  );
}
