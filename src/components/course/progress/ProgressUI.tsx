"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import {
  courseProgress,
  hasStarted,
  isLabDone,
  isLessonDone,
  isQuizPassed,
  moduleProgress,
  resumeTarget,
} from "@/lib/course/progress/selectors";
import { MAX_SESSION_MS } from "@/lib/course/progress/store";
import { useProgress } from "./ProgressProvider";
import styles from "./Progress.module.css";

/** A labelled bar. `scope` is "course" or a module id. */
export function ProgressBar({ scope, label, compact = false }: { scope: string; label?: string; compact?: boolean }) {
  const { progress, index, ready } = useProgress();
  const p = scope === "course" ? courseProgress(index, progress) : moduleProgress(index, progress, scope);
  const percent = ready ? Math.round(p.fraction * 100) : 0;
  const name = label ?? (scope === "course" ? "Course progress" : "Module progress");
  return (
    <div className={styles.bar} data-compact={compact ? "" : undefined}>
      <div className={styles.barHead}>
        <span className={compact ? "sr-only" : styles.barLabel}>{name}</span>
        <span className={styles.barValue} aria-hidden={!ready}>
          {ready ? `${percent}%` : " "}
          {!compact && ready && <span className={styles.barCount}> · {p.done} of {p.total} done</span>}
        </span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={ready ? `${percent}%, ${p.done} of ${p.total} items done` : "Loading"}
      >
        <span className={styles.fill} style={{ transform: `scaleX(${percent / 100})` }} />
      </div>
    </div>
  );
}

/** A completion mark for a lesson, the lab or the quiz. Text for screen readers says which. */
export function Tick({ module, lesson, kind = "lesson" }: { module: string; lesson?: string; kind?: "lesson" | "lab" | "quiz" }) {
  const { progress, ready } = useProgress();
  const done =
    ready &&
    (kind === "lesson" ? isLessonDone(progress, module, lesson!) : kind === "lab" ? isLabDone(progress, module) : isQuizPassed(progress, module));
  return (
    <span className={styles.tick} data-done={done ? "" : undefined}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" />
        {done && <path d="m4.6 8.2 2.2 2.2 4.6-4.8" />}
      </svg>
      <span className="sr-only">{done ? "(done)" : "(not done)"}</span>
    </span>
  );
}

/** Start, or resume where the learner left off. */
export function ResumeButton({ firstHref, className }: { firstHref: string; className?: string }) {
  const { progress, index, ready } = useProgress();
  const target = ready ? resumeTarget(index, progress) : null;
  const started = ready && hasStarted(progress);
  const href = started && target ? `/learn/${target.module}/${target.lesson}` : started && !target ? "/learn/certificate" : firstHref;
  const text = !started ? "Start the course" : target ? "Resume where you left off" : "See your certificate";
  return (
    <div className={styles.resume}>
      <Link href={href} className={className ?? "button button-primary"}>
        {text}
        <svg viewBox="0 0 16 16" className="arrow" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </Link>
      {started && target && <span className={styles.resumeNext}>Next up: {target.title}</span>}
    </div>
  );
}

/**
 * Records the visit as the place to resume, and counts active time on the page: only while the tab
 * is visible, saved every 15 seconds and when the tab is hidden, at most an hour per visit.
 */
export function LessonTracker({ module, lesson }: { module: string; lesson: string }) {
  const { actions, ready } = useProgress();
  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  useEffect(() => {
    if (!ready) return;
    actionsRef.current.visitLesson(module, lesson);
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let counted = 0;
    const flush = () => {
      if (!since) return;
      const now = Date.now();
      const add = Math.min(now - since, MAX_SESSION_MS - counted);
      since = document.visibilityState === "visible" ? now : 0;
      if (add > 1000) {
        counted += add;
        actionsRef.current.addTimeSpent(module, lesson, add);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") since = Date.now();
      else flush();
    };
    const timer = window.setInterval(flush, 15000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      flush();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [module, lesson, ready]);
  return null;
}

/** "Mark complete & continue": records the lesson and goes to the next page. */
export function MarkComplete({ module, lesson, nextHref, nextLabel }: { module: string; lesson: string; nextHref: string; nextLabel: string }) {
  const { progress, actions, ready } = useProgress();
  const router = useRouter();
  const done = ready && isLessonDone(progress, module, lesson);
  return (
    <div className={styles.complete}>
      <button
        type="button"
        className="button button-primary"
        onClick={async () => {
          await actions.markLessonComplete(module, lesson);
          router.push(nextHref);
        }}
      >
        {done ? `Continue: ${nextLabel}` : "Mark complete & continue"}
        <svg viewBox="0 0 16 16" className="arrow" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </button>
      {done && (
        <button type="button" className={styles.linkButton} onClick={() => actions.markLessonIncomplete(module, lesson)}>
          Mark as not done
        </button>
      )}
      <p className={styles.completeNote} aria-live="polite">
        {done ? "You've completed this lesson." : `Next: ${nextLabel}`}
      </p>
    </div>
  );
}

/** Shown when this browser can't keep progress. */
/** The end of a lab page: mark it done (labs are self-assessed) and go on to the quiz. */
export function LabComplete({ module, nextHref, nextLabel }: { module: string; nextHref: string; nextLabel: string }) {
  const { progress, actions, ready } = useProgress();
  const router = useRouter();
  const done = ready && isLabDone(progress, module);
  return (
    <div className={styles.complete}>
      <button
        type="button"
        className="button button-primary"
        onClick={async () => {
          await actions.markLabComplete(module);
          router.push(nextHref);
        }}
      >
        {done ? `Continue: ${nextLabel}` : "Mark lab done & continue"}
        <svg viewBox="0 0 16 16" className="arrow" aria-hidden="true">
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </button>
      <p className={styles.completeNote} aria-live="polite">
        {done ? "You've marked this lab done." : "Labs are self-assessed: mark it done once you've worked through the steps."}
      </p>
    </div>
  );
}

export function StorageNotice() {
  const { persistent, ready } = useProgress();
  if (!ready || persistent) return null;
  return (
    <p className={styles.notice} role="status">
      This browser isn&apos;t letting the course save progress (private browsing or blocked storage), so it will be
      forgotten when you close the tab. Everything else works. Use <strong>Export progress</strong> to keep a copy.
    </p>
  );
}

/** Export to a file, import from one, and reset behind a confirmation. */
export function ProgressControls() {
  const { store } = useProgress();
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const fileId = useId();

  const exportFile = async () => {
    const json = await store.exportProgress();
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `whitesail-course-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ text: "Progress exported. Import that file on another device to carry on there." });
  };

  const importFile = async (file: File) => {
    try {
      await store.importProgress(await file.text());
      setMessage({ text: "Progress imported and merged with what was already here." });
    } catch (error) {
      setMessage({ text: (error as Error).message, error: true });
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className={styles.controls}>
      <div className={styles.controlRow}>
        <button type="button" className="button button-ghost" onClick={exportFile}>
          Export progress
        </button>
        {/* The file input is hidden behind its label but still takes keyboard focus, shown on the label. */}
        <input
          ref={fileRef}
          id={fileId}
          type="file"
          accept="application/json,.json"
          className={styles.fileInput}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) importFile(file);
          }}
        />
        <label htmlFor={fileId} className={`button button-ghost ${styles.fileLabel}`}>
          Import progress
        </label>
        <button type="button" className={styles.linkButton} onClick={() => setConfirming(true)}>
          Reset progress
        </button>
      </div>
      <p className={styles.controlMessage} role="status" data-error={message?.error ? "" : undefined}>
        {message?.text}
      </p>
      <Dialog open={confirming} onClose={() => setConfirming(false)} eyebrow="Reset progress" title="Start the course over?">
        <p>
          This removes every completed lesson, quiz score, lab and draft saved in this browser. It can&apos;t be undone, so
          export your progress first if you might want it back.
        </p>
        <div className={styles.controlRow}>
          <button
            type="button"
            className="button button-primary"
            onClick={async () => {
              await store.reset();
              setConfirming(false);
              setMessage({ text: "Progress reset." });
            }}
          >
            Reset everything
          </button>
          <button type="button" className="button button-ghost" onClick={() => setConfirming(false)}>
            Keep my progress
          </button>
        </div>
      </Dialog>
    </div>
  );
}

/** Best score and pass state for a module's quiz, for the module page. */
export function QuizStatus({ module, passMark }: { module: string; passMark: number }) {
  const { progress, ready } = useProgress();
  const q = progress.quizzes[module];
  if (!ready || !q) return <span className={styles.status}>Not attempted · pass mark {Math.round(passMark * 100)}%</span>;
  return (
    <span className={styles.status}>
      Best score {Math.round(q.bestScore * 100)}% · {q.passedAt ? "passed" : `pass mark ${Math.round(passMark * 100)}%`} ·{" "}
      {q.attempts.length} {q.attempts.length === 1 ? "attempt" : "attempts"}
    </span>
  );
}
