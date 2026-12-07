// Module 10 lab, the pure part: the memo's six sections, the strategy lenses from Module 8, the
// self-review checklist, word counts, the preview's blocks and the Markdown export. No React and no
// imports, so it can be tested with plain Node.

export type SectionId = "company-and-lens" | "business" | "valuation" | "risks" | "decision" | "ai";

export type Section = {
  id: SectionId;
  number: number;
  title: string;
  /** One line: what the section is for. */
  purpose: string;
  prompts: string[];
  /** Target length in words, [low, high]. */
  target: [number, number];
};

export const SECTIONS: Section[] = [
  {
    id: "company-and-lens",
    number: 1,
    title: "Company and strategy lens",
    purpose: "Why this company, and why you are looking at it as this kind of investor.",
    prompts: [
      "What does the company do, in one sentence someone outside finance would follow?",
      "Which Module 8 lens are you using, and what does that investor care about most: horizon, data, edge, constraints?",
      "The thesis in one or two sentences: what you believe that the price doesn't yet reflect, or why there is nothing to do.",
    ],
    target: [80, 150],
  },
  {
    id: "business",
    number: 2,
    title: "Business and financials",
    purpose: "How the company makes money, in numbers, each with a source and a date.",
    prompts: [
      "Where does revenue come from (segments, products, regions), and how fast is each part growing?",
      "What are the gross and operating margins, and what drives them?",
      "How much free cash flow does it generate, and where does that cash go: reinvestment, acquisitions, dividends, buybacks?",
      "The balance sheet in one line: cash and securities against debt.",
    ],
    target: [150, 250],
  },
  {
    id: "valuation",
    number: 3,
    title: "Valuation, two ways",
    purpose: "Two independent estimates of value, compared with the price, and what moves them.",
    prompts: [
      "Method one (for example a DCF): the main inputs and the value per share it gives.",
      "Method two (for example EV/EBITDA or P/E against peers you name): the multiple you used and the value it gives.",
      "Why do the two differ, and which do you trust more for this company?",
      "The two or three assumptions that drive the answer, and how far value moves when each changes. A small sensitivity table is ideal.",
      "The share price, with its date, and what it implies the market is assuming.",
    ],
    target: [150, 300],
  },
  {
    id: "risks",
    number: 4,
    title: "Macro and risk exposures, and one hedge",
    purpose: "What could hurt the thesis from outside the company and inside it, and one concrete way to limit it.",
    prompts: [
      "Macro exposures: interest rates, currencies, the economic cycle, particular countries. Say which way each one cuts.",
      "Company risks: customers, suppliers, competitors, regulation, a key product or person.",
      "One hedge: the instrument (a put option, a short in a peer or an index, a currency forward), what it protects against, and roughly what it costs.",
    ],
    target: [100, 200],
  },
  {
    id: "decision",
    number: 5,
    title: "Recommendation",
    purpose: "Invest, pass or watch, and the three things that would change the decision.",
    prompts: [
      "The recommendation in one sentence, with a horizon (and, if you invest, a rough position size).",
      "Three facts or events that would change it, each specific enough that someone else could tell when it has happened: a number, a date, a filing.",
      "Which of the three would you expect to see first if you are wrong?",
    ],
    target: [80, 150],
  },
  {
    id: "ai",
    number: 6,
    title: "Where AI helped and where it was wrong",
    purpose: "An honest log of the tools you used, what they did well, and what you had to fix.",
    prompts: [
      "Which tools did you use, and for which steps: reading the filing, building the model, drafting?",
      "Where did they save you the most time?",
      "Where were they wrong (a number that didn't match the filing, a stale figure, an invented source, a confident but poor assumption), and how did you catch it?",
    ],
    target: [80, 150],
  },
];

/** The total target, from the sections': [low, high]. */
export const TOTAL_TARGET: [number, number] = [
  SECTIONS.reduce((s, x) => s + x.target[0], 0),
  SECTIONS.reduce((s, x) => s + x.target[1], 0),
];

/** Module 8's strategies, as lenses for the memo. */
export const LENSES: { value: string; label: string }[] = [
  { value: "fundamental-long-only", label: "Fundamental long-only (quality, value, GARP)" },
  { value: "long-short-equity", label: "Long/short equity" },
  { value: "thematic-macro", label: "Thematic and global macro" },
  { value: "quant", label: "Quantitative and algorithmic" },
  { value: "venture-capital", label: "Venture capital" },
  { value: "buyout", label: "Private equity and buyouts" },
  { value: "m-and-a", label: "M&A (strategic or financial buyer)" },
  { value: "distressed", label: "Distressed and special situations" },
  { value: "private-credit", label: "Private credit and direct lending" },
];

export type Recommendation = "invest" | "pass" | "watch";
export const RECOMMENDATIONS: { value: Recommendation; label: string }[] = [
  { value: "invest", label: "Invest" },
  { value: "pass", label: "Pass" },
  { value: "watch", label: "Watch" },
];

export const lensLabel = (v: string) => LENSES.find((l) => l.value === v)?.label ?? "";
export const recommendationLabel = (v: string) => RECOMMENDATIONS.find((r) => r.value === v)?.label ?? "";

/** The self-review checklist. Ids are stored in progress.capstone.checklist, so keep them stable. */
export const CHECKLIST: { id: string; text: string }[] = [
  { id: "sources-dated", text: "Every number has a source and a date (the filing and period, or the page and day it was read)." },
  { id: "thesis-short", text: "The thesis fits in one or two sentences, and the lens explains why this investor would care." },
  { id: "how-it-makes-money", text: "Section 2 says how the company makes money and what drives its margins and cash flow, not only how big it is." },
  { id: "two-methods", text: "I valued the company two independent ways and explained why the answers differ." },
  { id: "key-assumptions", text: "I stated the two or three assumptions that drive the valuation and showed how value moves with them." },
  { id: "price-dated", text: "I compared my value with the share price, dated the price, and said what the price implies." },
  { id: "thesis-wrong", text: "I named at least one way the thesis is wrong, and what it would cost." },
  { id: "exposures-specific", text: "The macro and risk exposures are specific to this company (which rate, which currency, which customer or supplier)." },
  { id: "hedge-concrete", text: "The hedge names an instrument, what it protects against and roughly what it costs." },
  { id: "triggers-observable", text: "The recommendation and the three triggers are specific and observable: someone else could tell when one has happened." },
  { id: "ai-checked", text: "I checked every figure an AI tool gave me against the filing, and recorded the ones that were wrong." },
  { id: "public-only", text: "Everything in the memo comes from public information." },
  { id: "five-minutes", text: "Someone could read it in five minutes: no section runs far past its target length." },
];

/** Words with at least one letter or digit, so bullets and dashes don't count. */
export function countWords(text: string): number {
  return (text.match(/\S*[A-Za-z0-9À-ɏ]\S*/g) ?? []).length;
}

export type LengthStatus = { kind: "empty" | "short" | "on" | "long"; text: string };

export function lengthStatus(words: number, [low, high]: [number, number]): LengthStatus {
  if (words === 0) return { kind: "empty", text: "not started" };
  if (words < low) return { kind: "short", text: "below the target" };
  if (words <= high) return { kind: "on", text: "within the target" };
  return { kind: "long", text: "over the target: cut what doesn't change the decision" };
}

// ----- Preview -----

export type Inline = { text: string; strong: boolean };
export type Block = { kind: "p"; lines: Inline[][] } | { kind: "ul" | "ol"; items: Inline[][] };

const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;

/** **bold** becomes strong; everything else stays as typed. */
export function inline(text: string): Inline[] {
  return text
    .split(/(\*\*[^*\n]+\*\*)/)
    .filter((part) => part !== "")
    .map((part) => (/^\*\*[^*\n]+\*\*$/.test(part) ? { text: part.slice(2, -2), strong: true } : { text: part, strong: false }));
}

/** Paragraphs (split on blank lines) and simple bullet or numbered lists, for the preview. */
export function toBlocks(text: string): Block[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((chunk) => chunk.split("\n").filter((l) => l.trim() !== ""))
    .filter((lines) => lines.length > 0)
    .map((lines): Block => {
      if (lines.every((l) => BULLET.test(l))) return { kind: "ul", items: lines.map((l) => inline(l.replace(BULLET, ""))) };
      if (lines.every((l) => NUMBERED.test(l))) return { kind: "ol", items: lines.map((l) => inline(l.replace(NUMBERED, ""))) };
      return { kind: "p", lines: lines.map((l) => inline(l.trim())) };
    });
}

// ----- Dates, titles, files -----

/** "2026-12-07" -> "December 7, 2026" (the date as typed, with no time-zone shift). */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return iso.trim();
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/** Today in the learner's time zone, as YYYY-MM-DD. Call from an event handler, not during render. */
export function todayIso(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function memoTitle(company: string, ticker: string) {
  const c = company.trim() || "[company]";
  const t = ticker.trim().toUpperCase();
  return `Investment memo: ${c}${t ? ` (${t})` : ""}`;
}

export function fileSlug(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/[\s_-]+/g, "-")
      .slice(0, 60) || "company"
  );
}

// ----- Markdown -----

export type Memo = {
  company: string;
  ticker: string;
  /** YYYY-MM-DD, or empty. */
  date: string;
  author: string;
  lens: string;
  recommendation: string;
  sections: Record<SectionId, string>;
};

export function toMarkdown(memo: Memo, checklist: Record<string, boolean>, fallbackDate: string): string {
  const out: string[] = [`# ${memoTitle(memo.company, memo.ticker)}`, ""];
  out.push(`- **Date:** ${formatDate(memo.date || fallbackDate)}`);
  if (memo.author.trim()) out.push(`- **Author:** ${memo.author.trim()}`);
  out.push(`- **Strategy lens:** ${lensLabel(memo.lens) || "_not chosen_"}`);
  out.push(`- **Recommendation:** ${recommendationLabel(memo.recommendation) || "_not chosen_"}`);
  for (const s of SECTIONS) {
    out.push("", `## ${s.number}. ${s.title}`, "", memo.sections[s.id].trim() || "_Not written yet._");
  }
  const done = CHECKLIST.filter((c) => checklist[c.id]).length;
  out.push("", "## Self-review checklist", "");
  for (const c of CHECKLIST) out.push(`- [${checklist[c.id] ? "x" : " "}] ${c.text}`);
  out.push(
    "",
    `${done} of ${CHECKLIST.length} checked.`,
    "",
    "---",
    "",
    "_Written with the investment-memo template from Intro to Financial Markets for Engineers (WhiteSail), Module 10._",
    "",
  );
  return out.join("\n");
}
