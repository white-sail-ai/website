"use client";

import { useState, type ReactNode } from "react";
import { useProgress } from "../progress/ProgressProvider";
import styles from "./ConceptCheck.module.css";

export type CheckQuestion = {
  prompt: ReactNode;
  options: { id: string; correct: boolean; text: ReactNode; why: ReactNode }[];
};

export function ConceptCheckClient({ lessonKey, questions }: { lessonKey: string; questions: CheckQuestion[] }) {
  return (
    <section className={styles.check} aria-labelledby="concept-check">
      <h2 id="concept-check">Check your understanding</h2>
      <p className={styles.lede}>Pick an answer and check it. Each option explains why it is right or wrong.</p>
      {questions.map((q, i) => (
        <Question key={i} n={i + 1} storageKey={`${lessonKey}#${i}`} question={q} />
      ))}
    </section>
  );
}

function Question({ n, storageKey, question }: { n: number; storageKey: string; question: CheckQuestion }) {
  const { progress, actions, ready } = useProgress();
  const saved = ready ? progress.conceptChecks[storageKey] : undefined;
  const [choice, setChoice] = useState<string | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  // A previous answer from this browser shows until the learner picks again.
  const selected = choice ?? saved?.answer ?? null;
  const shown = checked ?? (choice === null ? (saved?.answer ?? null) : null);
  const picked = question.options.find((o) => o.id === shown);
  const right = question.options.find((o) => o.correct)!;
  const name = `${storageKey}-q`;

  return (
    <fieldset className={styles.question}>
      <legend className={styles.prompt}>
        <span className={styles.number}>{n}</span>
        <span>{question.prompt}</span>
      </legend>
      <div className={styles.options}>
        {question.options.map((o) => (
          <label key={o.id} className={styles.option} data-state={shown ? (o.correct ? "right" : o.id === shown ? "wrong" : undefined) : undefined}>
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={selected === o.id}
              onChange={() => {
                setChoice(o.id);
                setChecked(null);
              }}
            />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className="button button-ghost"
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            setChecked(selected);
            actions.recordConceptCheck(storageKey, selected, question.options.find((o) => o.id === selected)!.correct);
          }}
        >
          Check answer
        </button>
      </div>
      <div className={styles.feedback} aria-live="polite">
        {picked && (
          <div data-correct={picked.correct ? "" : undefined}>
            <p className={styles.verdict}>{picked.correct ? "Correct." : "Not quite."}</p>
            <p>{picked.why}</p>
            {!picked.correct && (
              <>
                <p className={styles.rightAnswer}>
                  <strong>The answer:</strong> {right.text}
                </p>
                <p>{right.why}</p>
              </>
            )}
          </div>
        )}
      </div>
    </fieldset>
  );
}
