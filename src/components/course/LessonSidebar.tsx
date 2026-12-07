import Link from "next/link";
import type { ModuleSummary } from "@/lib/course/types";
import { ProgressBar, Tick } from "./progress/ProgressUI";
import styles from "./Course.module.css";

/** The module's lessons, lab and quiz with completion ticks. A rail on wide screens, a fold on narrow. */
export function LessonSidebar({ module: m, current }: { module: ModuleSummary; current: string }) {
  const list = (
    <>
      <ProgressBar scope={m.id} compact label={`Module ${m.number} progress`} />
      <ol className={styles.sideList}>
        {m.lessons.map((l) => (
          <li key={l.id}>
            <Link href={`/learn/${m.id}/${l.id}`} className={styles.sideLink} aria-current={current === l.id ? "page" : undefined}>
              <Tick module={m.id} lesson={l.id} />
              <span>{l.title}</span>
            </Link>
          </li>
        ))}
        {m.lab && (
          <li>
            <Link href={`/learn/${m.id}/lab`} className={styles.sideLink} aria-current={current === "lab" ? "page" : undefined}>
              <Tick module={m.id} kind="lab" />
              <span>Lab: {m.lab.title}</span>
            </Link>
          </li>
        )}
        {m.quiz && (
          <li>
            <Link href={`/learn/${m.id}/quiz`} className={styles.sideLink} aria-current={current === "quiz" ? "page" : undefined}>
              <Tick module={m.id} kind="quiz" />
              <span>{m.quiz.countsTowardCertificate ? "Module quiz" : "Review quiz"}</span>
            </Link>
          </li>
        )}
      </ol>
    </>
  );
  const title = (
    <span className={styles.sideTitle}>
      <span className={styles.sideModule}>Module {m.number}</span>
      <Link href={`/learn/${m.id}`} className={styles.sideName}>
        {m.title}
      </Link>
    </span>
  );
  return (
    <>
      <nav className={styles.rail} aria-label={`Module ${m.number} contents`}>
        {title}
        {list}
      </nav>
      <details className={styles.fold}>
        <summary>Module {m.number} contents</summary>
        <nav className={styles.foldBody} aria-label={`Module ${m.number} contents (compact)`}>
          {title}
          {list}
        </nav>
      </details>
    </>
  );
}
