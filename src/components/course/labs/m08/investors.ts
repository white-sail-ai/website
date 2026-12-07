// Module 8 lab, the pure part: the five investors, the template the learner writes to, word counts
// and the Markdown export. No React and no imports, so it can be tested with plain Node.

export type InvestorId = "long-only" | "long-short" | "quant" | "buyout" | "distressed";
export type Decision = "buy" | "short" | "pass" | "cant";

export type Investor = {
  id: InvestorId;
  /** Short label for the tab. */
  tab: string;
  name: string;
  objective: string;
  constraints: string;
  /** One investor-specific nudge, written with {company} for the learner's company. */
  nudge: string;
  lesson: { href: string; title: string };
};

export const INVESTORS: Investor[] = [
  {
    id: "long-only",
    tab: "Long-only",
    name: "Fundamental long-only (quality, value, GARP)",
    objective:
      "Owns a focused list of stocks it expects to beat a benchmark index over several years, chosen for business quality, a low price, or growth at a reasonable price (GARP).",
    constraints:
      "Can't short and borrows little or nothing; it is judged against the benchmark every quarter, so a large bet away from the index is a career risk if it goes wrong.",
    nudge:
      "Is {company} a quality compounder, a value stock or a GARP name, and which of those three investors would buy it at today's price? If {company} is a large weight in the benchmark, not owning it is a bet too.",
    lesson: { href: "/learn/strategies/fundamental-long-only", title: "Fundamental long-only" },
  },
  {
    id: "long-short",
    tab: "Long/short",
    name: "Long/short equity fund",
    objective:
      "Buys stocks it expects to do better than the market and sells short stocks it expects to do worse, aiming to earn the gap between them whichever way the market moves.",
    constraints:
      "Works within limits on gross exposure (longs plus shorts) and net exposure (longs minus shorts); every short pays a borrow fee and loses without limit if the price keeps rising.",
    nudge:
      "Would they hold {company} long against a short in a weaker peer, or short it against a stronger one? Name the peer, and say what the pair still leaves them exposed to.",
    lesson: { href: "/learn/strategies/long-short-equity", title: "Long/short equity" },
  },
  {
    id: "quant",
    tab: "Quant",
    name: "Quant fund (factors and statistical arbitrage)",
    objective:
      "Holds hundreds or thousands of small positions picked by models that rank stocks on measurable signals: factors such as value, momentum and quality, or short-lived statistical patterns.",
    constraints:
      "Needs many independent bets, low trading costs and signals that survive testing on data the model hasn't seen; one company is one row in a large matrix, rarely a story.",
    nudge:
      "Where would {company} rank on value, momentum, quality and size? Would the model be long, short or neutral, and how large could one position be? Notice that a quant may never write a thesis about a single company.",
    lesson: { href: "/learn/strategies/quant-and-algorithmic", title: "Quantitative and algorithmic" },
  },
  {
    id: "buyout",
    tab: "Buyout",
    name: "Buyout (private equity) fund",
    objective:
      "Buys control of whole companies, paid for largely with borrowed money, improves their operations and cash flow, and sells them several years later.",
    constraints:
      "Each deal must fit the fund's size and concentration limits, the debt must be serviced from the company's own cash flow, and there must be a buyer or a stock-market listing at the end.",
    nudge:
      "Compare {company}'s market value with what one fund, even with lenders and co-investors, could pay. If they can't buy the whole company, is there anything they could buy: a division, a supplier, a smaller company with a similar model?",
    lesson: { href: "/learn/strategies/private-equity-buyouts", title: "Private equity and buyouts" },
  },
  {
    id: "distressed",
    tab: "Distressed",
    name: "Distressed and special-situations investor",
    objective:
      "Buys the bonds, loans or shares of companies in financial trouble, or caught up in an event such as a restructuring, spin-off or merger, at prices that assume the worst.",
    constraints:
      "Needs a catalyst and a legal process it understands; positions are illiquid, take months or years to resolve, and pay off only if it holds the right claim (the fulcrum security).",
    nudge:
      "Is there any sign of distress at {company}? Compare cash and securities with debt, and free cash flow with debt. If there is none, is there a special situation (a large legal or regulatory case, a spin-off, a change in how it returns cash) worth trading?",
    lesson: { href: "/learn/strategies/distressed-and-special-situations", title: "Distressed and special situations" },
  },
];

export const DECISIONS: { value: Decision; label: string }[] = [
  { value: "buy", label: "Buy" },
  { value: "short", label: "Short" },
  { value: "pass", label: "Pass" },
  { value: "cant", label: "Can't own it" },
];

export const decisionLabel = (d: string) => DECISIONS.find((x) => x.value === d)?.label ?? "Not chosen yet";

/** Module 8's template, one prompt per part, in the order the lessons use. */
export const PROMPTS: { heading: string; prompt: string }[] = [
  { heading: "Thesis", prompt: "What would this investor have to believe about {company}?" },
  { heading: "Edge", prompt: "What would they need to know, or do, better than the rest of the market?" },
  { heading: "Data used", prompt: "What would they look at, and how often?" },
  { heading: "Decision", prompt: "Buy, short, pass, or can't they own it at all? Who decides, and why?" },
  { heading: "Return profile", prompt: "What return are they aiming for, over what horizon, and what does a bad outcome look like?" },
  { heading: "What would change their mind", prompt: "Name a fact or event, specific enough that you would notice it." },
];

/** The headings as a starting skeleton for an empty answer. */
export const SCAFFOLD = PROMPTS.map((p) => `${p.heading}: `).join("\n\n");

/** An answer counts as written at this many words (the template headings don't count). */
export const WRITTEN_AT = 30;

const HEADING_RE = new RegExp(`^[ \\t]*(${PROMPTS.map((p) => p.heading).join("|")}):`, "gim");

/** Words with at least one letter or digit, so bullets and dashes don't count. */
export function countWords(text: string): number {
  return (text.replace(HEADING_RE, " ").match(/\S*[A-Za-z0-9\u00C0-\u024F]\S*/g) ?? []).length;
}

/** In the download, the template headings at the start of a line become bold: "**Thesis:**". */
export const boldHeadings = (text: string) => text.replace(HEADING_RE, (m) => `**${m.trim()}**`);

export const fill = (s: string, company: string) => s.replaceAll("{company}", company);

export function isApple(company: string) {
  return /\b(apple|aapl)\b/i.test(company);
}

/** A safe file name: "Apple Inc." -> "apple-inc". */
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

export type Entry = { investor: Investor; text: string; decision: string };
export type FactLine = { label: string; value: string; period: string };

export function toMarkdown({
  company,
  date,
  entries,
  facts,
  source,
}: {
  company: string;
  /** Already formatted for people, e.g. "December 7, 2026". */
  date: string;
  entries: Entry[];
  /** Apple's figures, included when the company is Apple. */
  facts?: FactLine[];
  source?: { title: string; url: string };
}): string {
  const name = company.trim() || "the company";
  const out: string[] = [
    `# Same company, five investors: ${name}`,
    "",
    `- **Company:** ${name}`,
    `- **Date:** ${date}`,
    "- **Exercise:** Module 8 lab, Intro to Financial Markets for Engineers (WhiteSail)",
    "",
    "Each view follows the Module 8 template: thesis, edge, data used, decision, return profile, and what would change the investor's mind.",
    "",
    "## The five decisions",
    "",
    "| Investor | Decision |",
    "| --- | --- |",
    ...entries.map((e) => `| ${e.investor.name} | ${decisionLabel(e.decision)} |`),
  ];
  entries.forEach((e, i) => {
    out.push(
      "",
      `## ${i + 1}. ${e.investor.name}`,
      "",
      `*Objective:* ${e.investor.objective}`,
      "",
      `*Constraints:* ${e.investor.constraints}`,
      "",
      `**Decision:** ${decisionLabel(e.decision)}`,
      "",
      boldHeadings(e.text.trim()) || "_Not written yet._",
    );
  });
  if (facts && facts.length > 0) {
    out.push("", "## Apple figures used", "");
    for (const f of facts) out.push(`- ${f.label}: ${f.value} (${f.period})`);
    if (source) out.push("", `Source: [${source.title}](${source.url})`);
  }
  out.push("");
  return out.join("\n");
}
