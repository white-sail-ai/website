#!/usr/bin/env node
// Checks the course content without building the site: `npm run course:check`.
//
// Errors (exit 1): malformed course, module, lesson, quiz or lab files; glossary problems; <Term>s
// not in the glossary; figure keys and expressions naming data that doesn't exist; broken internal
// links; the forbidden color. Warnings: lesson structure (each lesson should have an EngineersLens,
// a WorkedExample, KeyTakeaways and a ConceptCheck), likely single-dollar math, likely hard-coded
// figures, and module time budgets. Ends with words and minutes per lesson and module.
//
// `next build` runs the same content checks (src/lib/course/content.ts and the MDX components), and
// more, but takes longer; this is the quick loop for writers.

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const DIR = path.join(ROOT, "content/course");
const rel = (f) => path.relative(ROOT, f);
const errors = [];
const warnings = [];
const err = (file, msg) => errors.push(`${rel(file)}: ${msg}`);
const warn = (file, msg) => warnings.push(`${rel(file)}: ${msg}`);
const lineOf = (text, index) => text.slice(0, index).split("\n").length;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    err(file, `could not read JSON (${e.message})`);
    return null;
  }
}

// ----- Data: which figure keys exist -----

const apple = readJson(path.join(DIR, "data/apple.json"));
const macro = readJson(path.join(DIR, "data/macro.json"));
const peers = readJson(path.join(DIR, "data/peers.json"));
function figureExists(key) {
  if (key.startsWith("macro.")) return Boolean(macro?.series?.[key.slice(6)]);
  if (key.startsWith("peers.")) {
    const [, ticker, ...rest] = key.split(".");
    return Boolean(peers?.companies?.[ticker]?.figures?.[rest.join(".")]);
  }
  return Boolean(apple?.figures?.[key]);
}
function figureValue(key) {
  if (key.startsWith("macro.")) return macro?.series?.[key.slice(6)]?.value ?? null;
  if (key.startsWith("peers.")) {
    const [, ticker, ...rest] = key.split(".");
    return peers?.companies?.[ticker]?.figures?.[rest.join(".")]?.value ?? null;
  }
  return apple?.figures?.[key]?.value ?? null;
}

// The expression language of src/lib/course/expr.ts: names, minus its functions and constants.
const FUNCTIONS = new Set(["min", "max", "abs", "sqrt", "exp", "ln", "log10", "pow", "round", "floor", "ceil", "N", "phi"]);
const CONSTANTS = new Set(["pi", "e"]);
function namesIn(expr) {
  const out = [];
  const re = /[A-Za-z_][A-Za-z0-9_.]*/g;
  let m;
  while ((m = re.exec(expr))) {
    const before = expr[m.index - 1];
    if (before && /[0-9.]/.test(before)) continue; // the e in 1e9
    const name = m[0];
    const after = expr.slice(m.index + name.length).trimStart();
    if (FUNCTIONS.has(name) && after.startsWith("(")) continue;
    if (CONSTANTS.has(name)) continue;
    out.push(name);
  }
  return out;
}

// ----- Course, modules, lessons -----

const course = readJson(path.join(DIR, "course.json"));
if (!course) finish();
for (const key of ["id", "title", "description", "organization", "outcomes", "parts", "modules", "certificate"])
  if (course[key] === undefined) err(path.join(DIR, "course.json"), `missing "${key}"`);

const LAB_KEYS = [...fs.readFileSync(path.join(ROOT, "src/components/course/labs/keys.ts"), "utf8").matchAll(/^\s+"([a-z0-9-]+)",$/gm)].map((m) => m[1]);
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function frontMatter(raw, file) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) {
    err(file, "missing the --- front matter block");
    return { data: {}, body: raw, offset: 0 };
  }
  const data = Object.fromEntries(
    m[1]
      .split(/\r?\n/)
      .map((l) => l.match(/^(\w+):\s*(.*)$/))
      .filter(Boolean)
      .map(([, k, v]) => [k, v.trim().replace(/^["'](.*)["']$/, "$1")]),
  );
  return { data, body: m[2], offset: raw.length - m[2].length };
}

function checkQuiz(file, quiz) {
  const qs = quiz.questions ?? [];
  if (qs.length !== 10) err(file, `needs exactly 10 questions, has ${qs.length}`);
  const ids = new Set();
  qs.forEach((q, i) => {
    const where = `question ${i + 1}${q.id ? ` (${q.id})` : ""}`;
    if (!q.id) err(file, `${where} has no id`);
    else if (ids.has(q.id)) err(file, `${where}: duplicate id`);
    ids.add(q.id);
    if (!["concept", "numeric", "what-if"].includes(q.kind)) err(file, `${where}: kind must be concept, numeric or what-if`);
    if (!q.prompt?.trim()) err(file, `${where} has no prompt`);
    if (!Array.isArray(q.options) || q.options.length < 3) err(file, `${where} needs at least 3 options`);
    const correct = (q.options ?? []).filter((o) => o.correct === true).length;
    if (correct !== 1) err(file, `${where} must have exactly one correct option, has ${correct}`);
    const oids = new Set((q.options ?? []).map((o) => o.id));
    if (oids.size !== (q.options ?? []).length || (q.options ?? []).some((o) => !o.id || !o.text?.trim()))
      err(file, `${where}: every option needs a unique id and text`);
    if (!q.explanation?.trim()) err(file, `${where} has no explanation`);
    for (const text of [q.prompt, q.explanation, ...(q.options ?? []).map((o) => o.text)]) mathLint(file, text ?? "", where);
  });
  const reasoning = qs.filter((q) => q.kind !== "concept").length;
  if (reasoning < 3) err(file, `needs at least 3 numeric or what-if questions, has ${reasoning}`);
}

// A lone $ followed by a letter or backslash is almost always math written with single dollars,
// which this course renders as a literal dollar sign. Math uses $$…$$.
function mathLint(file, text, where, base = 0, full = text) {
  const re = /(^|[^$\\])\$(?!\$)(?=[A-Za-z\\({])/g;
  let m;
  while ((m = re.exec(text))) {
    const line = lineOf(full, base + m.index + 1);
    warn(file, `${where ? `${where}: ` : ""}line ${line}: "${text.slice(m.index + 1, m.index + 16).replace(/\n/g, " ")}" looks like single-dollar math; write $$…$$`);
  }
}

const modules = [];
const moduleIds = new Set();
for (const folder of course.modules ?? []) {
  const mfile = path.join(DIR, folder, "module.json");
  const meta = readJson(mfile);
  if (!meta) continue;
  for (const key of ["id", "title", "part", "hours", "coreQuestion", "keyIdea", "objectives", "engineersLens", "description"])
    if (meta[key] === undefined || meta[key] === "") err(mfile, `missing "${key}"`);
  if (typeof meta.publicPreview !== "boolean") err(mfile, `"publicPreview" must be true or false`);
  if (moduleIds.has(meta.id)) err(mfile, `duplicate module id "${meta.id}"`);
  moduleIds.add(meta.id);

  const lessons = [];
  const lessonIds = new Set();
  for (const name of fs.readdirSync(path.join(DIR, folder)).filter((n) => n.endsWith(".mdx")).sort()) {
    const file = path.join(DIR, folder, name);
    const raw = fs.readFileSync(file, "utf8");
    const { data, body, offset } = frontMatter(raw, file);
    for (const key of ["id", "title", "description", "estimatedMinutes", "order"]) if (!data[key]) err(file, `front matter needs "${key}"`);
    if (data.id && !ID.test(data.id)) err(file, `id "${data.id}" must be lowercase words joined by hyphens`);
    if (data.id === "lab" || data.id === "quiz") err(file, `id "${data.id}" is reserved`);
    if (lessonIds.has(data.id)) err(file, `duplicate lesson id "${data.id}"`);
    lessonIds.add(data.id);
    lessons.push({ id: data.id, title: data.title, minutes: Number(data.estimatedMinutes), order: Number(data.order), file, raw, body, offset });
  }
  lessons.sort((a, b) => a.order - b.order);

  const qfile = path.join(DIR, folder, "quiz.json");
  let quiz = null;
  if (fs.existsSync(qfile)) {
    quiz = readJson(qfile);
    if (quiz) checkQuiz(qfile, quiz);
  } else if (lessons.length) err(qfile, "every module with lessons needs a quiz.json");

  const lfile = path.join(DIR, folder, "lab.json");
  let lab = null;
  if (fs.existsSync(lfile)) {
    lab = readJson(lfile);
    if (lab) {
      for (const key of ["title", "estimatedMinutes", "intro"]) if (!lab[key]) err(lfile, `missing "${key}"`);
      if (!lab.interactive && !lab.notebook) err(lfile, "a lab needs an interactive, a notebook, or both");
      if (lab.interactive && !LAB_KEYS.includes(lab.interactive)) err(lfile, `unknown interactive "${lab.interactive}"`);
      if (lab.notebook) {
        if (!fs.existsSync(path.join(ROOT, "public/notebooks", lab.notebook.file))) err(lfile, `notebook public/notebooks/${lab.notebook.file} does not exist`);
        for (const d of lab.notebook.data ?? [])
          if (!fs.existsSync(path.join(ROOT, "public/notebooks/data", d))) err(lfile, `notebook data public/notebooks/data/${d} does not exist`);
      }
      for (const text of [lab.intro, ...(lab.steps ?? []), ...(lab.reflection ?? [])]) mathLint(lfile, text ?? "", "");
    }
  }
  modules.push({ folder, meta, lessons, quiz, lab });
}

// ----- Glossary -----

const gfile = path.join(DIR, "glossary.json");
const glossary = readJson(gfile) ?? [];
const gids = new Set();
for (const t of glossary) {
  for (const key of ["id", "term", "definition", "module"]) if (!t[key]) err(gfile, `term ${t.id ?? t.term ?? "?"}: missing "${key}"`);
  if (gids.has(t.id)) err(gfile, `duplicate id "${t.id}"`);
  if (t.id && !ID.test(t.id)) err(gfile, `id "${t.id}" must be lowercase words joined by hyphens`);
  if (t.module && !moduleIds.has(t.module)) err(gfile, `term "${t.id}": unknown module "${t.module}"`);
  gids.add(t.id);
}
for (const t of glossary) for (const r of t.related ?? []) if (!gids.has(r)) err(gfile, `term "${t.id}": related term "${r}" does not exist`);

const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
function findTerm(key) {
  const k = norm(key);
  const match = (c) => {
    c = norm(c);
    return c === k || `${c}s` === k || `${c}es` === k || c === k.replace(/s$/, "");
  };
  return glossary.find((t) => t.id === k) ?? glossary.find((t) => match(t.term) || (t.aliases ?? []).some(match));
}

// ----- Routes, for link checking -----

const routes = new Set(["/", "/blog", "/privacy", "/terms", "/learn", "/learn/glossary", "/learn/certificate"]);
for (const m of modules) {
  routes.add(`/learn/${m.meta.id}`);
  for (const l of m.lessons) routes.add(`/learn/${m.meta.id}/${l.id}`);
  if (m.lab) routes.add(`/learn/${m.meta.id}/lab`);
  if (m.quiz) routes.add(`/learn/${m.meta.id}/quiz`);
}
function checkLink(file, href, line) {
  if (!href.startsWith("/") || href.startsWith("//")) return;
  const [pathPart, hash] = href.split("#");
  const p = pathPart.replace(/\/$/, "") || "/";
  if (p.startsWith("/notebooks/") || p.startsWith("/blog/")) {
    if (!fs.existsSync(path.join(ROOT, "public", p)) && !p.startsWith("/blog/")) err(file, `line ${line}: link to missing file ${href}`);
    return;
  }
  if (!routes.has(p)) err(file, `line ${line}: broken link ${href}`);
  if (p === "/learn/glossary" && hash && !gids.has(hash)) err(file, `line ${line}: no glossary term "${hash}" for ${href}`);
}

// ----- Lessons: terms, figures, links, structure, lints, counts -----

const STRUCTURE = ["EngineersLens", "WorkedExample", "KeyTakeaways", "ConceptCheck"];
function words(body) {
  const t = body
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/<(FunctionChart|LineChart|BarChart|StatementTable)[\s\S]*?\/>/g, " ")
    .replace(/(alt|caption|expr|fmt|k|title|type|id)=("[^"]*"|\{[^}]*\})/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/[{}[\]]/g, " ");
  return (t.match(/[A-Za-z0-9][A-Za-z0-9’'$%.,-]*/g) ?? []).length;
}

const report = [];
for (const m of modules) {
  const rows = [];
  for (const l of m.lessons) {
    const { file, raw, body, offset } = l;
    // <Term>…</Term> and <Term id="…">
    for (const t of raw.matchAll(/<Term(?:\s+id="([^"]+)")?\s*>([\s\S]*?)<\/Term>/g)) {
      const key = t[1] ?? t[2].replace(/<[^>]+>/g, "");
      if (!findTerm(key)) err(file, `line ${lineOf(raw, t.index)}: <Term> "${key}" is not in the glossary`);
    }
    // Figures and expressions
    for (const f of raw.matchAll(/<(Apple|Macro|Peer)\s+k="([^"]+)"/g)) {
      const key = f[1] === "Macro" ? `macro.${f[2]}` : f[1] === "Peer" ? `peers.${f[2]}` : f[2];
      if (!figureExists(key)) err(file, `line ${lineOf(raw, f.index)}: no figure "${key}"`);
    }
    for (const c of raw.matchAll(/<Calc\s+expr="([^"]+)"/g))
      for (const n of namesIn(c[1])) if (!figureExists(n)) err(file, `line ${lineOf(raw, c.index)}: <Calc> names unknown figure "${n}"`);
    for (const k of raw.matchAll(/\bk:\s*"([^"]+)"/g)) if (!figureExists(k[1])) err(file, `line ${lineOf(raw, k.index)}: no figure "${k[1]}"`);
    // Links
    for (const a of raw.matchAll(/\]\((\/[^)\s]*)\)|href="(\/[^"]*)"/g)) checkLink(file, a[1] ?? a[2], lineOf(raw, a.index));
    // Structure
    for (const c of STRUCTURE) if (!raw.includes(`<${c}`)) warn(file, `has no <${c}> (every lesson should)`);
    // Single-dollar math, in prose only (math blocks and JSX props are fine)
    mathLint(file, body.replace(/\$\$[\s\S]*?\$\$/g, (s) => " ".repeat(s.length)), "", offset, raw);
    // Large dollar amounts typed into prose are probably real figures that belong in the data files
    for (const h of body.matchAll(/\$\d[\d,.]*\s*(billion|million|trillion|bn)\b/gi))
      warn(file, `line ${lineOf(raw, offset + h.index)}: "${h[0]}" looks like a hard-coded figure; use <Apple>, <Calc> or say it's hypothetical`);
    const w = words(body);
    if (w < 1400 || w > 2700) warn(file, `${w} words; lessons should be about 1,500 to 2,500`);
    rows.push({ id: l.id, words: w, minutes: l.minutes });
  }
  report.push({ m, rows });
}

// ----- The forbidden color -----

function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", ".next", "out", ".git"].includes(entry.name)) scan(f);
    } else if (/\.(tsx?|css|mdx?|json|ipynb|py|mjs|svg)$/.test(entry.name)) {
      const text = fs.readFileSync(f, "utf8");
      const i = text.search(/#9a5b0b/i);
      if (i >= 0 && !f.endsWith("validate.mjs")) err(f, `line ${lineOf(text, i)}: uses the forbidden color #9A5B0B`);
    }
  }
}
for (const d of ["src", "content", "public/notebooks"]) scan(path.join(ROOT, d));

// ----- Report -----

let courseWords = 0;
let courseMinutes = 0;
console.log("\nModule                          lessons   words   reading  lab  quiz  total   budget");
for (const { m, rows } of report) {
  const w = rows.reduce((s, r) => s + r.words, 0);
  const reading = rows.reduce((s, r) => s + r.minutes, 0);
  const lab = m.lab?.estimatedMinutes ?? 0;
  const quiz = m.quiz ? (m.quiz.estimatedMinutes ?? 15) : 0;
  const total = reading + lab + quiz;
  const budget = Math.round(m.meta.hours * 60);
  courseWords += w;
  courseMinutes += total;
  console.log(
    `${String(m.meta.number).padStart(2)} ${m.meta.id.padEnd(28)} ${String(rows.length).padStart(5)} ${String(w).padStart(8)} ${String(reading).padStart(8)} ${String(lab).padStart(4)} ${String(quiz).padStart(5)} ${String(total).padStart(6)} ${String(budget).padStart(8)}`,
  );
  if (rows.length && Math.abs(total - budget) > budget * 0.25) warn(path.join(DIR, m.folder, "module.json"), `${total} minutes of content against a ${budget}-minute budget`);
}
console.log(`${"".padEnd(37)} ${String(courseWords).padStart(8)} ${"".padStart(25)} ${String(courseMinutes).padStart(6)} min (${(courseMinutes / 60).toFixed(1)} h)\n`);
if (process.argv.includes("--lessons"))
  for (const { m, rows } of report) for (const r of rows) console.log(`  ${m.meta.id}/${r.id}: ${r.words} words, ${r.minutes} min`);

void figureValue;
finish();

function finish() {
  for (const w of warnings) console.log(`warning  ${w}`);
  for (const e of errors) console.log(`error    ${e}`);
  console.log(`\n${errors.length} errors, ${warnings.length} warnings`);
  process.exit(errors.length ? 1 : 0);
}
