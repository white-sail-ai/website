import Link from "next/link";
import { MoreResources } from "@/components/course/Credits";
import { JsonLd } from "@/components/course/JsonLd";
import { EngineersLens } from "@/components/course/mdx/Boxes";
import { ProgressBar, QuizStatus, Tick } from "@/components/course/progress/ProgressUI";
import { getCourse, getModule, getModules, moduleMinutes } from "@/lib/course/content";
import { breadcrumbLd, courseMetadata } from "@/lib/course/seo";
import styles from "@/components/course/Course.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return getModules().map((m) => ({ module: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]">) {
  const m = getModule((await params).module);
  return courseMetadata({ title: `Module ${m.number}: ${m.title}`, description: m.description, path: `/learn/${m.id}`, image: m.id });
}

export default async function ModulePage({ params }: PageProps<"/learn/[module]">) {
  const m = getModule((await params).module);
  const course = getCourse();
  const modules = getModules();
  const i = modules.findIndex((x) => x.id === m.id);
  const prev = modules[i - 1];
  const next = modules[i + 1];
  const part = course.parts.find((p) => p.modules.includes(m.id));
  const minutes = moduleMinutes(m);
  const first = m.lessons[0];

  return (
    <>
      <header className={styles.moduleHead}>
        <div>
          <p className={styles.tag}>
            <Link href="/learn" className="hit-area">
              Course
            </Link>
            <span aria-hidden="true">/</span>
            <span>
              Module {m.number} · Part {m.part}
              {part ? `: ${part.title}` : ""}
            </span>
            <span className={styles.tagRule} aria-hidden="true" />
          </p>
          <h1 className={styles.h1}>{m.title}</h1>
          <p className={styles.question}>{m.coreQuestion}</p>
          <p className={styles.lede}>{m.keyIdea}</p>
        </div>
        <div className={styles.headProgress}>
          <ProgressBar scope={m.id} />
          <p className={`${styles.small} ${styles.muted}`}>
            About {m.hours} {m.hours === 1 ? "hour" : "hours"}: {minutes.reading} min reading
            {m.lab ? `, ${m.lab.estimatedMinutes} min lab` : ""}
            {m.quiz ? `, ${minutes.quiz} min quiz` : ""}.
          </p>
          {first && (
            <Link href={`/learn/${m.id}/${first.id}`} className="button button-primary">
              Start with lesson 1
              <svg viewBox="0 0 16 16" className="arrow" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
          )}
        </div>
      </header>

      <section className={styles.section} aria-labelledby="objectives">
        <div className={styles.columns}>
          <div>
            <h2 id="objectives" className={styles.h2}>
              What you&apos;ll be able to do
            </h2>
            <ul className={styles.bullets} style={{ marginTop: 20 }}>
              {m.objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
          <EngineersLens>
            <p>{m.engineersLens}</p>
          </EngineersLens>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="lessons">
        <div className={styles.sectionHead}>
          <h2 id="lessons" className={styles.h2}>
            Lessons
          </h2>
        </div>
        {m.lessons.length === 0 && <p className={styles.lede}>This module is being written. Its lessons will appear here.</p>}
        <ol className={styles.itemList}>
          {m.lessons.map((l, n) => (
            <li key={l.id} className={styles.item}>
              <Tick module={m.id} lesson={l.id} />
              <div>
                <Link href={`/learn/${m.id}/${l.id}`} className={`${styles.itemTitle} ${styles.cardLink}`}>
                  <span className="sr-only">Lesson {n + 1}: </span>
                  {l.title}
                </Link>
              </div>
              <span className={styles.itemMeta}>{l.estimatedMinutes} min</span>
              <p className={styles.itemText}>{l.description}</p>
            </li>
          ))}
        </ol>
      </section>

      {(m.lab || m.quiz) && (
      <section className={styles.section} aria-labelledby="practice">
        <div className={styles.sectionHead}>
          <h2 id="practice" className={styles.h2}>
            Practice
          </h2>
        </div>
        <div className={styles.cards2}>
          {m.lab && (
            <div className={styles.panel}>
              <div className={styles.panelTop}>
                <span className={styles.tag}>Lab · {m.lab.estimatedMinutes} min</span>
                <Tick module={m.id} kind="lab" />
              </div>
              <h3 className={styles.h3}>
                <Link href={`/learn/${m.id}/lab`} className={styles.cardLink}>
                  {m.lab.title}
                </Link>
              </h3>
              <p className={`${styles.small} ${styles.muted}`}>
                {[m.lab.interactive && "In your browser", m.lab.notebook && "Python notebook"].filter(Boolean).join(" · ")}
              </p>
            </div>
          )}
          {m.quiz && (
            <div className={styles.panel}>
              <div className={styles.panelTop}>
                <span className={styles.tag}>
                  Quiz · {m.quiz.questions.length} questions · {m.quiz.estimatedMinutes} min
                </span>
                <Tick module={m.id} kind="quiz" />
              </div>
              <h3 className={styles.h3}>
                <Link href={`/learn/${m.id}/quiz`} className={styles.cardLink}>
                  {m.quiz.countsTowardCertificate ? `Module ${m.number} quiz` : "Course review quiz (optional)"}
                </Link>
              </h3>
              <QuizStatus module={m.id} passMark={m.quiz.passMark} />
            </div>
          )}
        </div>
      </section>
      )}

      <MoreResources number={m.number} resources={m.resources} />

      <nav className={styles.pager} aria-label="Modules">
        {prev ? (
          <Link href={`/learn/${prev.id}`}>
            <span className={styles.pagerLabel}>Previous module</span>
            <span className={styles.pagerTitle}>{prev.title}</span>
          </Link>
        ) : (
          <Link href="/learn">
            <span className={styles.pagerLabel}>Back to</span>
            <span className={styles.pagerTitle}>Course overview</span>
          </Link>
        )}
        {next ? (
          <Link href={`/learn/${next.id}`}>
            <span className={styles.pagerLabel}>Next module</span>
            <span className={styles.pagerTitle}>{next.title}</span>
          </Link>
        ) : (
          <Link href="/learn/certificate">
            <span className={styles.pagerLabel}>Finish</span>
            <span className={styles.pagerTitle}>Your certificate</span>
          </Link>
        )}
      </nav>
      <JsonLd data={[breadcrumbLd([{ name: `Module ${m.number}: ${m.title}`, path: `/learn/${m.id}` }])]} />
    </>
  );
}
