# Intro to Financial Markets for Engineers: build plan

Phase 0 output. Written after reading the repo on 2026-12-07. The course is built straight after
this plan; nothing in the constraints turned out to be impossible.

## 1. What the repo is

| Area | Found |
| --- | --- |
| Framework | Next.js **16.4.6**, **App Router** (`src/app`), React 19.3, TypeScript strict, Turbopack builds |
| Output | `next.config.ts` has `output: "export"`: plain files in `out/`, no server at request time |
| Deploy | `.github/workflows/nextjs.yml` builds on push to `main` and publishes `out/` to **GitHub Pages** at `white-sail.ai` (root of the domain, no `basePath`, no `trailingSlash`) |
| Styling | **CSS Modules** plus tokens in `src/app/globals.css`. No Tailwind, no UI library |
| Tokens | `--navy #1a3263`, `--ink #12224a`, `--cream #fcf7f3`, `--amber #fab95b`, `--paper #fbf8f1`, `--deep`, `--raised`, `--field`, `--muted`, `--rule`, `--error #8c4a06`, `--radius 10px`, `--max 1200px`, `--gutter`, `--inset`, `--ease` |
| Type | `next/font/google`: Zen Kaku Gothic Antique (display and body, `--font-zen`), Cormorant Garamond (wordmark and blog titles, `--font-cormorant`) |
| Components to reuse | `Header` (navy band, sticky, amber reading line), `SiteNav` (desktop pill nav, mobile sheet), `Footer`, `.button` / `.button-primary` / `.button-ghost`, `.sr-only`, `.hit-area`, `Dialog`, the blog's `Article` frame (readable 40rem column, uppercase tag with rule, amber list markers, amber-ringed step numbers), `Contents` (sticky rail) |
| Content today | `content/blog/*.md` read with `fs` at build time (`src/lib/posts.ts`), rendered with `react-markdown` |
| Analytics | PostHog, cookieless, through `track()` in `src/lib/analytics.ts`; nothing loads without `NEXT_PUBLIC_POSTHOG_KEY` |
| SEO today | Per-page `metadata`, OG images as static PNGs for blog posts, JSON-LD on posts. **No sitemap, no robots.txt** |
| Repo visibility | **Public** on GitHub (`white-sail-ai/website`), so "Open in Colab" links work against `main` |

## 2. Route structure

All under `src/app/learn/`, every dynamic segment with `generateStaticParams` and `dynamicParams = false`.

| URL | File | Renders |
| --- | --- | --- |
| `/learn` | `learn/page.tsx` | Landing: hero, who it's for, the 8 outcomes, course map (4 parts, 10 modules, hours), Start / Resume, overall progress, JSON-LD `Course` |
| `/learn/[module]` | `learn/[module]/page.tsx` | Module overview: core question, key idea, objectives, engineer's lens, lessons with minutes and ticks, lab, quiz |
| `/learn/[module]/[lesson]` | `learn/[module]/[lesson]/page.tsx` | Lesson: module sidebar with progress, MDX body, concept check, Mark complete & continue, prev/next |
| `/learn/[module]/lab` | `learn/[module]/lab/page.tsx` | The module's lab (interactive and/or notebook) |
| `/learn/[module]/quiz` | `learn/[module]/quiz/page.tsx` | The module quiz |
| `/learn/glossary` | `learn/glossary/page.tsx` | Searchable glossary |
| `/learn/certificate` | `learn/certificate/page.tsx` | Certificate |
| `/learn/og/[file].png` | `learn/og/[file]/route.tsx` | Build-time OG images, one per module plus one for the course, emitted as real `.png` files |
| `/sitemap.xml`, `/robots.txt` | `app/sitemap.ts`, `app/robots.ts` | Whole site, course included |

URL slugs come from `module.json` `id` and lesson front matter `id` (folder and file prefixes such as
`01-` only set order). Static `lab` and `quiz` segments win over `[lesson]`, so the validator rejects
lessons named `lab` or `quiz`.

## 3. Content format

As specified, separate from components:

```
content/course/
  course.json            title, outcomes, parts, module order, total hours, organization name
  glossary.json          [{ id, term, aliases, definition, related, module }]
  data/apple.json        every Apple figure: value, unit, fiscal period, source URL, XBRL concept
  data/peers.json        SEC fundamentals for the comps table (Module 4)
  data/macro.json        macro series by FRED ID (values marked VERIFY: FRED is unreachable here)
  data/ai-landscape.json Module 9 landscape, lastReviewed date, every entry status VERIFY
  NN-<module>/
    module.json          id, title, part, hours, coreQuestion, keyIdea, objectives, engineersLens, publicPreview
    NN-<lesson>.mdx      front matter: id, title, description, estimatedMinutes, order
    quiz.json            10 questions, kind (concept | numeric | what-if), options, one correct, explanation
    lab.json             title, minutes, intro, steps, interactive component key and/or notebook file
public/notebooks/        .ipynb files, data/*.csv (SEC data only, public domain; or synthetic)
```

**MDX pipeline.** `@mdx-js/mdx` `evaluate()` runs inside server components at build time with
`remark-gfm`, `remark-math` and `rehype-katex` (KaTeX renders to HTML + MathML at build, so no math
JavaScript ships). Spiked and confirmed under Turbopack + static export, including client components
inside MDX and JSX inside GFM table cells. I chose this over `@next/mdx` because the lessons live
outside `app/`, are discovered from the file system, and Turbopack cannot take remark plugins with
function options.

**Numbers.** Prose never contains an Apple figure. `<Apple k="revenue.FY2026" />` prints a formatted
value from `apple.json` with its period and source on hover/focus; `<Calc expr="grossProfit.FY2026 /
revenue.FY2026" fmt="pct" />` computes derived figures (margins, growth, ratios) with a small safe
expression parser, so a worked example's arithmetic is reproducible. A null value renders as
**[VERIFY]** in development. Historical facts, dates and macro statements are wrapped in
`<Verify note="…">` so they are listed for fact-checking. Each lesson ends with an auto-generated list
of the Apple figures it used and their sources.

## 4. Components

`src/components/course/`:

- **MDX components:** `EngineersLens`, `Derivation` (collapsible, open by default), `WorkedExample`
  (with `Step`), `KeyTakeaways`, `ConceptCheck`, `Callout` (`warning | note`), `Figure`
  (caption + alt text, `role="img"`), `Term` (glossary link with hover/focus/tap definition),
  `Apple`, `Calc`, `Macro`, `Verify`, plus SVG chart primitives authors can use without writing code:
  `FunctionChart` (plots expressions: discount curves, bond price vs. yield, payoffs), `BarChart`,
  `LineChart`, and per-module diagram components.
- **Shell:** course layout (site header and footer, KaTeX CSS), lesson sidebar, prev/next, mark
  complete, progress bars, completion ticks, resume button, progress controls (export / import /
  reset behind a confirmation), storage-unavailable notice.
- **Quiz:** client component; shuffled options per attempt; score, pass at 70%, best score kept,
  every answer explained after submit.
- **Glossary:** server-rendered list with client-side search filter and anchors per term.
- **Labs:** a lab page frame (intro, steps, interactive, notebook download + Open in Colab, mark lab
  complete) and a registry of client-only interactive components, loaded with `next/dynamic`.
- **Certificate:** eligibility check, name field, canvas drawing in site branding, PNG download, PDF
  download (a small hand-written PDF wrapper around the canvas JPEG, so no PDF library), LinkedIn
  add-certification link, an explicit "not a verified credential" line.

**Progress.** `ProgressStore` interface, async, implementation-agnostic: `getProgress`,
`markLessonComplete`, `recordConceptCheck`, `recordQuizAttempt`, `markLabComplete`,
`setCapstoneItem`, `saveDraft`, `setLastVisited`, `addTimeSpent`, `exportProgress`, `importProgress`,
`reset`, `subscribe`. `LocalStorageProgressStore` keeps one key, `whitesail-course-progress-v1`, with
`schemaVersion` and `migrate()`; it falls back to memory when storage is missing or blocked. Import
merges with `mergeProgress()`, the same function v2 will use to merge local progress into the server
copy at first WorkOS sign-in.

**Tooling.** `scripts/course/validate.mjs` (no Next build needed; fast enough to run per module):
front matter, slugs, quiz rules (10 questions, exactly one correct, explanation present, ≥3 numeric or
what-if), concept checks, every `<Term>` resolves, every `<Apple>`/`<Calc>` key exists, internal links
resolve, lab files exist, no `#9A5B0B`, word counts and time budgets. `scripts/course/verify-report.mjs`
writes `docs/course/VERIFY.md` with file and line for each item. `scripts/course/fetch-sec.py`
regenerates the Apple and peer data from SEC EDGAR.

## 5. Dependencies to add

| Package | Why |
| --- | --- |
| `@mdx-js/mdx` | Compile lesson MDX at build time |
| `remark-math`, `rehype-katex`, `katex` | Equations, rendered to static HTML + MathML at build; `katex` for its CSS and fonts |

`remark-gfm` is already a dependency. Charts, diagrams, labs, the certificate PNG and PDF are
hand-written (SVG, canvas), so nothing else is added.

## 6. Concerns and decisions

1. **Brand name.** The site calls the company **White Sail Labs** ("an independent market research
   lab"); the brief says **WhiteSail AI**, "AI for investment and capital-allocation decisions".
   The organization name lives in one field, `course.json` → `organization`, set to "WhiteSail AI"
   as the brief asks (certificate, LinkedIn, JSON-LD). The site header and footer still say
   White Sail Labs. **Needs a decision.** Module 9's "Where WhiteSail fits" lesson follows the brief's
   description and invents no claims (PRODUCT.md forbids invented customers, benchmarks or pricing).
2. **Data access from the build machine.** SEC EDGAR is reachable, so every Apple statement figure
   is real and sourced (latest filing: the **FY2026 10-K**, fiscal year Sept 28, 2025 – Sept 26, 2026,
   filed 2026-11-03; FY2025 and FY2024 as comparatives). FRED, Treasury, Yahoo, Stooq and the
   Fama-French library are **not** reachable, so Apple's share price, beta, option prices and macro
   values are `"value": null, "status": "VERIFY"`. Labs that need a price take it as a user input,
   with a default derived from SEC cover-page data and labelled as such.
3. **OG images.** Next's `opengraph-image.tsx` emits files without an extension, which GitHub Pages
   serves as `application/octet-stream`; route handlers named `[file].png` emit real PNGs instead.
   The brand fonts for them are committed as Latin subsets (SIL Open Font License).
4. **"Existing pages unchanged."** Adding Learn to the main navigation necessarily changes the header
   on every page. I'll diff the old and new `out/` to show that is the only change, plus a footer link
   and one paragraph on the Privacy page.
5. **Privacy page.** The README says to update it when what's collected changes. The course stores
   progress in `localStorage` (first-party, never sent anywhere) and sends five anonymous PostHog
   events. I'll add a short paragraph.
6. **Module 10 quiz.** The capstone is ungraded and the certificate needs Modules 1–9 only. The
   acceptance criteria still ask for a quiz in all 10 modules, so Module 10 gets a cumulative review
   quiz marked `countsTowardCertificate: false`.
7. **Content authorship.** About 64 lessons and 120k+ words is a draft for subject-matter review, not
   a finished edition. Every factual claim that isn't from `apple.json` is marked for checking.
8. **Python.** The container has Python 3.13; notebooks are executed in a fresh Python 3.11
   environment if `uv` can provide one, else 3.13, and the summary says which.
