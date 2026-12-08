#!/usr/bin/env node
// Writes docs/course/VERIFY.md: every item in the course that a person must fact-check, with its file
// and line. Run it after editing content: `npm run course:verify`.
//
// It collects:
//  - figures in content/course/data/*.json still marked "status": "VERIFY" (no value yet);
//  - companies in ai-landscape.json (all VERIFY until reviewed);
//  - <Verify note="…"> claims in lessons (dates, events, market facts that aren't in the data files);
//  - lessons that print a figure that has no value yet;
//  - "verify" notes on quiz questions and labs;
//  - comments containing "VERIFY:" anywhere in the course's source, lessons and notebooks.
// SEC-sourced figures are listed as a count with their filings: they come straight from EDGAR's
// XBRL data, so spot-checking against the filing is enough. Market figures (fetch-market.py) are
// listed the same way, with their sources.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const DIR = path.join(ROOT, "content/course");
const OUT = path.join(ROOT, "docs/course/VERIFY.md");
const rel = (f) => path.relative(ROOT, f);
const lineOf = (text, index) => text.slice(0, index).split("\n").length;
const read = (f) => fs.readFileSync(f, "utf8");
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
/** Line of the first occurrence of `needle` in `text` at or after `from`. */
const findLine = (text, needle, from = 0) => {
  const i = text.indexOf(needle, from);
  return i < 0 ? null : lineOf(text, i);
};

const sections = [];
const counts = {};
const add = (title, intro, header, rows) => {
  counts[title] = rows.length;
  if (!rows.length) return;
  sections.push(`## ${title}\n\n${intro}\n\n| ${header.join(" | ")} |\n| ${header.map(() => "---").join(" | ")} |\n${rows.map((r) => `| ${r.map(cell).join(" | ")} |`).join("\n")}\n`);
};

// ----- Data files -----

const appleFile = path.join(DIR, "data/apple.json");
const appleText = read(appleFile);
const apple = JSON.parse(appleText);
const appleRows = [];
let secCount = 0;
let marketCount = 0;
const marketSources = new Set();
for (const [key, f] of Object.entries(apple.figures)) {
  if (f.status === "VERIFY" || f.value === null)
    appleRows.push([key, f.label, f.howToSource ?? "", `${rel(appleFile)}:${findLine(appleText, `"${key}"`)}`]);
  else if (f.status === "MARKET") {
    marketCount++;
    marketSources.add(f.source);
  } else secCount++;
}
add(
  "Apple figures without a value",
  "Market data the SEC filings don't contain. Each needs a dated value and a source; until then lessons show “[VERIFY]” in development and “[figure pending]” in production.",
  ["Key", "Figure", "How to source", "Where"],
  appleRows,
);

const macroFile = path.join(DIR, "data/macro.json");
const macroText = read(macroFile);
const macro = JSON.parse(macroText);
add(
  "Macro series",
  "FRED series the lessons cite. Fill in `value` and `asOf` from the FRED series page.",
  ["FRED id", "Series", "Units", "Where"],
  Object.entries(macro.series)
    .filter(([, s]) => s.status === "VERIFY" || s.value === null)
    .map(([id, s]) => [id, s.label, s.units, `${rel(macroFile)}:${findLine(macroText, `"${id}"`)}`]),
);

const peersFile = path.join(DIR, "data/peers.json");
const peersText = read(peersFile);
const peers = JSON.parse(peersText);
const peerRows = [];
let peerSec = 0;
for (const [ticker, c] of Object.entries(peers.companies)) {
  const start = peersText.indexOf(`"${ticker}"`);
  for (const [field, f] of Object.entries(c.figures)) {
    if (f.status === "VERIFY" || f.value === null)
      peerRows.push([`${ticker}.${field}`, f.note ?? "", `${rel(peersFile)}:${findLine(peersText, `"${field}"`, start)}`]);
    else if (f.status === "MARKET") marketCount++;
    else peerSec++;
  }
}
add("Peer figures without a value", "Comparable companies' market values, which need a dated quote.", ["Key", "Note", "Where"], peerRows);

const aiFile = path.join(DIR, "data/ai-landscape.json");
const aiText = read(aiFile);
const ai = JSON.parse(aiText);
const aiRows = [];
for (const c of ai.categories)
  for (const co of c.companies)
    if (co.status !== "OK") aiRows.push([c.title, co.name, co.url, co.description, `${rel(aiFile)}:${findLine(aiText, `"${co.name}"`)}`]);
add(
  "AI landscape (Module 9)",
  `Check each company's name, one-line description and URL against its own site, then set \`"status": "OK"\`. Last reviewed: ${ai.lastReviewed}; refresh ${ai.reviewCadence}.`,
  ["Category", "Company", "URL", "Description", "Where"],
  aiRows,
);

// ----- Lessons -----

const nullKeys = new Set([
  ...appleRows.map((r) => r[0]),
  ...Object.entries(macro.series)
    .filter(([, s]) => s.value === null)
    .map(([id]) => `macro.${id}`),
  ...peerRows.map((r) => `peers.${r[0]}`),
]);
const claimRows = [];
const pendingRows = [];
const course = JSON.parse(read(path.join(DIR, "course.json")));
for (const folder of course.modules) {
  const dir = path.join(DIR, folder);
  for (const name of fs.readdirSync(dir).filter((n) => n.endsWith(".mdx")).sort()) {
    const file = path.join(dir, name);
    const text = read(file);
    for (const m of text.matchAll(/<Verify\s+note=("([^"]*)"|\{`([^`]*)`\})\s*>([\s\S]*?)<\/Verify>/g))
      claimRows.push([`${rel(file)}:${lineOf(text, m.index)}`, m[2] ?? m[3], m[4].replace(/<[^>]+>/g, "").slice(0, 160)]);
    for (const m of text.matchAll(/<(Apple|Macro|Peer)\s+k="([^"]+)"/g)) {
      const key = m[1] === "Macro" ? `macro.${m[2]}` : m[1] === "Peer" ? `peers.${m[2]}` : m[2];
      if (nullKeys.has(key)) pendingRows.push([`${rel(file)}:${lineOf(text, m.index)}`, key]);
    }
    for (const m of text.matchAll(/(?:expr|k)[=:]\s*"([^"]+)"/g))
      for (const n of m[1].match(/[A-Za-z_][A-Za-z0-9_.]*/g) ?? [])
        if (nullKeys.has(n)) pendingRows.push([`${rel(file)}:${lineOf(text, m.index)}`, n]);
  }
}
add(
  "Claims in lessons",
  "Facts in lesson text that aren't in the data files (dates, events, rules, market statistics), marked with `<Verify note=\"…\">`. Check each against the source the note names.",
  ["Where", "What to check", "Text"],
  claimRows,
);
add(
  "Lessons printing a figure that has no value yet",
  "These show as “[figure pending]” until the figure is filled in above.",
  ["Where", "Figure"],
  pendingRows,
);

// ----- Quizzes and labs: "verify" notes -----

const jsonRows = [];
for (const folder of course.modules) {
  for (const name of ["quiz.json", "lab.json"]) {
    const file = path.join(DIR, folder, name);
    if (!fs.existsSync(file)) continue;
    const text = read(file);
    for (const m of text.matchAll(/"verify":\s*"((?:[^"\\]|\\.)*)"/g)) jsonRows.push([`${rel(file)}:${lineOf(text, m.index)}`, JSON.parse(`"${m[1]}"`)]);
  }
}
add("Claims in quizzes and labs", "Marked with a `\"verify\"` note on the question or lab.", ["Where", "What to check"], jsonRows);

// ----- VERIFY: comments in source, lessons and notebooks -----

const commentRows = [];
function scan(dir, test) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(f, test);
    else if (test(entry.name)) {
      const text = read(f);
      // Only in comments: // VERIFY: …, /* VERIFY: … */, {/* VERIFY: … */} or # VERIFY: … (notebooks).
      for (const m of text.matchAll(/(?:\/\/|\/\*|#)[^\n]*?VERIFY:\s*([^\n"*\\]+)/g)) commentRows.push([`${rel(f)}:${lineOf(text, m.index)}`, m[1].replace(/\s*\*\/?\s*$/, "").trim()]);
    }
  }
}
scan(path.join(ROOT, "src/components/course"), (n) => /\.(tsx?|css)$/.test(n));
scan(path.join(ROOT, "src/app/learn"), (n) => /\.tsx?$/.test(n));
scan(DIR, (n) => /\.mdx$/.test(n));
scan(path.join(ROOT, "public/notebooks"), (n) => /\.(ipynb|py)$/.test(n));
add("Marked in code, lessons and notebooks", "Comments containing `VERIFY:`.", ["Where", "What to check"], commentRows);

// ----- Write -----

const link = (s) => `- [${s.title}](${s.url})${s.filed ? `, filed ${s.filed}` : ""}`;
const sources = Object.entries(apple.sources)
  .filter(([id]) => !marketSources.has(id))
  .map(([, s]) => link(s));
const fredCount = Object.values(macro.series).filter((s) => s.status !== "VERIFY" && s.value !== null).length;
const total = Object.values(counts).reduce((a, b) => a + b, 0);
const md = `# Fact-check list

Generated by \`npm run course:verify\` (scripts/course/verify-report.mjs). Don't edit by hand: fix the
item at its source, then run the script again.

**${total} items to check.** ${Object.entries(counts)
  .filter(([, n]) => n)
  .map(([t, n]) => `${t}: ${n}`)
  .join("; ")}.

## What doesn't need checking item by item

- **${secCount} Apple figures** come straight from SEC EDGAR's XBRL data for these filings (scripts/course/fetch-sec.py).
  Spot-check a few against the filings themselves:
${sources.map((s) => `  ${s}`).join("\n")}
- **${peerSec} peer-company figures** come the same way from each company's latest 10-K (see content/course/data/peers.json).
- **${marketCount + fredCount} market figures** for ${apple.marketAsOf ?? "the as-of date"} (share prices, beta, implied volatility,
  rates and the equity risk premium) come from scripts/course/fetch-market.py and these sources; rerun it to refresh them:
${[...marketSources].map((id) => `  ${link(apple.sources[id])}`).join("\n")}
  - [FRED](https://fred.stlouisfed.org/), ${fredCount} series in content/course/data/macro.json
- Numbers in lessons computed with \`<Calc>\` are derived from those figures, and hypothetical numbers in
  examples (a $1,000 note, a 4% assumed rate) are labeled as assumptions in the text.

${sections.join("\n")}`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, md);
console.log(`Wrote ${rel(OUT)}: ${total} items.`);
