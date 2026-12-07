"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { LabProps } from "../registry";
import { Choice, LabPanel, downloadText, useDraft } from "../kit";
import { useProgress } from "../../progress/ProgressProvider";
import styles from "../Lab.module.css";
import fi from "./FiveInvestors.module.css";
import { APPLE_FACTS, APPLE_SOURCE, FY_LABEL, FY_MONTHS } from "./appleFacts";
import {
  DECISIONS,
  INVESTORS,
  PROMPTS,
  SCAFFOLD,
  WRITTEN_AT,
  countWords,
  decisionLabel,
  fileSlug,
  fill,
  isApple,
  toMarkdown,
  type Decision,
  type InvestorId,
} from "./fiveInvestors";

// Module 8 lab: "Same company, five investors". The learner writes how five investor types would look
// at one company (Apple unless they name another), each to the module's template, with Apple's key
// figures beside them. Everything is saved as a draft in the learner's progress (so Export progress
// carries it), compared side by side, and downloaded as Markdown. Nothing leaves the browser.

const KEY = "strategies/five-investors";

type Draft = ReturnType<typeof useDraft>;

/** Every investor's answer and decision. Hooks can't run in a loop, so one call each, in a fixed order. */
function useInvestorDrafts(): { texts: Record<InvestorId, Draft>; decisions: Record<InvestorId, Draft> } {
  const longOnly = useDraft(`${KEY}/long-only`);
  const longShort = useDraft(`${KEY}/long-short`);
  const quant = useDraft(`${KEY}/quant`);
  const buyout = useDraft(`${KEY}/buyout`);
  const distressed = useDraft(`${KEY}/distressed`);
  const longOnlyDecision = useDraft(`${KEY}/long-only/decision`);
  const longShortDecision = useDraft(`${KEY}/long-short/decision`);
  const quantDecision = useDraft(`${KEY}/quant/decision`);
  const buyoutDecision = useDraft(`${KEY}/buyout/decision`);
  const distressedDecision = useDraft(`${KEY}/distressed/decision`);
  return {
    texts: { "long-only": longOnly, "long-short": longShort, quant, buyout, distressed },
    decisions: {
      "long-only": longOnlyDecision,
      "long-short": longShortDecision,
      quant: quantDecision,
      buyout: buyoutDecision,
      distressed: distressedDecision,
    },
  };
}

type Mode = "write" | "compare";

export default function FiveInvestors(props: LabProps) {
  void props;
  const { ready, persistent } = useProgress();
  const [company, setCompany, companyState] = useDraft(`${KEY}/company`, "Apple");
  const { texts, decisions } = useInvestorDrafts();
  const [mode, setMode] = useState<Mode>("write");
  const [active, setActive] = useState<InvestorId>("long-only");
  const tabs = useRef<Partial<Record<InvestorId, HTMLButtonElement | null>>>({});
  const uid = useId();
  const ids = (part: string, id?: string) => `${uid}-${part}${id ? `-${id}` : ""}`;

  if (!ready) {
    return (
      <div className={styles.loading} role="status">
        Loading your saved answers…
      </div>
    );
  }

  const name = company.trim() || "the company";
  const apple = isApple(company);
  const words = Object.fromEntries(INVESTORS.map((i) => [i.id, countWords(texts[i.id][0])])) as Record<InvestorId, number>;
  const written = INVESTORS.filter((i) => words[i.id] >= WRITTEN_AT).length;
  const allSaved = companyState.saved && INVESTORS.every((i) => texts[i.id][2].saved && decisions[i.id][2].saved);
  const status = !allSaved
    ? "Saving…"
    : persistent
      ? "All changes saved in this browser."
      : "Kept for this visit only: this browser is blocking storage, so download your work before you close the tab.";

  // From the comparison back to one investor's box, with the cursor in it.
  const edit = (id: InvestorId) => {
    setActive(id);
    setMode("write");
    requestAnimationFrame(() => document.getElementById(ids("text", id))?.focus());
  };

  // WAI-ARIA tabs: arrow keys move between tabs and select them (automatic activation); Home and End jump.
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const n = INVESTORS.length;
    const next =
      e.key === "ArrowRight" ? (index + 1) % n : e.key === "ArrowLeft" ? (index - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    const id = INVESTORS[next].id;
    setActive(id);
    tabs.current[id]?.focus();
  };

  const addScaffold = (id: InvestorId) => {
    texts[id][1](SCAFFOLD);
    const area = document.getElementById(ids("text", id)) as HTMLTextAreaElement | null;
    // After React has put the headings in: focus the box with the cursor after "Thesis: ".
    requestAnimationFrame(() => {
      area?.focus();
      const at = SCAFFOLD.indexOf("\n");
      area?.setSelectionRange(at, at);
    });
  };

  const download = () => {
    const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const md = toMarkdown({
      company: name,
      date,
      entries: INVESTORS.map((i) => ({ investor: i, text: texts[i.id][0], decision: decisions[i.id][0] })),
      facts: apple ? APPLE_FACTS.map((f) => ({ label: f.label, value: f.value, period: f.periodLong })) : undefined,
      source: apple ? APPLE_SOURCE : undefined,
    });
    downloadText(`five-investors-${fileSlug(name)}.md`, md);
  };

  return (
    <div className={styles.lab}>
      <LabPanel
        title="Set up"
        note="Everything you write stays in this browser; nothing is sent anywhere. It saves as you type and travels with Export progress."
      >
        <div className={fi.setup}>
          <div className={fi.field}>
            <label htmlFor={ids("company")} className={fi.label}>
              Company
            </label>
            <input
              id={ids("company")}
              type="text"
              className={fi.input}
              value={company}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setCompany(e.target.value)}
              aria-describedby={ids("company-hint")}
            />
            <p id={ids("company-hint")} className={styles.hint}>
              Apple is the course&apos;s running case. Name another company if you prefer; the facts panel stays Apple&apos;s, for
              comparison.
            </p>
          </div>
          <div className={fi.progress}>
            <p className={fi.progressText} aria-live="polite">
              <strong>
                {written} of {INVESTORS.length}
              </strong>{" "}
              views written
            </p>
            <ol className={fi.segments} aria-hidden="true">
              {INVESTORS.map((i) => (
                <li key={i.id} data-done={words[i.id] >= WRITTEN_AT ? "" : undefined} />
              ))}
            </ol>
            <p className={styles.hint}>A view counts as written at {WRITTEN_AT} words (the template headings don&apos;t count).</p>
          </div>
        </div>
        <Choice
          legend="View"
          options={[
            { value: "write", label: "Write one at a time" },
            { value: "compare", label: "Compare side by side" },
          ]}
          value={mode}
          onChange={setMode}
        />
        <div className={styles.toolbar}>
          <button type="button" className="button button-primary" onClick={download}>
            Download as Markdown
          </button>
          <p className={styles.status}>{status}</p>
        </div>
      </LabPanel>

      {mode === "write" ? (
        <div className={fi.wrap}>
          <h2 className="sr-only">The five investors</h2>
          <div role="tablist" aria-label="Five investors" className={fi.tablist}>
            {INVESTORS.map((inv, index) => {
              const selected = inv.id === active;
              const w = words[inv.id];
              return (
                <button
                  key={inv.id}
                  ref={(el) => {
                    tabs.current[inv.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={ids("tab", inv.id)}
                  aria-selected={selected}
                  aria-controls={ids("panel", inv.id)}
                  tabIndex={selected ? 0 : -1}
                  className={fi.tab}
                  onClick={() => setActive(inv.id)}
                  onKeyDown={(e) => onTabKey(e, index)}
                >
                  <span className={fi.tabName}>{inv.tab}</span>
                  <span className={fi.tabStatus} data-done={w >= WRITTEN_AT ? "" : undefined}>
                    {w >= WRITTEN_AT ? (
                      <>
                        <span aria-hidden="true">✓ </span>Written
                      </>
                    ) : w === 0 ? (
                      "Not started"
                    ) : (
                      `${w} ${w === 1 ? "word" : "words"}`
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={fi.workspace}>
            <div className={fi.panels}>
              {INVESTORS.map((inv) => {
                const [text, setText] = texts[inv.id];
                const [decision, setDecision] = decisions[inv.id];
                const w = words[inv.id];
                return (
                  <div
                    key={inv.id}
                    role="tabpanel"
                    id={ids("panel", inv.id)}
                    aria-labelledby={ids("tab", inv.id)}
                    hidden={inv.id !== active}
                    tabIndex={0}
                    className={fi.panel}
                  >
                    <h3 className={fi.investorName}>{inv.name}</h3>
                    <dl className={fi.brief}>
                      <div>
                        <dt>Objective</dt>
                        <dd>{inv.objective}</dd>
                      </div>
                      <div>
                        <dt>Constraints</dt>
                        <dd>{inv.constraints}</dd>
                      </div>
                    </dl>

                    <div className={fi.prompts}>
                      <p className={fi.promptsTitle}>Write to the Module 8 template</p>
                      <ol>
                        {PROMPTS.map((p) => (
                          <li key={p.heading}>
                            <strong>{p.heading}.</strong> {fill(p.prompt, name)}
                          </li>
                        ))}
                      </ol>
                      <p className={fi.nudge}>
                        <strong>Think about:</strong> {fill(inv.nudge, name)}
                      </p>
                    </div>

                    <Choice
                      legend={`This investor's decision on ${name}`}
                      options={DECISIONS}
                      value={(decision || null) as Decision | null}
                      onChange={setDecision}
                    />

                    <div className={fi.field}>
                      <div className={fi.fieldTop}>
                        <label htmlFor={ids("text", inv.id)} className={fi.label}>
                          How the {inv.tab.toLowerCase()} investor sees {name}
                        </label>
                        {text.trim() === "" && (
                          <button type="button" className={fi.smallButton} onClick={() => addScaffold(inv.id)}>
                            Add the template headings
                          </button>
                        )}
                      </div>
                      <textarea
                        id={ids("text", inv.id)}
                        className={`${styles.textarea} ${fi.textarea}`}
                        rows={12}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        aria-describedby={ids("count", inv.id)}
                      />
                      <p id={ids("count", inv.id)} className={fi.count}>
                        {w} {w === 1 ? "word" : "words"}.{" "}
                        {w >= WRITTEN_AT ? "This view counts as written." : `It counts as written at ${WRITTEN_AT} words.`}
                      </p>
                    </div>

                    <p className={fi.lesson}>
                      Lesson:{" "}
                      <Link href={inv.lesson.href} className={fi.link}>
                        {inv.lesson.title}
                      </Link>
                    </p>
                  </div>
                );
              })}
            </div>

            <aside className={fi.facts} aria-labelledby={ids("facts")}>
              <h3 id={ids("facts")} className={fi.factsTitle}>
                Apple facts
              </h3>
              <p className={fi.factsNote}>
                From Apple&apos;s 10-K. {FY_LABEL} ran {FY_MONTHS}; amounts &ldquo;at&rdquo; a date are balances on that day.
              </p>
              {!apple && (
                <p className={fi.factsNote}>
                  <strong>For comparison:</strong> these are Apple&apos;s figures. Find the same lines in {name}&apos;s latest annual
                  report.
                </p>
              )}
              <dl className={fi.factList}>
                {APPLE_FACTS.map((f) => (
                  <div key={f.id}>
                    <dt>{f.label}</dt>
                    <dd>
                      <span className={fi.factValue}>{f.value}</span> <span className={fi.factPeriod}>{f.period}</span>
                      {f.how && <span className={fi.factHow}>{f.how}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
              {APPLE_SOURCE && (
                <p className={fi.factsNote}>
                  Source:{" "}
                  <a href={APPLE_SOURCE.url} className={fi.link} target="_blank" rel="noopener noreferrer">
                    {APPLE_SOURCE.title}
                    <span className="sr-only"> (SEC EDGAR, opens in a new tab)</span>
                  </a>
                </p>
              )}
            </aside>
          </div>
        </div>
      ) : (
        <LabPanel
          title={`Five views of ${name}, side by side`}
          note="What to notice: the company is the same in every column. The decisions differ because each investor has a different objective, horizon, edge and set of constraints, not because one of them read the numbers wrong."
        >
          <ul className={fi.chips} aria-label="The five decisions">
            {INVESTORS.map((i) => (
              <li key={i.id} className={fi.chip}>
                <span className={fi.chipName}>{i.tab}</span>
                <span className={fi.chipDecision}>{decisionLabel(decisions[i.id][0])}</span>
              </li>
            ))}
          </ul>
          <div className={fi.compareScroll} role="region" aria-labelledby={ids("compare-caption")} tabIndex={0}>
            <table className={fi.compare}>
              <caption id={ids("compare-caption")} className="sr-only">
                Your five investor views of {name}, side by side. Scroll sideways to see every column.
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Row</span>
                  </th>
                  {INVESTORS.map((i) => (
                    <th key={i.id} scope="col">
                      {i.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Decision</th>
                  {INVESTORS.map((i) => (
                    <td key={i.id} className={fi.decisionCell}>
                      {decisionLabel(decisions[i.id][0])}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Their view</th>
                  {INVESTORS.map((i) => (
                    <td key={i.id} className={fi.answer}>
                      {texts[i.id][0].trim() ? texts[i.id][0] : <em className={fi.empty}>Not written yet.</em>}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">Words</th>
                  {INVESTORS.map((i) => (
                    <td key={i.id}>{words[i.id]}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">
                    <span className="sr-only">Edit</span>
                  </th>
                  {INVESTORS.map((i) => (
                    <td key={i.id}>
                      <button type="button" className={fi.smallButton} onClick={() => edit(i.id)}>
                        Edit<span className="sr-only"> the {i.tab.toLowerCase()} view</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className={styles.hint}>On a narrow screen, scroll the table sideways to see all five columns.</p>
        </LabPanel>
      )}
    </div>
  );
}
