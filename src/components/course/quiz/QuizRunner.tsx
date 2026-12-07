"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useProgress } from "../progress/ProgressProvider";
import styles from "./Quiz.module.css";

export type RunnerQuestion = {
  id: string;
  kind: "concept" | "numeric" | "what-if";
  prompt: ReactNode;
  options: { id: string; correct: boolean; text: ReactNode }[];
  explanation: ReactNode;
};

const KIND_LABEL = { concept: "Concept", numeric: "Calculation", "what-if": "What happens if" };

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * A module quiz: answer order shuffled on every attempt, all questions on one page, then the score,
 * the right answer and an explanation for every question. Unlimited retakes; the best score is kept.
 */
export function QuizRunner({
  module,
  passMark,
  questions,
  counts,
  next,
}: {
  module: string;
  passMark: number;
  questions: RunnerQuestion[];
  counts: boolean;
  next: { href: string; label: string };
}) {
  const { progress, actions, ready } = useProgress();
  const [order, setOrder] = useState<Record<string, string[]> | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const record = ready ? progress.quizzes[module] : undefined;
  const need = Math.ceil(passMark * questions.length - 1e-9);

  const start = () => {
    setOrder(Object.fromEntries(questions.map((q) => [q.id, shuffle(q.options.map((o) => o.id))])));
    setAnswers({});
    setResult(null);
    setMissing(false);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("input")?.focus());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (questions.some((q) => !answers[q.id])) {
      setMissing(true);
      return;
    }
    const score = questions.filter((q) => q.options.find((o) => o.id === answers[q.id])?.correct).length;
    const passed = await actions.recordQuizAttempt(module, score, questions.length, passMark);
    setResult({ score, passed });
    requestAnimationFrame(() => {
      resultRef.current?.focus();
      resultRef.current?.scrollIntoView({ block: "start" });
    });
  };

  if (!order) {
    return (
      <div className={styles.intro}>
        <ul className={styles.facts}>
          <li>{questions.length} multiple-choice questions</li>
          <li>
            Pass mark {Math.round(passMark * 100)}% ({need} of {questions.length})
          </li>
          <li>Answers are shuffled each time; retake as often as you like</li>
          <li>{counts ? "Counts toward the certificate" : "Optional: doesn't count toward the certificate"}</li>
        </ul>
        {record && record.attempts.length > 0 && (
          <p className={styles.best}>
            Your best score so far: <strong>{Math.round(record.bestScore * 100)}%</strong>
            {record.passedAt ? " (passed)" : ""}, after {record.attempts.length} {record.attempts.length === 1 ? "attempt" : "attempts"}.
          </p>
        )}
        <button type="button" className="button button-primary" onClick={start}>
          {record?.attempts.length ? "Retake the quiz" : "Start the quiz"}
        </button>
      </div>
    );
  }

  const answered = Object.keys(answers).length;

  return (
    <form ref={formRef} onSubmit={submit} className={styles.quiz} noValidate>
      {result && (
        <div className={styles.result} data-passed={result.passed ? "" : undefined}>
          <h2 ref={resultRef} tabIndex={-1} className={styles.resultTitle}>
            {result.passed ? "Passed" : "Not passed yet"}: {result.score} of {questions.length} (
            {Math.round((result.score / questions.length) * 100)}%)
          </h2>
          <p>
            {result.passed
              ? "Well done. Every question below shows the right answer and why; read the ones you missed."
              : `You need ${need} of ${questions.length} to pass. Each question below explains the right answer; revisit the lessons, then retake.`}
          </p>
          {record && (
            <p className={styles.best}>
              Best score: <strong>{Math.round(record.bestScore * 100)}%</strong> over {record.attempts.length}{" "}
              {record.attempts.length === 1 ? "attempt" : "attempts"}.
            </p>
          )}
          <div className={styles.resultActions}>
            <button type="button" className="button button-ghost" onClick={start}>
              Retake with shuffled answers
            </button>
            {result.passed && (
              <Link href={next.href} className="button button-primary">
                {next.label}
                <svg viewBox="0 0 16 16" className="arrow" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      )}

      <ol className={styles.questions}>
        {questions.map((q, i) => {
          const chosen = answers[q.id];
          const right = q.options.find((o) => o.correct)!;
          const correct = result && q.options.find((o) => o.id === chosen)?.correct;
          return (
            <li key={q.id} className={styles.question} data-result={result ? (correct ? "right" : "wrong") : undefined}>
              <fieldset disabled={Boolean(result)}>
                <legend className={styles.prompt}>
                  <span className={styles.number}>{i + 1}</span>
                  <span>
                    <span className={styles.kind}>{KIND_LABEL[q.kind]}</span>
                    {q.prompt}
                  </span>
                </legend>
                <div className={styles.options}>
                  {order[q.id].map((oid) => {
                    const o = q.options.find((x) => x.id === oid)!;
                    const state = result ? (o.correct ? "right" : o.id === chosen ? "wrong" : undefined) : undefined;
                    return (
                      <label key={o.id} className={styles.option} data-state={state}>
                        <input
                          type="radio"
                          name={`${module}-${q.id}`}
                          value={o.id}
                          checked={chosen === o.id}
                          onChange={() => {
                            setAnswers((a) => ({ ...a, [q.id]: o.id }));
                            setMissing(false);
                          }}
                        />
                        <span>{o.text}</span>
                        {state === "right" && <span className={styles.badge}>Correct answer</span>}
                        {state === "wrong" && <span className={styles.badge}>Your answer</span>}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {result && (
                <div className={styles.explanation}>
                  <p className={styles.verdict}>{correct ? "You got this one." : "Missed."}</p>
                  {!correct && (
                    <p>
                      <strong>Answer:</strong> {right.text}
                    </p>
                  )}
                  <div>{q.explanation}</div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {!result && (
        <div className={styles.submit}>
          <button type="submit" className="button button-primary">
            Submit answers
          </button>
          <p className={styles.count} aria-live="polite">
            {missing ? `Answer every question first: ${questions.length - answered} left.` : `${answered} of ${questions.length} answered`}
          </p>
        </div>
      )}
    </form>
  );
}
