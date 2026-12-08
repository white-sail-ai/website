import Link from "next/link";
import { notFound } from "next/navigation";
import { Credits } from "@/components/course/Credits";
import { JsonLd } from "@/components/course/JsonLd";
import { LessonSidebar } from "@/components/course/LessonSidebar";
import { InteractiveLab } from "@/components/course/labs/registry";
import type { LabKey } from "@/components/course/labs/keys";
import { LabComplete } from "@/components/course/progress/ProgressUI";
import { getModule, getModules } from "@/lib/course/content";
import { Md } from "@/lib/course/mdx";
import { breadcrumbLd, courseMetadata } from "@/lib/course/seo";
import proseStyles from "@/components/course/mdx/Mdx.module.css";
import styles from "@/components/course/Course.module.css";

export const dynamicParams = false;

// Notebooks open in Colab straight from the public repository's main branch.
const COLAB = "https://colab.research.google.com/github/white-sail-ai/website/blob/main/public/notebooks/";

export function generateStaticParams() {
  return getModules()
    .filter((m) => m.lab)
    .map((m) => ({ module: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]/lab">) {
  const m = getModule((await params).module);
  return courseMetadata({
    title: `Lab: ${m.lab?.title ?? m.title}`,
    description: `A hands-on lab for Module ${m.number}, ${m.title}. Runs in your browser${m.lab?.notebook ? ", with a Python notebook" : ""}.`,
    path: `/learn/${m.id}/lab`,
    image: m.id,
  });
}

export default async function LabPage({ params }: PageProps<"/learn/[module]/lab">) {
  const m = getModule((await params).module);
  const lab = m.lab;
  if (!lab) notFound();

  return (
    <div className={styles.lessonLayout}>
      <LessonSidebar module={m} current="lab" />
      <article className={styles.article}>
        <header>
          <p className={styles.tag}>
            <Link href={`/learn/${m.id}`} className="hit-area">
              Module {m.number}: {m.title}
            </Link>
            <span className={styles.tagRule} aria-hidden="true" />
          </p>
          <h1 className={styles.h1}>Lab: {lab.title}</h1>
          <p className={styles.lessonMeta}>
            <span>About {lab.estimatedMinutes} minutes</span>
            <span aria-hidden="true">·</span>
            <span>{[lab.interactive && "In your browser", lab.notebook && "Python notebook"].filter(Boolean).join(" + ")}</span>
          </p>
        </header>

        <div className={`${proseStyles.prose} ${styles.lessonBody} ${styles.labBody}`}>
          {await Md({ source: lab.intro })}
          {lab.steps.length > 0 && (
            <>
              <h2 id="steps">Steps</h2>
              <ol>
                {await Promise.all(lab.steps.map(async (step, i) => <li key={i}>{await Md({ source: step, inline: true })}</li>))}
              </ol>
            </>
          )}
        </div>

        {lab.interactive && (
          <div className={styles.labWide}>
            <InteractiveLab name={lab.interactive as LabKey} module={m.id} />
          </div>
        )}

        {lab.notebook && (
          <section className={styles.notebook} aria-labelledby="notebook">
            <h2 id="notebook" className={styles.h3}>
              Notebook: {lab.notebook.title}
            </h2>
            <div className={proseStyles.prose}>{await Md({ source: lab.notebook.description })}</div>
            <p className={styles.notebookMeta}>
              Runs on Python 3.11 with numpy, pandas, matplotlib and scipy. The first cell installs anything missing; the data
              ships with the course, so it works offline.
            </p>
            <div className={styles.notebookActions}>
              <a href={`/notebooks/${lab.notebook.file}`} download className="button button-primary">
                Download the notebook
              </a>
              <a href={`${COLAB}${lab.notebook.file}`} className="button button-ghost" target="_blank" rel="noopener noreferrer">
                Open in Colab<span className="sr-only"> (opens in a new tab)</span>
              </a>
              {(lab.notebook.data ?? []).map((d) => (
                <a key={d} href={`/notebooks/data/${d}`} download className={styles.textLink}>
                  Data: {d}
                </a>
              ))}
            </div>
          </section>
        )}

        {lab.reflection && lab.reflection.length > 0 && (
          <div className={`${proseStyles.prose} ${styles.labBody}`} style={{ marginTop: 40 }}>
            <h2 id="reflect">Before you move on</h2>
            <ul>
              {await Promise.all(lab.reflection.map(async (r, i) => <li key={i}>{await Md({ source: r, inline: true })}</li>))}
            </ul>
          </div>
        )}

        <Credits credits={m.credits.lab ?? []} />

        <div className={styles.lessonEnd}>
          <LabComplete
            module={m.id}
            nextHref={m.quiz ? `/learn/${m.id}/quiz` : `/learn/${m.id}`}
            nextLabel={!m.quiz ? "Module overview" : m.quiz.countsTowardCertificate ? `Module ${m.number} quiz` : "The review quiz"}
          />
        </div>
      </article>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: `Module ${m.number}: ${m.title}`, path: `/learn/${m.id}` },
            { name: `Lab: ${lab.title}`, path: `/learn/${m.id}/lab` },
          ]),
        ]}
      />
    </div>
  );
}
