"use client";

import { useId, useRef, useState } from "react";
import type { LabProps } from "../registry";
import { Choice, LabPanel } from "../kit";
import labStyles from "../Lab.module.css";
import styles from "./Ledger.module.css";
import {
  ACCOUNTS,
  COMPANY,
  OPENING,
  TXNS,
  diagnose,
  effects,
  isBalanced,
  money,
  post,
  postAll,
  rowChanges,
  statements,
  totals,
  withAmounts,
  type CashMove,
  type Line,
  type Row,
  type StatementId,
  type Statements,
} from "./ledger";

// Module 3 lab: "Break the ledger". A hypothetical hardware startup posts ten transactions, one at a
// time. Before each, the learner predicts which statements will change and which way cash will move;
// posting shows the journal entry's effect on the balance sheet, income statement and cash flow
// statement (indirect method), with the changed lines marked. Break mode lets the learner edit one
// side of the entry and watch both checks fail, then fix it. All numbers are hypothetical.

const STATEMENTS: { id: StatementId; name: string }[] = [
  { id: "bs", name: "Balance sheet" },
  { id: "is", name: "Income statement" },
  { id: "cf", name: "Cash flow statement" },
];

const CASH_WORDS: Record<CashMove, string> = { up: "goes up", down: "goes down", same: "doesn't change" };

type Prediction = { bs: boolean; is: boolean; cf: boolean; cash: CashMove | null; touched: boolean };
const EMPTY: Prediction = { bs: false, is: false, cf: false, cash: null, touched: false };

const START = statements(OPENING);

// The right answers, from the scripted entries (they don't depend on what came before).
const TRUTH = (() => {
  let b = OPENING;
  return TXNS.map((t) => {
    const before = statements(b);
    b = post(b, t.lines);
    return effects(before, statements(b));
  });
})();

const num = (v: number) => {
  const a = Math.abs(v);
  return `${v < -1e-9 ? "−" : ""}${a.toLocaleString("en-US", { maximumFractionDigits: a % 1 === 0 ? 0 : 1 })}`;
};
const delta = (v: number) => (v > 0 ? `+${num(v)}` : num(v));
const listWords = (xs: string[]) =>
  xs.length === 0 ? "none" : xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
const changedNames = (s: Record<StatementId, boolean>) => STATEMENTS.filter((x) => s[x.id]).map((x) => x.name.toLowerCase());

function statementsRight(p: Prediction, k: number) {
  const t = TRUTH[k].statements;
  return p.bs === t.bs && p.is === t.is && p.cf === t.cf;
}

/** An amount cell in break mode. Its text is local so a half-typed number isn't fought; an empty field posts 0. */
function AmountInput({ initial, onChange, labelledBy }: { initial: number; onChange: (v: number) => void; labelledBy: string }) {
  const [text, setText] = useState(String(initial));
  return (
    <input
      type="number"
      inputMode="decimal"
      className={styles.amount}
      min={0}
      max={99999}
      step={10}
      value={text}
      aria-labelledby={labelledBy}
      onChange={(e) => {
        setText(e.target.value);
        const raw = e.target.value.trim();
        const v = Number(raw);
        if (raw === "") onChange(0);
        else if (Number.isFinite(v)) onChange(Math.min(99999, Math.max(0, v)));
      }}
    />
  );
}

function JournalTable({
  lines,
  scripted,
  editing,
  version,
  onEdit,
}: {
  lines: Line[];
  scripted: Line[];
  editing: boolean;
  version: number;
  onEdit: (index: number, amount: number) => void;
}) {
  const id = useId();
  const tot = totals(lines);
  return (
    <div className={labStyles.scroll} tabIndex={0} role="region" aria-labelledby={`${id}-cap`}>
      <table className={`${labStyles.table} ${styles.journal}`}>
        <caption id={`${id}-cap`} className={styles.caption}>
          Journal entry ($ thousands)
        </caption>
        <thead>
          <tr>
            <th scope="col">Account</th>
            <th scope="col" id={`${id}-dr`}>
              Debit
            </th>
            <th scope="col" id={`${id}-cr`}>
              Credit
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, k) => {
            const rowId = `${id}-r${k}`;
            const changed = Math.abs(l.amount - scripted[k].amount) > 1e-9;
            const cell = (side: "debit" | "credit") =>
              l.side !== side ? null : editing ? (
                <AmountInput
                  key={`${version}-${k}`}
                  initial={l.amount}
                  labelledBy={`${rowId} ${id}-${side === "debit" ? "dr" : "cr"}`}
                  onChange={(v) => onEdit(k, v)}
                />
              ) : (
                num(l.amount)
              );
            return (
              <tr key={k} data-edited={changed ? "" : undefined}>
                <th scope="row" id={rowId} className={l.side === "credit" ? styles.creditAccount : undefined}>
                  {ACCOUNTS[l.account].name}
                  {changed && <span className={styles.editedTag}> (edited; scripted {num(scripted[k].amount)})</span>}
                </th>
                <td>{cell("debit")}</td>
                <td>{cell("credit")}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr data-error={tot.balanced ? undefined : ""}>
            <th scope="row">
              Totals{" "}
              <span className={styles.totalsNote}>
                {tot.balanced ? "(debits = credits)" : `(debits ≠ credits: off by ${num(Math.abs(tot.diff))})`}
              </span>
            </th>
            <td>{num(tot.debits)}</td>
            <td>{num(tot.credits)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function StatementTable({
  caption,
  rows,
  start,
  changes,
  extra,
}: {
  caption: string;
  rows: Row[];
  /** Start-of-period values (the balance sheet's first column). */
  start?: Row[];
  /** Lines moved by this entry, or null before it's posted. */
  changes: Map<string, number> | null;
  extra?: { label: string; value: number; error: boolean; note?: string };
}) {
  const id = useId();
  const moved = changes ? changes.size : 0;
  return (
    <div className={styles.statement}>
      <div className={labStyles.scroll} tabIndex={0} role="region" aria-labelledby={id}>
        <table className={`${labStyles.table} ${styles.stmt}`}>
          <caption id={id} className={styles.caption}>
            {caption}
            <span className={styles.captionNote}>
              {changes ? (moved ? ` ${moved} ${moved === 1 ? "line" : "lines"} changed` : " No change") : ""}
            </span>
          </caption>
          <thead>
            <tr>
              <th scope="col">$ thousands</th>
              {start && <th scope="col">Start</th>}
              <th scope="col">{start ? "Now" : "To date"}</th>
              <th scope="col">This entry</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const ch = changes?.get(r.id);
              return (
                <tr key={r.id} data-changed={ch !== undefined ? "" : undefined} data-total={r.total ? "" : undefined}>
                  <th scope="row" className={r.sub ? styles.sub : undefined}>
                    {r.label}
                  </th>
                  {start && <td>{num(start.find((x) => x.id === r.id)?.value ?? 0)}</td>}
                  <td>{num(r.value)}</td>
                  <td className={styles.deltaCell}>
                    {ch !== undefined && (
                      <>
                        <span aria-hidden="true" className={styles.marker}>
                          ◆{" "}
                        </span>
                        {delta(ch)}
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          {extra && (
            <tfoot>
              <tr data-error={extra.error ? "" : undefined}>
                <th scope="row">
                  {extra.label}
                  {extra.note && <span className={styles.totalsNote}> {extra.note}</span>}
                </th>
                {start && <td />}
                <td>{num(extra.value)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

function CheckLine({ s, explain }: { s: Statements; explain: string }) {
  const c = s.check;
  const bsOk = Math.abs(c.gap) < 1e-9;
  const cfOk = Math.abs(c.cashGap) < 1e-9;
  return (
    <div className={styles.check} data-state={bsOk && cfOk ? "ok" : "fail"} aria-live="polite" aria-atomic="true">
      <p>
        <span aria-hidden="true" className={styles.checkIcon}>
          {bsOk ? "✓" : "✗"}
        </span>
        <strong>{bsOk ? "Balanced." : "Out of balance."}</strong> Assets {money(c.assets)} {bsOk ? "=" : "≠"} liabilities{" "}
        {money(c.liabilities)} + equity {money(c.equity)}
        {bsOk ? "." : `: off by ${money(Math.abs(c.gap))}.`}
      </p>
      <p>
        <span aria-hidden="true" className={styles.checkIcon}>
          {cfOk ? "✓" : "✗"}
        </span>
        <strong>{cfOk ? "Cash ties." : "Cash doesn't tie."}</strong> CFO {money(c.cfo)} + CFI {money(c.cfi)} + CFF {money(c.cff)} ={" "}
        {money(c.cfTotal)} {cfOk ? "=" : "≠"} the change in cash on the balance sheet, {money(c.deltaCash)} ({money(c.cashStart)} to{" "}
        {money(c.cashNow)}){cfOk ? "." : `: off by ${money(Math.abs(c.cashGap))}.`}
      </p>
      {explain && <p className={styles.explain}>{explain}</p>}
    </div>
  );
}

export default function BreakTheLedger(props: LabProps) {
  void props;
  // i: the transaction in hand (0-9). posted: whether it has been posted yet.
  const [i, setI] = useState(0);
  const [posted, setPosted] = useState(false);
  const [edits, setEdits] = useState<Record<number, number[]>>({});
  const [breakMode, setBreakMode] = useState(false);
  const [version, setVersion] = useState(0);
  const [preds, setPreds] = useState<Record<number, Prediction>>({});
  const summaryRef = useRef<HTMLDivElement>(null);

  const t = TXNS[i];
  const entries = TXNS.map((x, k) => withAmounts(x, edits[k]));
  const before = statements(postAll(entries.slice(0, i)));
  const after = posted ? statements(postAll(entries.slice(0, i + 1))) : before;
  const changes = posted
    ? { bs: rowChanges(before.bs, after.bs), is: rowChanges(before.is, after.is), cf: rowChanges(before.cf, after.cf) }
    : null;
  const entryBalanced = totals(entries[i]).balanced;
  const booksBalanced = isBalanced(after.check);
  const explain = posted ? diagnose(t, entries[i], before, after) : "";
  const editing = posted && (breakMode || !entryBalanced);
  const pred = preds[i] ?? EMPTY;
  const truth = TRUTH[i];
  const done = posted && i === TXNS.length - 1;
  const edited = Object.entries(edits).some(
    ([k, a]) => Number(k) < (posted ? i + 1 : i) && a.some((v, j) => v !== TXNS[Number(k)].lines[j].amount),
  );

  // Running score over the transactions posted with a prediction.
  const scored = Array.from({ length: posted ? i + 1 : i }, (_, k) => k).filter((k) => preds[k]?.touched);
  const rightStatements = scored.filter((k) => statementsRight(preds[k], k)).length;
  const rightCash = scored.filter((k) => preds[k].cash === TRUTH[k].cash).length;

  const setPred = (p: Partial<Prediction>) => setPreds((all) => ({ ...all, [i]: { ...(all[i] ?? EMPTY), ...p, touched: true } }));
  const setAmount = (k: number, v: number) =>
    setEdits((all) => {
      const cur = all[i] ?? t.lines.map((l) => l.amount);
      return { ...all, [i]: cur.map((x, j) => (j === k ? v : x)) };
    });
  const restore = () => {
    setEdits((all) => {
      const next = { ...all };
      delete next[i];
      return next;
    });
    setVersion((v) => v + 1);
  };
  const oneSided = () => {
    setBreakMode(true);
    setEdits((all) => ({ ...all, [i]: t.lines.map((l) => (l.side === "credit" ? 0 : l.amount)) }));
    setVersion((v) => v + 1);
  };

  const back = () => {
    setBreakMode(false);
    if (posted) {
      // Un-post the transaction in hand: its edits go with it.
      restore();
      setPosted(false);
    } else if (i > 0) {
      setI(i - 1);
      setPosted(true);
    }
  };
  const next = () => {
    setBreakMode(false);
    if (!posted) setPosted(true);
    else if (i < TXNS.length - 1) {
      setI(i + 1);
      setPosted(false);
    }
  };
  const reset = () => {
    setI(0);
    setPosted(false);
    setEdits({});
    setPreds({});
    setBreakMode(false);
    setVersion((v) => v + 1);
  };

  const feedback = posted
    ? pred.touched
      ? `${statementsRight(pred, i) ? "Statements: right." : `Statements: not quite. This entry changed the ${listWords(changedNames(truth.statements))}.`} ${
          pred.cash === null
            ? "You didn't call cash."
            : pred.cash === truth.cash
              ? "Cash: right."
              : `Cash: not quite. Cash ${CASH_WORDS[truth.cash]}.`
        }`
      : `You posted without predicting. This entry changes the ${listWords(changedNames(truth.statements))}, and cash ${CASH_WORDS[truth.cash]}.`
    : "";
  const tally = scored.length
    ? `Predictions so far: statements right ${rightStatements} of ${scored.length}, cash right ${rightCash} of ${scored.length}.`
    : "";

  const final = after;
  const ni = final.is.find((r) => r.id === "netIncome")!.value;

  return (
    <div className={labStyles.lab}>
      <LabPanel
        title={`The books of ${COMPANY}`}
        note={`${COMPANY} is a hypothetical hardware startup; every number here is made up for the exercise. Amounts are in $ thousands. Post its ten transactions in order: predict, post, then read the three statements below.`}
      >
        <ol className={styles.progress} aria-label="Transactions">
          {TXNS.map((x, k) => {
            const state = k < i || (k === i && posted) ? "posted" : k === i ? "current" : "todo";
            return (
              <li key={x.id} data-state={state} aria-current={k === i ? "step" : undefined}>
                <span aria-hidden="true">{state === "posted" ? "✓" : k + 1}</span>
                <span className="sr-only">
                  {k + 1}. {x.title}, {state === "posted" ? "posted" : state === "current" ? "in hand, not posted yet" : "to do"}
                </span>
              </li>
            );
          })}
        </ol>

        <div className={styles.txn}>
          <p className={styles.txnTag}>
            Transaction {i + 1} of {TXNS.length}
            {posted ? ": posted" : ": not posted yet"}
          </p>
          <h3 className={styles.txnTitle}>{t.title}</h3>
          <p className={styles.txnText}>{t.text}</p>
          <JournalTable lines={posted ? entries[i] : t.lines} scripted={t.lines} editing={editing} version={version} onEdit={setAmount} />
        </div>

        {!posted ? (
          <div className={labStyles.predict}>
            <p className={labStyles.verdict}>Predict before you post.</p>
            <fieldset className={labStyles.choice}>
              <legend>Which statements will change? Count a statement if any line on it moves.</legend>
              <div className={labStyles.choiceRow}>
                {STATEMENTS.map((s) => (
                  <label key={s.id} className={labStyles.choiceOption} data-checked={pred[s.id] ? "" : undefined}>
                    <input type="checkbox" checked={pred[s.id]} onChange={(e) => setPred({ [s.id]: e.target.checked })} />
                    <span>{s.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Choice
              legend="Cash on the balance sheet…"
              options={[
                { value: "up", label: "goes up" },
                { value: "down", label: "goes down" },
                { value: "same", label: "doesn't change" },
              ]}
              value={pred.cash}
              onChange={(v) => setPred({ cash: v })}
            />
          </div>
        ) : (
          <div className={styles.reveal}>
            <p className={labStyles.verdict}>{feedback}</p>
            <p>
              <strong>What to notice.</strong> {t.notice}
            </p>
          </div>
        )}

        <div className={styles.nav}>
          <button type="button" className={`button button-ghost ${styles.navButton}`} onClick={back} disabled={i === 0 && !posted}>
            Back
          </button>
          <button
            type="button"
            className={`button button-primary ${styles.navButton}`}
            onClick={done ? () => summaryRef.current?.focus() : next}
            disabled={posted && !booksBalanced}
          >
            {done ? "Read the summary" : posted ? "Next transaction" : "Post the entry"}
          </button>
          <button type="button" className={`button button-ghost ${styles.navButton}`} onClick={reset}>
            Reset
          </button>
        </div>
        {posted && !booksBalanced && (
          <p className={styles.blocked}>
            Next is off until the books balance: a real ledger refuses an entry whose debits and credits differ.
          </p>
        )}
        {tally && <p className={labStyles.count}>{tally}</p>}
        <p className="sr-only" aria-live="polite">
          {feedback}
        </p>

        {posted && (
          <div className={styles.breakBox}>
            <h3 className={styles.breakTitle}>Break the ledger</h3>
            <p className={labStyles.note}>
              Turn on break mode to edit the amounts in the entry above. Change one side only, or clear a field to post a one-sided entry,
              and watch the check line and the statements. Then fix it: make debits equal credits again, or restore the entry.
            </p>
            <div className={styles.breakControls}>
              <label className={labStyles.choiceOption} data-checked={editing ? "" : undefined}>
                <input
                  type="checkbox"
                  checked={editing}
                  disabled={!entryBalanced}
                  onChange={(e) => {
                    setBreakMode(e.target.checked);
                    if (!e.target.checked) restore();
                  }}
                />
                <span>Break mode: edit this entry</span>
              </label>
              <button type="button" className={`button button-ghost ${styles.navButton}`} onClick={oneSided}>
                Post it one-sided
              </button>
              <button type="button" className={`button button-ghost ${styles.navButton}`} onClick={restore} disabled={!edits[i]}>
                Restore the entry
              </button>
            </div>
            {!entryBalanced && <p className={labStyles.hint}>Break mode stays on while the entry is out of balance.</p>}
          </div>
        )}
        {edited && booksBalanced && (
          <p className={labStyles.hint}>
            Your books differ from the script because you kept an edited entry that balances. The checks still pass: double entry catches
            one-sided mistakes, not wrong amounts. Reset to start over.
          </p>
        )}
      </LabPanel>

      <CheckLine s={after} explain={explain} />

      <div className={styles.statementsWrap}>
        <div className={styles.statements}>
          <div className={styles.stack}>
            <StatementTable
              caption="Balance sheet"
              rows={after.bs}
              start={START.bs}
              changes={changes?.bs ?? null}
              extra={
                Math.abs(after.check.gap) > 1e-9
                  ? { label: "Assets minus liabilities and equity", value: after.check.gap, error: true, note: "(should be 0)" }
                  : undefined
              }
            />
            <StatementTable caption="Income statement, period to date" rows={after.is} changes={changes?.is ?? null} />
          </div>
          <StatementTable
            caption="Cash flow statement, period to date (indirect method)"
            rows={after.cf}
            changes={changes?.cf ?? null}
            extra={{
              label: "Cash on the balance sheet",
              value: after.check.cashNow,
              error: Math.abs(after.check.cashGap) > 1e-9,
              note: Math.abs(after.check.cashGap) > 1e-9 ? "(doesn't match cash at end of period)" : "(matches cash at end of period)",
            }}
          />
        </div>
      </div>

      {done && booksBalanced && (
        <div ref={summaryRef} tabIndex={-1} className={styles.summary}>
          <LabPanel title="All ten posted">
            <p>
              Net income for the period is {money(ni)}, but cash from operations is {money(final.check.cfo)}. The gap is the cash flow
              statement&apos;s adjustments: receivables not yet collected, inventory built up, bills not yet paid, and depreciation that
              cost no cash. In all, cash changed by {money(final.check.deltaCash)}: operations brought in {money(final.check.cfo)},
              investing used {money(-final.check.cfi)} and financing brought in {money(final.check.cff)}.
            </p>
            <p>
              Free cash flow, cash from operations minus capital spending, is {money(final.check.cfo + final.check.cfi)}
              {final.check.cfo + final.check.cfi < 0
                ? ": the business isn't yet paying for its own growth, so investors and lenders are."
                : ": the business pays for its own growth."}
            </p>
          </LabPanel>
        </div>
      )}

      <details className={styles.log}>
        <summary>
          The journal so far ({posted ? i + 1 : i} of {TXNS.length} entries posted)
        </summary>
        {(posted ? i + 1 : i) === 0 ? (
          <p className={labStyles.note}>Nothing posted yet. Opening balances are in the Start column of the balance sheet.</p>
        ) : (
          <ol>
            {entries.slice(0, posted ? i + 1 : i).map((lines, k) => (
              <li key={k}>
                <strong>{TXNS[k].title}.</strong>{" "}
                {lines
                  .filter((l) => l.amount !== 0)
                  .map((l) => `${l.side === "debit" ? "Dr" : "Cr"} ${ACCOUNTS[l.account].name} ${num(l.amount)}`)
                  .join("; ")}
              </li>
            ))}
          </ol>
        )}
      </details>
    </div>
  );
}
