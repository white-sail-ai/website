// Every number the course prints about a real company or the economy comes through here, from
// content/course/data/*.json. Used by the lesson components (<Apple>, <Calc>, <Macro>) on the server
// and by the labs in the browser.
import apple from "../../../content/course/data/apple.json";
import macro from "../../../content/course/data/macro.json";
import peers from "../../../content/course/data/peers.json";
import { evaluate } from "./expr";

export type Figure = {
  key: string;
  label: string;
  value: number | null;
  /** A figure that is words, not a number, such as a credit rating ("unit": "text" in the data). */
  text?: string;
  unit: string;
  period: string;
  asOf?: string | null;
  concept?: string;
  status: string;
  source?: { title: string; url: string; filed?: string | null };
  note?: string;
};

type AppleFigure = {
  label: string;
  value: number | string | null;
  unit: string;
  period: string;
  asOf?: string;
  concept?: string;
  source?: string;
  status: string;
  howToSource?: string;
};

type MacroSeries = {
  label: string;
  fredId?: string;
  units: string;
  frequency?: string;
  value: number | null;
  asOf: string | null;
  status: string;
  url: string;
  note?: string;
};

/** A peer figure from the 10-K, or a market value with its own period and source. */
type PeerFigure = {
  value: number | null;
  unit?: string;
  concept?: string;
  asOf?: string;
  period?: string;
  note?: string;
  status?: string;
  source?: { title: string; url: string };
};

/** "2026-09-01" as "September 2026", for monthly series. */
const monthOf = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const appleFigures = apple.figures as Record<string, AppleFigure>;
const appleSources = apple.sources as Record<string, { title: string; url: string; filed?: string | null }>;
const fiscalPeriods = apple.periods as Record<string, { label: string; start: string; end: string; months: string }>;
const macroSeries = macro.series as Record<string, MacroSeries>;
const peerCompanies = peers.companies as unknown as Record<
  string,
  { name: string; fiscalYearEnd: string; source: { title: string; url: string; filed: string }; figures: Record<string, PeerFigure> }
>;

export const applePeriods = fiscalPeriods;
export const appleMeta = { company: apple.company, ticker: apple.ticker, fiscalYearNote: apple.fiscalYearNote };

/**
 * Finds a figure by key. Apple figures use their own keys ("revenue.FY2026"); macro series are
 * "macro.<FRED id>"; peers are "peers.<TICKER>.<field>".
 */
export function getFigure(key: string): Figure | undefined {
  if (key.startsWith("macro.")) {
    const s = macroSeries[key.slice(6)];
    if (!s) return undefined;
    // FRED percents are stored as percents; expressions get them as decimals.
    const isPercent = s.units.startsWith("percent");
    return {
      key,
      label: s.label,
      value: s.value === null ? null : isPercent ? s.value / 100 : s.value,
      unit: isPercent ? "ratio" : s.units,
      period: !s.asOf ? "as-of date to be set" : s.frequency === "monthly" ? `for ${monthOf(s.asOf)}` : `on ${s.asOf}`,
      asOf: s.asOf,
      concept: s.fredId ? `FRED ${s.fredId}` : undefined,
      status: s.status,
      source: { title: `FRED series ${s.fredId ?? key}`, url: s.url },
      note: s.note,
    };
  }
  if (key.startsWith("peers.")) {
    const [, ticker, ...rest] = key.split(".");
    const company = peerCompanies[ticker];
    const f = company?.figures[rest.join(".")];
    if (!company || !f) return undefined;
    return {
      key,
      label: `${company.name}: ${rest.join(".")}`,
      value: f.value,
      unit: f.unit ?? "USD",
      period: f.period ?? `fiscal year ended ${company.fiscalYearEnd}`,
      asOf: f.asOf,
      concept: f.concept,
      status: f.status ?? "SEC",
      source: f.source ?? company.source,
      note: f.note,
    };
  }
  const f = appleFigures[key];
  if (!f) return undefined;
  const src = f.source ? appleSources[f.source] : undefined;
  const period = fiscalPeriods[f.period];
  return {
    key,
    label: f.label,
    value: typeof f.value === "number" ? f.value : null,
    text: typeof f.value === "string" ? f.value : undefined,
    unit: f.unit,
    period: period ? `${period.label} (${period.months})` : f.period,
    asOf: f.asOf,
    concept: f.concept,
    status: f.status,
    source: src,
    note: f.howToSource,
  };
}

export function hasFigure(key: string) {
  return getFigure(key) !== undefined;
}

/** For expressions: a figure's value, null if it still needs verifying, undefined if unknown. */
export function lookupFigure(name: string): number | null | undefined {
  return getFigure(name)?.value;
}

export function calc(expr: string, vars?: Record<string, number>) {
  return evaluate(expr, lookupFigure, vars);
}

export { formatNumber, type Fmt } from "./format";
