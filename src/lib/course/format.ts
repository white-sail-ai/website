// Number formatting for prose, tables, charts and labs. Separate from figures.ts so the browser can
// use it without loading the data files.

export type Fmt =
  | "auto"
  | "usd"
  | "usd-b"
  | "usd-bn"
  | "usd-m"
  | "usd-t"
  | "usd-ps"
  | "pct"
  | "pp"
  | "x"
  | "num"
  | "shares-b"
  | "bps"
  | "years"
  | "year";

const grouped = (v: number, digits: number) =>
  v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Formats a number for prose. `digits` overrides the default decimals for the format. */
export function formatNumber(value: number, fmt: Fmt = "auto", unit = "", digits?: number): string {
  if (!Number.isFinite(value)) return "n/a";
  if (fmt === "auto") {
    if (unit === "USD") fmt = Math.abs(value) >= 1e12 ? "usd-t" : Math.abs(value) >= 1e9 ? "usd-b" : Math.abs(value) >= 1e6 ? "usd-m" : "usd";
    else if (unit === "USD per share") fmt = "usd-ps";
    else if (unit === "shares") fmt = "shares-b";
    else if (unit === "ratio") fmt = "pct";
    else fmt = "num";
  }
  const sign = value < 0 ? "−" : "";
  const a = Math.abs(value);
  switch (fmt) {
    case "usd":
      return `${sign}$${grouped(a, digits ?? 0)}`;
    case "usd-ps":
      return `${sign}$${grouped(a, digits ?? 2)}`;
    case "usd-m":
      return `${sign}$${grouped(a / 1e6, digits ?? 0)} million`;
    case "usd-b":
      return `${sign}$${grouped(a / 1e9, digits ?? 1)} billion`;
    case "usd-bn":
      return `${sign}$${grouped(a / 1e9, digits ?? 1)}B`;
    case "usd-t":
      return `${sign}$${grouped(a / 1e12, digits ?? 2)} trillion`;
    case "pct":
      return `${sign}${grouped(a * 100, digits ?? 1)}%`;
    case "pp":
      return `${sign}${grouped(a * 100, digits ?? 1)} percentage points`;
    case "bps":
      return `${sign}${grouped(a * 1e4, digits ?? 0)} bps`;
    case "x":
      return `${sign}${grouped(a, digits ?? 1)}x`;
    case "shares-b":
      return `${sign}${grouped(a / 1e9, digits ?? 2)} billion`;
    case "year":
      return String(Math.round(value));
    case "years":
      return `${sign}${grouped(a, digits ?? 1)} years`;
    case "num":
    default:
      return `${sign}${grouped(a, digits ?? (Number.isInteger(a) ? 0 : 2))}`;
  }
}
