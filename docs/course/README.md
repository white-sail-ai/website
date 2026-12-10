# Intro to Financial Markets for Engineers

A free, self-paced course of about 21 hours at [`/learn`](https://white-sail.ai/learn). It has two jobs:
onboarding for engineering candidates, and a public page that search engines index. It is part of the
marketing site and is built with it as static files, with no server, database or sign-in.

| Document | What it's for |
| --- | --- |
| This file | Running the course: editing, checks, progress, dependencies, known gaps |
| [AUTHORING.md](AUTHORING.md) | The style and format guide for lessons, quizzes, labs, notebooks and the glossary |
| [PLAN.md](PLAN.md) | The original build plan and the decisions behind the architecture |
| [VERIFY.md](VERIFY.md) | Every fact a person must check, with file and line (generated) |

## What's in it

| Module | Lessons | Words | Reading, lab and quiz (min) | Lab |
| --- | --- | --- | --- | --- |
| 0 Accounting basics (primer) | 1 | 1,581 | 14 | None (no lab or quiz) |
| 1 The financial system | 5 | 12,158 | 101 | Follow the money (interactive) |
| 2 Markets and asset classes | 6 | 13,734 | 120 | Trade in an order book (interactive) |
| 3 Accounting for engineers | 8 | 19,820 | 173 | Break the ledger (interactive) and a notebook on Apple's 10-K data |
| 4 Valuation | 8 | 19,612 | 181 | Stress-test a DCF of Apple (interactive) and a DCF and comps notebook |
| 5 Risk, return and portfolios | 6 | 11,177 | 120 | Move the efficient frontier (interactive) and a five-asset notebook |
| 6 Macro and rates | 6 | 10,549 | 100 | Move the policy rate (interactive) |
| 7 Derivatives | 5 | 9,147 | 100 | Build an option position on AAPL (interactive) and a Black-Scholes vs Monte Carlo notebook |
| 8 Investment strategies | 10 | 20,859 | 164 | Same company, five investors (writing) |
| 9 Financial data and AI | 8 | 13,735 | 123 | Spot the leak (notebook) |
| 10 Capstone | 2 | 4,639 | 69 | Write your investment memo (template) |
| **Total** | **64** | **135,430** | **1,251 (20.9 hours)** | |

Plus 521 glossary terms, ten quizzes of ten questions (Module 10's is an optional review) and the
certificate. `npm run course:check` prints this table from the content, so it stays current there.

## Routes

| URL | Page |
| --- | --- |
| `/learn` | Course home: outcomes, the primer and ten modules, your progress, export and import |
| `/learn/<module>` | A module: objectives, lessons, lab and quiz |
| `/learn/<module>/<lesson>` | A lesson |
| `/learn/<module>/lab` | The module's lab: an interactive tool, a notebook, or both |
| `/learn/<module>/quiz` | Ten questions; pass at 70% |
| `/learn/glossary` | Every term, A to Z |
| `/learn/credits` | Data sources, trademarks, software and fonts; how the course credits its sources |
| `/learn/certificate` | The certificate, once earned |

Every page is generated at build time from `content/course/`. A URL comes from the ids in the content
files, not from file names, so renaming a file doesn't break links or anyone's saved progress.

## Editing

Make every edit in `content/course/`, then run the checks:

```bash
npm run course:check
```

```bash
npm run course:verify
```

`course:check` takes a few seconds and reports problems with file and line: unknown components, broken
LaTeX, missing figures, glossary terms that don't exist, invalid quizzes and over-budget modules.
`course:verify` rewrites [VERIFY.md](VERIFY.md). `npm run build` runs the same checks and fails on any
error, so a broken lesson can't be deployed.

### A lesson

Each lesson is one `.mdx` file in its module's folder, such as
`content/course/04-valuation/03-dcf.mdx`. Front matter (id, title, summary, estimated minutes, order)
comes first; the body is Markdown plus the course's components (`<Term>`, `<Derivation>`,
`<WorkedExample>`, `<KeyTakeaways>`, `<ConceptCheck>`, charts and diagrams).
[AUTHORING.md](AUTHORING.md) documents each one; the model lesson is
`01-financial-system/01-why-finance-exists.mdx`.

Three rules cause most build errors:

- **Math goes between double dollar signs**, inline or on its own lines. A single `$` is a dollar sign,
  so "$5 billion" needs no escaping.
- **Never type a financial figure.** Apple's numbers come from `data/apple.json` through `<Fig k="…">`
  and `<Calc expr="…">`. A figure without a value yet renders as "[figure pending]" in production and as
  [VERIFY] in development.
- **A `<Term>` must exist in the glossary**, under its id or one of its aliases.

Every page credits its sources and every module ends with further reading:

- **`sources.json`** in each module folder lists, per lesson and for the quiz and lab, the papers,
  books, laws and official pages the page relies on. They render as "Sources and credits" at the
  foot of the page, above the data sources, which are added automatically from the figures used.
- **`resources`** in `module.json` is the module's "More resources" list (three to eight courses,
  books, papers and guides, marked free or paid), shown on the module page and after its last lesson.
- `course:check` fails a module that lacks either. [AUTHORING.md](AUTHORING.md#credits-and-more-resources)
  has the format, and the rules on writing in your own words, US-first examples, and real firm names.

To add a lesson, copy a neighbor in the module's folder and give it a new `id` and `order`: the
module picks up every lesson file in its folder and sorts them by `order`. Keep `estimatedMinutes`
honest: about 200 words a minute, plus time for each derivation and concept check.
`course:check --lessons` prints each lesson's words and minutes, and a module that runs more than 25%
over or under the `hours` budget in its `module.json` is a warning.

### A quiz

`quiz.json` in each module folder has ten questions. Each has four options, the index of the right one,
and an explanation shown after the attempt. Options are shuffled on every attempt, so never write "all
of the above". Lesson concept checks are reordered too, in a fixed order per question, so the right
answer can be written first without always showing first. At least three questions per quiz must be numeric or what-if (`"kind": "numeric"` or
`"kind": "what-if"`); the check counts them. The pass mark is `passMark` (0.7). Module 10's review quiz
has `countsTowardCertificate: false`.

### The glossary

`glossary.json` is one list of terms. Each has an `id` (kebab-case, which is also its anchor on
`/learn/glossary`), the display `term`, a plain-English `definition` of one to three sentences, optional
`aliases` (other spellings `<Term>` should match) and `related` ids, and the `module` that teaches it.
The check fails on a duplicate id, a `related` id that doesn't exist, or a `<Term>` in a lesson that
matches nothing.

When several people draft modules at once, each writes its new terms to
`docs/course/_staging/glossary-<module id>.json`, and `npm run course:glossary -- <module id>` merges
them. If two drafts define the same term, the first is kept, unless the second comes from the module
that teaches it.

### Labs and notebooks

A module's `lab.json` names its interactive tool (a React component in
`src/components/course/labs/mNN/`) and its notebook (`public/notebooks/mNN-*.ipynb`). Labs run entirely
in the browser and save drafts with the progress store. Notebooks use Python 3.11 with numpy, pandas,
matplotlib and scipy only. Any that read data first look for it in `data/` next to the notebook, then
fetch it from the repository's `main` branch. Before release, run them all:

```bash
for nb in public/notebooks/m0*.ipynb; do jupyter nbconvert --to notebook --execute --stdout "$nb" > /dev/null || echo "FAILED: $nb"; done
```

## Progress

Progress is kept in the browser's `localStorage` under one key, `whitesail-course-progress-v1`, as a
single JSON document: lessons completed, time spent, concept-check answers, quiz attempts and best
scores, labs finished, capstone checklist, lab drafts, last lesson visited and the certificate date
(`src/lib/course/progress/schema.ts`). Everything is keyed by module and lesson ids, so editing a
lesson's text never loses anyone's progress.

- **Schema changes:** bump `SCHEMA_VERSION` and add a step to `migrate()`. Stored copies are migrated
  when read; data that can't be read starts fresh instead of breaking the page.
- **Export and import:** the course home page downloads the document as JSON and imports one back,
  merging rather than overwriting (the best quiz score wins, a completed lesson stays completed).
- **Storage blocked** (some private windows, strict privacy settings, a full disk): the course still
  works and keeps progress for the visit, and a notice says it will be forgotten.
- **Other tabs:** a change in one tab shows up in the others.

### Adding accounts in v2

All reads and writes go through the async `ProgressStore` interface in
`src/lib/course/progress/store.ts`. v1's `LocalStorageProgressStore` is its only implementation.
To add sign-in with WorkOS:

1. Implement `ProgressStore` against an API, keeping the same method names and return values.
2. Create it in `getStore()` in `src/components/course/progress/ProgressProvider.tsx` when the visitor
   is signed in. That function is the only place a store is created.
3. On first sign-in, read the browser's copy and merge it with `mergeProgress()` so nothing done
   before signing in is lost.

No component changes: every caller already awaits the store. A server store also makes a verifiable
certificate possible.

## The certificate

The certificate unlocks when every lesson in Modules 1 to 9 is complete and their nine quizzes are
passed; the rule is in `course.json` under `certificate`. The learner types the name to print, and the
browser draws the certificate and saves it as PNG or PDF (`src/components/course/certificate/draw.ts`);
nothing is sent anywhere. "Add to LinkedIn" opens LinkedIn's add-certification form with the course
name, "WhiteSail AI" as the organization and the issue month filled in.

The certificate is **not verifiable**: anyone could edit their browser's storage or the PNG. Its page
and the certificate itself say it records self-paced completion and isn't an assessment. Don't
describe it as more than that until v2.

## Analytics

The course sends five events through the site's existing PostHog setup (`src/lib/analytics.ts`), and
only when a PostHog key is configured: `course_started`, `lesson_completed`, `quiz_passed`,
`lab_completed` and `certificate_earned`. Properties are ids and scores only, never a learner's name,
answers or drafts. The privacy page mentions this and the local storage.

## Search

Every course page has its own title, description, canonical URL and Open Graph image, and is in
`sitemap.xml`. Structured data (JSON-LD): the course home describes the `Course` and its modules,
each lesson is a `LearningResource` that is part of the course, the glossary is a `DefinedTermSet`,
and module, lesson, lab and quiz pages carry breadcrumbs. Open Graph images are generated at build
time (`src/app/learn/og/`).

## Dependencies added

| Package | Why |
| --- | --- |
| `@mdx-js/mdx` | Compiles each lesson's MDX at build time, so lessons are plain files a non-engineer can edit and still use components. No runtime cost: pages ship as HTML. |
| `katex` | Typesets equations at build time to HTML and MathML; the browser only loads its stylesheet and fonts. |
| `remark-math`, `rehype-katex` | Connect KaTeX to the MDX pipeline. `rehype-katex` reports LaTeX errors instead of throwing; the course's own plugin makes them fail the build. |

The site already had `remark-gfm` (tables in Markdown) and `posthog-js`. Charts, diagrams, quizzes,
the certificate (canvas and a hand-written one-page PDF) and the labs use no other libraries.

## Known gaps

- **Market data is dated November 30, 2026.** `scripts/course/fetch-market.py` fills Apple's share
  price, beta, implied volatility, 10-year Treasury yield and equity risk premium (`apple.json`), the
  five FRED series (`macro.json`) and the peers' market values (`peers.json`), from FRED, Financial
  Modeling Prep, Cboe's VXAPL index and Aswath Damodaran's monthly implied equity risk premium. It
  needs the `FRED_API_KEY` and `FMP_API_KEY` environment variables, and `fetch-sec.py` keeps its values
  when rerun. To move the date, run it with another month-end trading day
  (`python3 scripts/course/fetch-market.py 2027-03-31`), rebuild, and reread the passages that interpret
  the numbers, which hold on this date's prices: Module 4's relative valuation ("Apple was the most
  expensive company in the table"), cost of capital and enterprise-value lessons, Module 8's long/short
  pair, and the capstone memo ("on this date the memo's answer is pass"), whose chart alt text quotes
  rounded values. Three details: FRED has no year-over-year CPI change for October 2026 (the October
  2025 index is missing), so CPI inflation is September 2026's, and the tooltip says so; peers' market
  values multiply the price by the diluted share count in each 10-K, so they differ from vendors' figures
  built on the latest share count (Meta's by the most); and Dell and HP have no short-term investments
  line on their balance sheets, recorded as zero. Module 8's quant, buyout and venture lessons still use
  the 10-K public float as a dated, labeled measure of market value.
- **The risk-free rate is the 10-year yield.** Module 7's option-pricing lesson notes that
  `market.riskFreeRate` is a 10-year yield while a three-month option needs a short rate. Adding a
  3-month bill rate (FRED `DGS3MO`) to `fetch-market.py` would give that lesson its own.
- **The notebooks and Colab links point at the repository's `main` branch.** They work once this
  branch is merged; before that, "Open in Colab" and the notebooks' data fallback return 404.
  Downloading a notebook from the lab page works now.
- **Data quirks the lessons work around:**
  - `public/notebooks/data/apple_annual.csv` keeps each year's per-share figures and share counts
    as first filed, so FY2016 to FY2018 are on the basis before Apple's 2020 four-for-one split.
    The Module 3 notebook teaches this as recasting for a split.
  - `apple.json` has no line for Apple's other non-current assets, so the Module 3 balance sheet
    shows a computed remainder row.
  - `peers.json` has no growth data, and Microsoft's and Alphabet's `da` is depreciation only
    (their XBRL concept is `us-gaap:Depreciation`), so their EBITDA is understated by amortization.
- **The expression language has no inverse normal.** Quantiles such as 2.326 for 99% appear as
  constants in the VaR lessons.
- **The certificate isn't verifiable** (see above). v2's accounts can fix that.
- **AI landscape:** all 27 companies in `ai-landscape.json` are VERIFY. Check each name,
  description and URL, then refresh quarterly (`lastReviewed`).
- **Lighthouse** (desktop preset, production build served locally with gzip): performance 100 on
  `/learn`, 99-100 on the lessons tested, 99 on the glossary and 97 on the home page;
  accessibility, best practices and SEO 100 on every page tested. Two conditions matter in
  production. First, the host must compress text: an uncompressed math-heavy lesson scores about 80.
  Second, the body font's fallback is metric-matched Arial. Without Arial (some Linux machines),
  text shifts when the web font arrives and lessons score 90-98.
- **Lesson lengths:** most lessons run 1,600 to 2,600 words. Module 1's first two lessons run 2,800
  and 3,100 words after the owner's review added material (the check warns), and some modules run up
  to 15% over their time budget, inside the check's 25% tolerance.
- **Links: checked on December 8, 2026.** All 203 credit and "More resources" links were requested
  from the build machine. 120 open normally; the sec.gov links open with the declared user agent the
  SEC asks for; FRED series were confirmed through the FRED API; and every DOI was resolved through
  Crossref, which also confirmed its title, authors and year (three wrong DOIs were corrected). The
  rest are canonical addresses on sites that block automated requests (BLS, congress.gov, FINRA, S&P
  Dow Jones Indices, SSRN, Princeton University Press, Wiley) or were down at the time (NBER); open
  those once from a normal browser before launch. Credits without a link name a publisher instead.

## Fact-checking

[VERIFY.md](VERIFY.md) lists 406 items with file and line, generated by `npm run course:verify`:

| What | Items | What to do |
| --- | --- | --- |
| AI landscape companies | 27 | Check name, description and URL |
| Claims in lessons, in `<Verify>` | 364 | Check against the cited source; dates, events, rules, research findings |
| Claims in quizzes and labs | 1 | Check against the cited source |
| `VERIFY:` comments in code, lessons and notebooks | 14 | Check, then remove the comment |

No figure is missing a value. Apple's 240 financial-statement figures and the peers' 72 come straight from SEC EDGAR's XBRL data
(`scripts/course/fetch-sec.py`); spot-check a few against the filings VERIFY.md links. The 16 market
figures come from `scripts/course/fetch-market.py`, with their sources listed in VERIFY.md. Lessons
compute everything else from those figures with `<Calc>`, and label every hypothetical number as an
assumption. In development, every unchecked claim is highlighted and every missing figure shows
[VERIFY], so a reviewer can read a lesson and see what's left.
