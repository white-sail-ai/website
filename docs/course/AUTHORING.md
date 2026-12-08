# Writing for the course

How to write and edit lessons, quizzes, labs, notebooks and glossary terms for **Intro to Financial
Markets for Engineers**. Read [PLAN.md](PLAN.md) for the architecture; this file is the style and
format guide. The model lesson is
[`content/course/01-financial-system/01-why-finance-exists.mdx`](../../content/course/01-financial-system/01-why-finance-exists.mdx):
when in doubt, do what it does.

Check your work with `npm run course:check` (fast; errors and warnings with file and line) and
`npm run course:verify` (rewrites [VERIFY.md](VERIFY.md)). `npm run build` runs every check and
renders every page.

## Where things live

```
content/course/
  course.json                  course title, outcomes, parts, module order, certificate rule
  glossary.json                every term, one list
  data/apple.json              every Apple figure, from SEC EDGAR (generated; don't hand-edit values)
  data/peers.json              peer companies' figures for comps (generated)
  data/macro.json              FRED series (filled by scripts/course/fetch-market.py)
  data/ai-landscape.json       Module 9's company landscape (all VERIFY)
  NN-<module>/
    module.json                id, title, hours, core question, key idea, objectives, engineer's lens,
                               and "resources" (More resources)
    sources.json               credits for each lesson, the quiz and the lab
    NN-<lesson>.mdx            one lesson
    quiz.json                  ten questions
    lab.json                   the lab: an interactive, a notebook, or both
src/components/course/figures/mNN.tsx     diagrams for module NN
src/components/course/labs/mNN/*.tsx      the module's interactive lab
public/notebooks/                         notebooks (.ipynb) and their data in data/
```

URLs come from ids, not file names: `/learn/<module id>/<lesson id>`, `/learn/<module id>/lab`,
`/learn/<module id>/quiz`. File-name prefixes only set order in the folder.

## A lesson

Front matter, then MDX (Markdown with components):

```mdx
---
id: why-finance-exists
title: Why finance exists
description: One sentence for the lesson header, search results and share cards.
estimatedMinutes: 15
order: 1
---
```

`id` is lowercase words joined by hyphens and can't be `lab` or `quiz`. `order` sorts lessons in the
module. `estimatedMinutes` is honest reading time: words ÷ 200, plus a minute for each derivation you
expect people to follow line by line, plus two for the concept check. Round to the nearest minute.

### Shape

Every lesson, in this order:

1. **Open with a real decision** an investor, CFO or analyst faces, in two to four sentences, then say
   what the lesson gives the reader to make it. No "In this lesson we will…".
2. **The core explanation**, with `##` sections (sentence case) and `###` subsections. Math is part
   of the main text: derive what the syllabus asks for, in `<Derivation>` boxes.
3. At least one **`<EngineersLens>`**: the idea in terms a software engineer already owns. Use
   everyday software engineering only: APIs and contracts, caches, queues, retries, databases and
   invariants, version control and diffs, tests and CI, code review, feature flags and A/B tests,
   monitoring and p99 latency, incidents, dependencies and vendors, build versus buy. No other
   engineering disciplines (amplifiers, filters, control loops, sensors, physics) and no math or ML
   theory dressed up as engineering (ReLU, Taylor series, gradients, argmax, low-rank
   approximations). One sharp analogy beats three loose ones, and an analogy that needs explaining
   is a bad one. Say where the analogy breaks.
4. At least one **`<WorkedExample>`**, using Apple wherever it fits.
5. A **diagram or chart** wherever a picture explains better than text.
6. **`<KeyTakeaways>`** (three to five bullets) and then a **`<ConceptCheck>`** (two or three
   questions).

Aim for **1,500 to 2,500 words** and fit the module's time budget (below).

### Voice

- Smart engineers, new to finance. Direct, precise, plain; never condescending, never breathless.
- American English. "You" for the reader. Short paragraphs. Active verbs.
- **Define every term the first time it appears**, in the sentence, and wrap it in `<Term>` (below).
  After the first use in a lesson, plain text is fine. Jargon in plain words counts too: "short-term
  IOUs" needs explaining as much as "commercial paper" does. Quizzes, concept checks and labs may
  use only terms the course has taught by that point.
- **Make abstract ideas concrete.** An idea explained only in general terms gets a short example
  with hypothetical numbers, said to be hypothetical and computed with `<Calc>`.
- **US first.** Institutions, laws, markets and examples are American. Use another country only when
  the topic is international by nature (exchange rates, a foreign crisis that moved US markets).
- **Name real firms.** When a lesson introduces a kind of firm or player (an asset manager, a hedge
  fund, an exchange, a rating agency), give two to four large, well-known US examples. Anything
  beyond "X is an example of Y", such as a ranking or a size, goes in `<Verify>`.
- **Write everything in your own words.** Never copy a sentence from a textbook, website or
  regulator; a direct quote goes in quotation marks, attributed, and is credited in `sources.json`.
- Name the mechanism, not the vibe: "bondholders are paid before shareholders" rather than "debt is
  safer".
- Say "percentage points" for differences between rates. Write numbers as $1,000, 4%, 2.5x, 30 years.
- No emoji, no exclamation marks, no "simply", "just", "obviously".

### Math

**A single `$` is a dollar sign.** Math uses double dollars:

```mdx
The present value is $$C/(1+r)^n$$, where $$r$$ is the discount rate.

$$
PV = \sum_{t=1}^{n} \frac{C_t}{(1+r)^t}
$$
```

Inline: `$$…$$` inside a sentence. Displayed: `$$` on lines of their own. KaTeX renders both at build
time; a LaTeX error fails the build with the file name. `course:check` warns about a lone `$` followed
by a letter or backslash, which is almost always math written the old way.

Inside a JavaScript string (concept-check props) or a JSON string (quizzes), a backslash must be
doubled: `"$$\\frac{1}{2}$$"`. Prefer plain text math there where you can ("1.06^3").

## Facts and figures: the rules

These rules are why the course can be trusted. `course:check` and the build enforce most of them.

1. **Never type a real-world figure into prose.** Apple's revenue, a peer's margin, a Treasury
   yield: every one comes from `content/course/data/`.
   - `<Apple k="revenue.FY2026" />` prints "$478.8 billion" with its source on hover and adds the
     filing to the lesson's Data sources list.
   - `<Calc expr="grossProfit.FY2026 / revenue.FY2026" fmt="pct" />` computes a derived number.
   - `<Macro k="DGS10" />` and `<Peer k="MSFT.revenue" />` for FRED series and peer companies.
   - `<ApplePeriod p="FY2026" />` prints the fiscal year's dates.
2. **A figure without a value** (`"value": null, "status": "VERIFY"`, such as a new market series not
   yet fetched) renders "[VERIFY]" in development and "[figure pending]" in production. You may use it, and
   should when the lesson needs it, but write the sentence so it still reads when the figure is
   pending, and never substitute a number of your own.
   Market figures (`"status": "MARKET"`, from `scripts/course/fetch-market.py`) hold for one as-of
   date. When a sentence judges one ("Apple was the most expensive company in the table"), say "on the
   course data's as-of date", so a refresh can't silently make it false.
3. **Hypothetical numbers are fine and encouraged** for teaching, if the text makes clear they're
   assumptions: "Suppose a two-year Treasury yields 4% (an assumption for this example; check today's on
   FRED, series DGS2)." Compute their consequences with `<Calc>` rather than by hand, so the arithmetic
   is always right: `<Calc expr="1100 / (1 + 4%)^2" fmt="usd" digits={2} />`.
4. **Dated facts, events, rules and market statistics** that aren't in the data files (Lehman
   failed in September 2008; Dodd-Frank required central clearing of standardized swaps; the Fed's
   2% inflation target) go in `<Verify note="what to check, and where">…</Verify>`. The text renders
   normally (highlighted in development) and lands in VERIFY.md. When unsure, wrap it. If you can't
   state a fact confidently, leave it out.
5. **No invented specifics**: no made-up quotes, fund returns, deal values or market shares. Name real
   firms only as examples of a type ("an index fund manager such as Vanguard") and wrap anything more
   specific in `<Verify>`.
6. In quizzes and lab text, prefer hypothetical numbers. If a question rests on a real fact, add
   `"verify": "what to check"` to the question (or lab.json) so it's listed in VERIFY.md.
7. In code (labs, diagrams) and notebooks, mark factual claims with a `// VERIFY: …` or `# VERIFY: …`
   comment.

### Apple figure keys

`content/course/data/apple.json` holds Apple's 10-K data for **FY2024, FY2025 and FY2026** (Apple's
year ends on the last Saturday of September). Keys are `<name>.<period>`:

| Statement | Keys |
| --- | --- |
| Income statement | `revenue`, `revenue.products`, `revenue.services`, `revenue.iphone`, `revenue.mac`, `revenue.ipad`, `revenue.wearables`, `costOfSales`, `costOfSales.products`, `costOfSales.services`, `grossProfit`, `rnd`, `sga`, `opex`, `operatingIncome`, `otherIncome`, `pretaxIncome`, `incomeTax`, `effectiveTaxRate`, `netIncome`, `eps.basic`, `eps.diluted`, `shares.weightedBasic`, `shares.weightedDiluted`, `dps` |
| Segments (geography) | `revenue.americas`, `.europe`, `.greaterChina`, `.japan`, `.restOfAsiaPacific`; `operatingIncome.<same>`; `revenue.unitedStates`, `revenue.china` |
| Balance sheet (at year end) | `cash`, `securitiesCurrent`, `receivables`, `vendorReceivables`, `inventory`, `otherCurrentAssets`, `currentAssets`, `securitiesNoncurrent`, `ppe`, `otherNoncurrentAssets`, `totalAssets`, `payables`, `otherCurrentLiabilities`, `deferredRevenue`, `commercialPaper`, `termDebtCurrent`, `currentLiabilities`, `termDebtNoncurrent`, `otherNoncurrentLiabilities`, `totalLiabilities`, `commonStockApic`, `retainedEarnings`, `aoci`, `equity`, `liabilitiesAndEquity`, `sharesOutstanding`, `unrecognizedTaxBenefits` |
| Cash flow | `cfo`, `cfi`, `cff` (signed: outflows negative), `da`, `sbc`, `capex`, `buybacks`, `dividendsPaid`, `debtRepaid`, `debtIssued`, `taxesPaid` (payments positive), `change.receivables`, `change.vendorReceivables`, `change.inventory`, `change.payables` (XBRL sign: positive means the balance rose) |
| Undated | `sharesOutstanding.cover` (cover of the FY2026 10-K), `sharesOutstanding.q2Cover`, `publicFloat` |
| Market | `market.sharePrice`, `market.beta`, `market.impliedVol`, `market.riskFreeRate`, `market.equityRiskPremium` (all VERIFY); `market.creditRating` (text, from Apple's May 2025 bond term sheet) |

Peers (`peers.json`, each company's latest fiscal year): `MSFT`, `GOOGL`, `AMZN`, `META`, `DELL`,
`HPQ`, each with `revenue`, `operatingIncome`, `netIncome`, `da`, `cfo`, `capex`, `cash`,
`shortTermInvestments`, `totalDebt`, `dilutedShares`, `epsDiluted`, `publicFloat` (dated, from the
10-K cover) and `marketCap` (VERIFY). Key: `peers.MSFT.revenue`. Macro (`macro.json`): `DGS10`, `DGS2`, `DFF`, `CPIAUCSL`, `UNRATE` (all
VERIFY).

Formats (`fmt`): `auto` (from the unit), `usd`, `usd-ps` (two decimals), `usd-m`, `usd-b`, `usd-bn`
($478.8B), `usd-t`, `pct`, `pp`, `bps`, `x`, `num`, `shares-b`, `years`, `year` (2026, for an axis of
years); `digits={n}` overrides
decimals. Expressions: `+ - * / ^`, parentheses, `5%` literals, and `min max abs sqrt exp ln log10
pow round floor ceil N phi` (N is the standard normal CDF), constants `pi` and `e`.

## Credits and more resources

Every lesson, lab and quiz page ends with **Sources and credits**, and every module ends with **More
resources**. `course:check` fails a module that lacks either.

**Credits** live in the module's `sources.json`: a key per lesson id, plus `"quiz"` and `"lab"`, each a
list of the works whose ideas, rules or evidence the page relies on, in order of first use.

```json
{
  "the-players": [
    { "author": "Eugene F. Fama", "year": 1970, "title": "Efficient Capital Markets: A Review of Theory and Empirical Work",
      "publisher": "Journal of Finance 25(2)", "url": "https://doi.org/10.2307/2325486", "for": "the efficient-market hypothesis" }
  ]
}
```

- Credit a model or formula with a named author, a study behind a claim, a law or rule, and the
  official page behind a `<Verify>` note. Three to twelve per page.
- `title` is required, and `url` or `publisher`. Prefer DOI links and official pages; if you aren't
  sure of a URL, give the publisher and leave the URL out. Never guess one. URLs must be https.
- `for` says in a few words what the page uses the work for; it renders as "Source for …".
- Figures from `data/` (`<Apple>`, `<Calc>`, `<Macro>`, `<Peer>`) are credited automatically under
  **Data**: don't list them.
- Keys starting with `_` are comments.

**More resources** live in `module.json` as `resources`: three to eight courses, books, papers or
guides for readers who want to go deeper, shown on the module page and after its last lesson.

```json
{ "title": "Financial Markets (2011), ECON 252", "author": "Robert J. Shiller, Yale University (Open Yale Courses)",
  "type": "course", "free": true, "url": "https://oyc.yale.edu/economics/econ-252", "note": "Why it's worth the reader's time, in a sentence or two." }
```

`type` is one of `course`, `book`, `article`, `paper`, `guide`, `data`, `video`; `free` is true or
false. Prefer free resources, and say when one is paid.

The site-wide [credits page](/learn/credits) (`src/app/learn/credits/page.tsx`) covers data sources,
trademarks, software and fonts. Add to it when you add a data source, a font or a library.

## Components

All are available in every lesson without imports. Leave a blank line after an opening tag and before
a closing one, so the Markdown inside is parsed.

```mdx
<EngineersLens title="A ledger is a database with one invariant">

Text…

</EngineersLens>

<Derivation title="Duration as a derivative">   (open by default; add open={false} to fold)

Steps, with $$…$$ math.

</Derivation>

<WorkedExample title="Apple's gross margin, FY2024 to FY2026">

**Step 1: …** Text with <Apple k="grossProfit.FY2026" /> and <Calc expr="…" fmt="pct" />.

</WorkedExample>

<Callout type="warning" title="Profit isn't cash">   (type: note or warning)

Text…

</Callout>

<KeyTakeaways>

- Three to five bullets: the claims a reader should be able to repeat.

</KeyTakeaways>
```

### Terms

`<Term>net present value</Term>` links the words to the glossary, with the definition on hover, focus
or tap. When the words on the page differ from the entry, name it: `<Term id="net-present-value">NPV</Term>`.
Plurals are forgiven (`<Term>options</Term>` finds "option"). **The build fails if the term isn't in
the glossary**, so add it in the same change. Wrap a term at its first use in each lesson, not every
use.

### Concept check

Two or three questions, three options each, exactly one correct, and a `why` on **every** option
explaining why it is right or wrong. Test the idea, not the vocabulary. Write the options in any
order: the page places them in a fixed order per question, so the right answer isn't always first
(module quizzes reshuffle on every attempt).

```mdx
<ConceptCheck
  questions={[
    {
      prompt: "…?",
      options: [
        { text: "…", correct: true, why: "Why this is right." },
        { text: "…", why: "Why this is tempting and wrong." },
        { text: "…", why: "…" },
      ],
    },
  ]}
/>
```

These are JavaScript strings: escape `"` inside them, and double backslashes in math.

### Charts

Charts compute their points on the server from expressions and data keys, and draw an accessible
SVG with a hover readout and a "Show the data" table. Every chart needs `alt` (what it shows, with
the key numbers) and usually a `caption` (the point it makes). Don't wrap charts in `<Figure>`; they
are figures already.

```mdx
<FunctionChart
  alt="…" caption="…"
  x={{ name: "r", min: 0, max: 0.15, label: "Discount rate", fmt: "pct", digits: 0 }}
  y={{ label: "Present value", fmt: "usd" }}
  fns={[{ expr: "1000 / (1 + r)^10", label: "$1,000 in 10 years" }]}
  markers={[{ x: 0.05, label: "5%" }]}
/>

<LineChart alt="…" caption="…" x={{ label: "Fiscal year", fmt: "year" }} y={{ label: "Revenue", fmt: "usd-bn" }}
  series={[{ label: "Revenue", points: [[2024, "revenue.FY2024"], [2025, "revenue.FY2025"], [2026, "revenue.FY2026"]] }]} />

<BarChart alt="…" caption="…" fmt="usd-bn" horizontal
  bars={[{ label: "iPhone", k: "revenue.iphone.FY2026" }, { label: "Services", k: "revenue.services.FY2026" }]} />

<StatementTable caption="Apple's income statement ($ millions)" periods={["FY2026", "FY2025", "FY2024"]}
  rows={[
    { label: "Net sales", k: "revenue", bold: true },
    { label: "Cost of sales", k: "costOfSales" },
    { label: "Gross margin", expr: "grossProfit.{p} / revenue.{p}", fmt: "pct" },
  ]} />
```

Chart rules: one y-axis (two measures of different scale make two charts); at most four series;
a single series is drawn in navy with no legend; series colors come from the validated palette in
`charts/scale.ts` in a fixed order. `LineChart` points may be numbers for an illustrative series,
or figure keys/expressions for real data. `fns` may use figure keys as well as the variable.

- A marker's label sits up and to the right of its point. If a line runs through it, add
  `place: "nw"`, `"se"` or `"sw"` to the marker.
- Bars that share a label but differ in `group` (FY2024 dividends, FY2024 buybacks) stand side by
  side under one label, with a legend for the groups.
- Leave `min` and `max` off an axis unless the chart needs a fixed range: the chart rounds the range
  out so that both ends carry a tick.
- Look at every chart at phone width as well as desktop. Charts lay themselves out at the width
  they're given, and drop end labels and ticks when there isn't room.

### Diagrams

A diagram is a server component in `src/components/course/figures/mNN.tsx`, exported in that file's
`figures` object, and placed in a lesson by name inside a `<Figure>` with a caption and an alt text
that describes everything the picture says:

```mdx
<Figure caption="…" alt="Diagram. …">
  <CapitalStructureWaterfall />
</Figure>
```

Draw with plain SVG and the classes in `figures/Diagram.module.css` (`box`, `boxSoft`, `accent`,
`title`, `text`, `muted`, `line`, `lineSoft`, `arrowHead`), on a `viewBox` about 720 wide. Text at 13
px or more. Use only the site's tokens (`var(--navy)`, `var(--amber)`, `var(--ink)`, `var(--muted)`,
`var(--paper)`, `var(--raised)`, `var(--rule)`) and, for categorical data, the chart palette. Prefix
SVG ids (markers, gradients) with the module, such as `m03-arrow`, so two diagrams on a page don't
collide. No state or effects: diagrams render on the server. See `figures/m01.tsx`.

**Never use the color #9A5B0B**, anywhere. `course:check` fails if it appears.

## Glossary

One entry per term in `content/course/glossary.json`:

```json
{ "id": "free-cash-flow", "term": "free cash flow", "aliases": ["FCF"], "definition": "…", "related": ["capital-expenditure"], "module": "accounting" }
```

- `id`: lowercase words joined by hyphens. `term`: lowercase unless a proper noun or acronym.
- `definition`: plain text (no Markdown or math, which tooltips don't render), one or two sentences,
  understandable on its own.
- `module`: the module that teaches the term. `related`: ids that exist.
- Check the glossary before adding: a term may already exist under another name; add an alias instead.

When several modules are drafted in parallel, put new terms in
`docs/course/_staging/glossary-<module id>.json` (an array of entries) instead, and run
`npm run course:glossary -- <module id>` to merge them as each module lands. If two drafts define
the same term, the first merged is kept, unless the later one comes from the module that teaches it
(its `module`), which replaces it. Merge modules in order, and check that `glossary.json` alone
covers every `<Term>` and `related` id of the modules merged so far: a term staged by a later module
but used by an earlier one has to be merged with the earlier one.

## Quiz (`quiz.json`)

```json
{
  "passMark": 0.7,
  "estimatedMinutes": 15,
  "questions": [
    {
      "id": "pv-two-years",
      "kind": "numeric",
      "prompt": "At a 10% discount rate, what is $500 received in two years worth today?",
      "options": [
        { "id": "a", "text": "$400.00" },
        { "id": "b", "text": "$454.55" },
        { "id": "c", "text": "$413.22", "correct": true }
      ],
      "explanation": "Why the right answer is right, and what the tempting wrong answers got wrong."
    }
  ]
}
```

- **Exactly ten questions**, each with three or four options and exactly one `"correct": true`.
- `kind`: `concept` (understanding), `numeric` (a calculation) or `what-if` (reason about a change).
  **At least three** must be numeric or what-if; aim for four or five.
- Questions span the whole module, roughly one or two per lesson, and test understanding and
  calculation, not definitions.
- Distractors are the mistakes people actually make (simple instead of compound interest, sign
  errors, confusing profit and cash), not jokes. Keep options parallel and similar in length; no "all
  of the above".
- The explanation says why the answer is right **and** why the most tempting wrong one is wrong. It
  is shown after every attempt.
- Answer order is shuffled on screen, so don't write "both A and B".
- Compute numeric answers exactly (a scratch Python session is fine) and give them to the cent or to
  one decimal of a percent.
- Module 10's quiz is an optional course review: `"countsTowardCertificate": false`.

## Lab (`lab.json`)

```json
{
  "title": "Follow the money",
  "estimatedMinutes": 20,
  "intro": "Markdown: what the lab is for and what the learner will see.",
  "steps": ["Markdown, one step per item."],
  "interactive": "money-flow-map",
  "notebook": { "file": "m03-apple-10k.ipynb", "title": "…", "description": "Markdown.", "data": ["aapl_companyfacts_subset.json"] },
  "reflection": ["Markdown questions to think about before moving on."]
}
```

A lab has an `interactive`, a `notebook`, or both. The page renders the intro, steps, the
interactive, the notebook with download and "Open in Colab" buttons, the reflection and a "Mark lab
done" button. Labs are self-assessed.

### Interactive labs

A client component in `src/components/course/labs/mNN/`, registered in `labs/registry.tsx` under a key
from `labs/keys.ts` (the keys are already there). It runs in the browser only, makes **no network
calls**, and reads Apple numbers by importing `@/lib/course/figures` (`getFigure`, `calc`) rather than
typing them.

Build it from the shared kit in `labs/kit.tsx` and its styles in `labs/Lab.module.css`:
`LabPanel`, `Controls`, `Slider`, `NumberInput`, `Choice`, `Readouts` and `Readout`, `downloadText`
and `useDraft` (writing saved in the learner's progress, so export and import carry it). For charts,
reuse `charts/XYChart.tsx` (lines) or `charts/BarsChart.tsx`. Every control needs a visible label and
must work with the keyboard; announce changing results with `aria-live` where it helps. See
`labs/m01/MoneyFlowMap.tsx`.

### Notebooks

In `public/notebooks/`, named `mNN-<topic>.ipynb`, with data in `public/notebooks/data/`.

- Must run top to bottom on a fresh **Python 3.11** with only **numpy, pandas, matplotlib and scipy**,
  under `jupyter nbconvert --to notebook --execute`, in under two minutes.
- **First cell**: a Markdown title and what the notebook does; **second cell**: the requirements, as
  a comment block listing the four packages and a commented `# %pip install numpy pandas matplotlib scipy`
  line, then the imports.
- **Data**: load from `data/<file>` next to the notebook; if that fails (as in Colab), from
  `https://raw.githubusercontent.com/white-sail-ai/website/main/public/notebooks/data/<file>`; if
  that fails too, build a synthetic stand-in and say so in the output. The notebook must never fail
  for lack of a network. No API keys.
- Explain each step in Markdown cells. End with questions or exercises for the reader.
- Save without outputs (Colab and Jupyter run them in seconds) and with a `python3` kernelspec.
- Figures follow the chart rules above: labeled axes with units, a title, a legend for two or more
  series, the course palette (`#2f62b5`, `#e07b1f`, `#0a9a8a`, `#8a5cd6`; navy `#1a3263` for one
  series).

## Time budgets

Module hours are fixed by the syllabus. Reading, lab and quiz minutes should add up to roughly the
module's hours; `course:check` warns when a module is off by more than 25%.

| Module | Hours | Lessons | Lab | Quiz | Minutes per lesson |
| --- | --- | --- | --- | --- | --- |
| 1 The financial system | 1.5 | 5 | 20 | 15 | about 12 |
| 2 Markets and asset classes | 2 | 6 | 20 | 15 | about 14 |
| 3 Accounting for engineers | 3 | 8 | 30 | 15 | about 17 |
| 4 Valuation | 3 | 8 | 30 | 15 | about 17 |
| 5 Risk, return and portfolios | 2 | 6 | 25 | 15 | about 13 |
| 6 Macro and rates | 1.5 | 6 | 15 | 15 | about 10 |
| 7 Derivatives | 1.5 | 5 | 25 | 15 | about 10 |
| 8 Investment strategies | 2.5 | 10 | 20 | 15 | about 12 |
| 9 Financial data and AI | 2 | 8 | 20 | 15 | about 11 |
| 10 Capstone | 1 | 2 | 30 | 10 | about 10 |

A lesson of 10 minutes is about 1,500 words; 17 minutes is about 2,500.

## Apple through the course

Apple is the running case. Each module picks it up where the last left it:

- **1**: a company that generates more cash than it reinvests, and returns it.
- **2**: its shares, bonds and buybacks as securities; AAPL in the order book.
- **3**: its 10-K: the three statements, segments, footnotes, ratios.
- **4**: its value: DCF, comps against peers, the EV-to-equity bridge.
- **5**: its beta and risk, and its place in a portfolio.
- **6**: its sensitivity to rates: discount rate, multiple and debt.
- **7**: options on AAPL: covered calls, protective puts, implied volatility.
- **8**: Apple through five investors' eyes.
- **9**: what an AI tool gets right and wrong reading its filings.
- **10**: a worked investment memo on Apple.
