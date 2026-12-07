"use client";

import Link from "next/link";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import type { LabProps } from "../registry";
import { Choice, LabPanel, Readout, Readouts, downloadText, useDraft } from "../kit";
import { useProgress } from "../../progress/ProgressProvider";
import styles from "../Lab.module.css";
import m from "./Memo.module.css";
import {
  CHECKLIST,
  LENSES,
  RECOMMENDATIONS,
  SECTIONS,
  TOTAL_TARGET,
  countWords,
  fileSlug,
  formatDate,
  lensLabel,
  lengthStatus,
  memoTitle,
  recommendationLabel,
  toBlocks,
  toMarkdown,
  todayIso,
  type Inline,
  type Memo,
  type Recommendation,
  type SectionId,
} from "./memo";

// Module 10 lab: the investment-memo template. Six sections from the syllabus, each with guiding
// prompts, a target length and a live word count; the header fields; a self-review checklist kept in
// progress.capstone.checklist; a formatted preview; and a Markdown download. Every field is a draft in
// the learner's progress (so Export progress carries it). Nothing leaves the browser.

const KEY = "capstone/memo";

type Draft = ReturnType<typeof useDraft>;
type Field = "company" | "ticker" | "date" | "author" | "lens" | "recommendation";

/** Every field of the memo. Hooks can't run in a loop, so one call each, in a fixed order. */
function useMemoDrafts(): { fields: Record<Field, Draft>; sections: Record<SectionId, Draft> } {
  const company = useDraft(`${KEY}/company`);
  const ticker = useDraft(`${KEY}/ticker`);
  const date = useDraft(`${KEY}/date`);
  const author = useDraft(`${KEY}/author`);
  const lens = useDraft(`${KEY}/lens`);
  const recommendation = useDraft(`${KEY}/recommendation`);
  const companyAndLens = useDraft(`${KEY}/company-and-lens`);
  const business = useDraft(`${KEY}/business`);
  const valuation = useDraft(`${KEY}/valuation`);
  const risks = useDraft(`${KEY}/risks`);
  const decision = useDraft(`${KEY}/decision`);
  const ai = useDraft(`${KEY}/ai`);
  return {
    fields: { company, ticker, date, author, lens, recommendation },
    sections: { "company-and-lens": companyAndLens, business, valuation, risks, decision, ai },
  };
}

function Text({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) => (p.strong ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>))}
    </>
  );
}

/** The learner's text as paragraphs and lists. React escapes it: nothing typed is ever run as HTML. */
function Formatted({ text }: { text: string }) {
  const blocks = toBlocks(text);
  if (blocks.length === 0) return <p className={m.empty}>Not written yet.</p>;
  return (
    <>
      {blocks.map((b, i) => {
        if (b.kind === "p") {
          return (
            <p key={i}>
              {b.lines.map((line, j) => (
                <span key={j}>
                  {j > 0 && <br />}
                  <Text parts={line} />
                </span>
              ))}
            </p>
          );
        }
        const items = b.items.map((item, j) => (
          <li key={j}>
            <Text parts={item} />
          </li>
        ));
        return b.kind === "ul" ? <ul key={i}>{items}</ul> : <ol key={i}>{items}</ol>;
      })}
    </>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  hint,
  optional,
  children,
  ...input
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  optional?: boolean;
  children?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "value" | "onChange">) {
  return (
    <div className={m.field}>
      <label htmlFor={id} className={m.label}>
        {label}
        {optional && <span className={m.optional}> (optional)</span>}
      </label>
      <div className={m.inputRow}>
        <input
          id={id}
          className={m.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          {...input}
        />
        {children}
      </div>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

type Mode = "write" | "preview";

export default function MemoTemplate(props: LabProps) {
  void props;
  const { ready, persistent, progress, actions } = useProgress();
  const { fields, sections } = useMemoDrafts();
  const [mode, setMode] = useState<Mode>("write");
  const uid = useId();
  const ids = (part: string) => `${uid}-${part}`;

  if (!ready) {
    return (
      <div className={styles.loading} role="status">
        Loading your saved memo…
      </div>
    );
  }

  const memo: Memo = {
    company: fields.company[0],
    ticker: fields.ticker[0],
    date: fields.date[0],
    author: fields.author[0],
    lens: fields.lens[0],
    recommendation: fields.recommendation[0],
    sections: Object.fromEntries(SECTIONS.map((s) => [s.id, sections[s.id][0]])) as Record<SectionId, string>,
  };
  const words = Object.fromEntries(SECTIONS.map((s) => [s.id, countWords(memo.sections[s.id])])) as Record<SectionId, number>;
  const totalWords = SECTIONS.reduce((sum, s) => sum + words[s.id], 0);
  const written = SECTIONS.filter((s) => words[s.id] >= s.target[0]).length;
  const checklist = progress.capstone.checklist;
  const checked = CHECKLIST.filter((c) => checklist[c.id]).length;
  const totalStatus = lengthStatus(totalWords, TOTAL_TARGET);

  const allSaved = [...Object.values(fields), ...Object.values(sections)].every((d) => d[2].saved);
  const status = !allSaved
    ? "Saving…"
    : persistent
      ? "All changes saved in this browser."
      : "Kept for this visit only: this browser is blocking storage, so download your memo before you close the tab.";

  const download = () => {
    const md = toMarkdown(memo, checklist, todayIso(new Date()));
    const name = [memo.company, memo.ticker].map((s) => s.trim()).find(Boolean) ?? "";
    downloadText(`investment-memo-${fileSlug(name || "draft")}.md`, md);
  };

  const downloadButton = (
    <button type="button" className="button button-primary" onClick={download}>
      Download as Markdown
    </button>
  );

  return (
    <div className={styles.lab}>
      <p className={m.privacy}>
        <strong>Everything stays in this browser; nothing is sent anywhere.</strong>{" "}
        {persistent
          ? "Your memo saves as you type and travels with Export progress, so you can move it to another browser."
          : "This browser is blocking storage, so your memo lasts only until you close the tab. Download it before you leave."}
      </p>

      <LabPanel title="Memo details" note="The header an investment committee reads first.">
        <div className={m.grid}>
          <TextField id={ids("company")} label="Company" value={memo.company} onChange={fields.company[1]} autoComplete="off" />
          <TextField
            id={ids("ticker")}
            label="Ticker"
            value={memo.ticker}
            onChange={(v) => fields.ticker[1](v.toUpperCase())}
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
          />
          <TextField id={ids("date")} label="Date" type="date" value={memo.date} onChange={fields.date[1]}>
            <button type="button" className={m.smallButton} onClick={() => fields.date[1](todayIso(new Date()))}>
              Today
            </button>
          </TextField>
          <TextField id={ids("author")} label="Author" optional value={memo.author} onChange={fields.author[1]} autoComplete="name" />
        </div>

        <div className={m.field}>
          <label htmlFor={ids("lens")} className={m.label}>
            Strategy lens (from Module 8)
          </label>
          <select
            id={ids("lens")}
            className={m.select}
            value={memo.lens}
            onChange={(e) => fields.lens[1](e.target.value)}
            aria-describedby={ids("lens-hint")}
          >
            <option value="">Choose a lens…</option>
            {LENSES.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
          <p id={ids("lens-hint")} className={styles.hint}>
            The lens decides what matters: a buyout fund and a quant fund read the same 10-K for different things.
          </p>
        </div>

        <Choice
          legend="Recommendation"
          options={RECOMMENDATIONS}
          value={(memo.recommendation || null) as Recommendation | null}
          onChange={fields.recommendation[1]}
        />

        <p className={m.links}>
          To see the finished product, read the{" "}
          <Link href="/learn/capstone/worked-memo-apple" className={m.link}>
            worked example memo on Apple
          </Link>
          ; for how each section earns its place, see{" "}
          <Link href="/learn/capstone/writing-the-memo" className={m.link}>
            Writing the memo
          </Link>
          .
        </p>
      </LabPanel>

      <LabPanel title="Write, preview, download">
        <Readouts label="Memo progress">
          <Readout label="Sections at target" value={`${written} of ${SECTIONS.length}`} note="A section counts once it reaches its target's lower end." />
          <Readout
            label="Words"
            value={totalWords.toLocaleString("en-US")}
            note={`Target ${TOTAL_TARGET[0].toLocaleString("en-US")}–${TOTAL_TARGET[1].toLocaleString("en-US")}: ${totalStatus.text}.`}
          />
          <Readout label="Checklist" value={`${checked} of ${CHECKLIST.length}`} note="Ticked below, after you write." />
        </Readouts>
        <Choice
          legend="View"
          options={[
            { value: "write", label: "Write" },
            { value: "preview", label: "Preview the memo" },
          ]}
          value={mode}
          onChange={setMode}
        />
        <div className={styles.toolbar}>
          {downloadButton}
          <p className={styles.status}>{status}</p>
        </div>
      </LabPanel>

      {mode === "write" ? (
        SECTIONS.map((s) => {
          const [text, setText] = sections[s.id];
          const w = words[s.id];
          const st = lengthStatus(w, s.target);
          return (
            <LabPanel key={s.id} title={`${s.number}. ${s.title}`} note={s.purpose}>
              <ul className={m.prompts}>
                {s.prompts.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
              {s.id === "decision" && (
                <p className={m.recap}>
                  Your recommendation:{" "}
                  <strong>{recommendationLabel(memo.recommendation) || "not chosen yet"}</strong> (set it in Memo details).
                </p>
              )}
              {s.id === "company-and-lens" && (
                <p className={m.recap}>
                  Your lens: <strong>{lensLabel(memo.lens) || "not chosen yet"}</strong> (set it in Memo details).
                </p>
              )}
              <div className={m.field}>
                <label htmlFor={ids(`text-${s.id}`)} className={m.label}>
                  Section {s.number}: your text
                </label>
                <textarea
                  id={ids(`text-${s.id}`)}
                  className={`${styles.textarea} ${m.textarea}`}
                  rows={s.target[1] >= 250 ? 12 : 8}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  aria-describedby={ids(`count-${s.id}`)}
                />
                <p id={ids(`count-${s.id}`)} className={m.count} data-kind={st.kind}>
                  <span className={m.countWords}>
                    {w} {w === 1 ? "word" : "words"}
                  </span>{" "}
                  · target {s.target[0]}–{s.target[1]} · {st.text}
                </p>
              </div>
            </LabPanel>
          );
        })
      ) : (
        <LabPanel title="Preview" note="How the memo reads as a document. Blank lines start new paragraphs; lines starting with “- ” become bullet lists, “1. ” numbered lists, and **text** bold.">
          <article className={m.memo} aria-labelledby={ids("memo-title")}>
            <h3 id={ids("memo-title")} className={m.memoTitle}>
              {memoTitle(memo.company, memo.ticker)}
            </h3>
            <dl className={m.memoMeta}>
              <div>
                <dt>Date</dt>
                <dd>{memo.date ? formatDate(memo.date) : "Not set (the download uses today's date)"}</dd>
              </div>
              {memo.author.trim() && (
                <div>
                  <dt>Author</dt>
                  <dd>{memo.author.trim()}</dd>
                </div>
              )}
              <div>
                <dt>Strategy lens</dt>
                <dd>{lensLabel(memo.lens) || "Not chosen"}</dd>
              </div>
              <div>
                <dt>Recommendation</dt>
                <dd className={m.recommendation}>{recommendationLabel(memo.recommendation) || "Not chosen"}</dd>
              </div>
            </dl>
            {SECTIONS.map((s) => (
              <section key={s.id} className={m.memoSection} aria-labelledby={ids(`h-${s.id}`)}>
                <h4 id={ids(`h-${s.id}`)} className={m.memoHeading}>
                  {s.number}. {s.title}
                </h4>
                <Formatted text={memo.sections[s.id]} />
              </section>
            ))}
          </article>
        </LabPanel>
      )}

      <LabPanel
        title="Self-review checklist"
        note="Read the memo as a skeptical investment committee would, then tick what is true. Anything you can't tick is the next thing to fix."
      >
        <fieldset className={m.checklist}>
          <legend className="sr-only">Self-review checklist</legend>
          <ul>
            {CHECKLIST.map((c) => (
              <li key={c.id}>
                <label className={m.check}>
                  <input
                    type="checkbox"
                    checked={checklist[c.id] === true}
                    onChange={(e) => void actions.setCapstoneItem(c.id, e.target.checked)}
                  />
                  <span>{c.text}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <p className={m.checkCount} aria-live="polite">
          {checked} of {CHECKLIST.length} checked.
          {checked === CHECKLIST.length ? " The memo is ready to share." : ""}
        </p>
        <div className={styles.toolbar}>
          {downloadButton}
          <p className={styles.status}>The download includes the checklist and which items you ticked.</p>
        </div>
      </LabPanel>
    </div>
  );
}
