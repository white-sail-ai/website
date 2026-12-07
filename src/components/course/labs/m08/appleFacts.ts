import { applePeriods, calc, formatNumber, getFigure, type Fmt } from "@/lib/course/figures";

// The handful of Apple figures the five investors reason from, read from content/course/data/apple.json
// (never typed in). Computed once, at module level: the data is static.

/** The latest fiscal year in the data ("FY2024" < "FY2025" < "FY2026" sorts correctly). */
export const FY = Object.keys(applePeriods).sort().at(-1) ?? "FY2026";

export type Fact = {
  id: string;
  label: string;
  value: string;
  /** Short, for the panel: "Fiscal 2026", "at Sep 26, 2026". */
  period: string;
  /** With the fiscal year's dates, for the download: "Fiscal 2026 (Sep 28, 2025 – Sep 26, 2026)". */
  periodLong: string;
  how?: string;
};

function shortDate(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "Fiscal 2026" (or with its dates, when long) for a flow; "at Sep 26, 2026" for a balance. */
function periodOf(key: string, kind: "year" | "at" | "asOf", long = false) {
  const f = getFigure(key);
  if (!f) return "";
  if (kind === "year") return long ? f.period : (applePeriods[key.split(".").at(-1) ?? ""]?.label ?? f.period);
  if (f.asOf) return `${kind === "at" ? "at" : "as of"} ${shortDate(f.asOf)}`;
  return f.period;
}

function fact(id: string, label: string, expr: string, fmt: Fmt, periodKey: string, kind: "year" | "at" | "asOf", how?: string): Fact {
  let v: number | null = null;
  try {
    v = calc(expr);
  } catch {
    v = null;
  }
  return {
    id,
    label,
    value: v === null || !Number.isFinite(v) ? "[figure pending]" : formatNumber(v, fmt),
    period: periodOf(periodKey, kind),
    periodLong: periodOf(periodKey, kind, true),
    how,
  };
}

export const APPLE_FACTS: Fact[] = [
  fact("revenue", "Revenue", `revenue.${FY}`, "usd-b", `revenue.${FY}`, "year"),
  fact("op-margin", "Operating margin", `operatingIncome.${FY} / revenue.${FY}`, "pct", `revenue.${FY}`, "year", "Operating income ÷ revenue"),
  fact("fcf", "Free cash flow", `cfo.${FY} - capex.${FY}`, "usd-b", `cfo.${FY}`, "year", "Cash from operations minus capital expenditure"),
  fact(
    "cash",
    "Cash and marketable securities",
    `cash.${FY} + securitiesCurrent.${FY} + securitiesNoncurrent.${FY}`,
    "usd-b",
    `cash.${FY}`,
    "at",
    "Cash plus current and non-current marketable securities",
  ),
  fact(
    "debt",
    "Total debt",
    `commercialPaper.${FY} + termDebtCurrent.${FY} + termDebtNoncurrent.${FY}`,
    "usd-b",
    `termDebtNoncurrent.${FY}`,
    "at",
    "Commercial paper plus current and non-current term debt",
  ),
  fact("shares", "Shares outstanding", `sharesOutstanding.${FY}`, "shares-b", `sharesOutstanding.${FY}`, "at"),
  fact("dividends", "Dividends paid", `dividendsPaid.${FY}`, "usd-b", `dividendsPaid.${FY}`, "year"),
  fact("buybacks", "Share buybacks", `buybacks.${FY}`, "usd-b", `buybacks.${FY}`, "year", "Cash spent repurchasing its own shares"),
  fact(
    "float",
    "Market value of the public float",
    "publicFloat",
    "usd-t",
    "publicFloat",
    "asOf",
    "Shares held by outside investors, at that day's price: a lower bound on the whole company's market value",
  ),
];

export const APPLE_SOURCE = getFigure(`revenue.${FY}`)?.source;
export const FY_LABEL = applePeriods[FY]?.label ?? FY;
/** "Sep 28, 2025 – Sep 26, 2026" */
export const FY_MONTHS = applePeriods[FY]?.months ?? "";
