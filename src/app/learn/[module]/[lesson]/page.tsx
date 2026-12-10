import Link from "next/link";
import { JsonLd } from "@/components/course/JsonLd";
import { LessonSidebar } from "@/components/course/LessonSidebar";
import { lessonComponents } from "@/components/course/mdx/components";
import { Credits, MoreResources } from "@/components/course/Credits";
import { figureKeysIn } from "@/components/course/mdx/Numbers";
import { LessonTracker, MarkComplete } from "@/components/course/progress/ProgressUI";
import { getLessonSequence, getLessonSource, getModule, getModules } from "@/lib/course/content";
import { renderMdx } from "@/lib/course/mdx";
import { breadcrumbLd, courseMetadata, lessonLd } from "@/lib/course/seo";
import proseStyles from "@/components/course/mdx/Mdx.module.css";
import styles from "@/components/course/Course.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return getModules().flatMap((m) => m.lessons.map((l) => ({ module: m.id, lesson: l.id })));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]/[lesson]">) {
  const { module, lesson } = await params;
  const m = getModule(module);
  const { meta } = getLessonSource(module, lesson);
  return courseMetadata({ title: meta.title, description: meta.description, path: `/learn/${module}/${lesson}`, image: m.id });
}

export default async function LessonPage({ params }: PageProps<"/learn/[module]/[lesson]">) {
  const { module, lesson } = await params;
  const m = getModule(module);
  const { meta, body } = getLessonSource(module, lesson);
  const index = m.lessons.findIndex((l) => l.id === lesson);
  const content = await renderMdx(body, lessonComponents(`${module}/${lesson}`), meta.file);

  // Previous and next: lessons in order, then the module's lab and quiz, then the next module.
  const sequence = getLessonSequence();
  const at = sequence.findIndex((s) => s.module === module && s.lesson === lesson);
  const prevLesson = sequence[at - 1];
  const nextInModule = m.lessons[index + 1];
  const nextLesson = sequence[at + 1];
  const next = nextInModule
    ? { href: `/learn/${m.id}/${nextInModule.id}`, label: nextInModule.title, kind: "Next lesson" }
    : m.lab
      ? { href: `/learn/${m.id}/lab`, label: `Lab: ${m.lab.title}`, kind: "Next: the lab" }
      : m.quiz
        ? { href: `/learn/${m.id}/quiz`, label: "The module quiz", kind: "Next: the quiz" }
        : nextLesson
          ? { href: `/learn/${nextLesson.module}/${nextLesson.lesson}`, label: nextLesson.title, kind: "Next module" }
          : { href: "/learn", label: "Course overview", kind: "Back to" };
  const prev = prevLesson
    ? { href: `/learn/${prevLesson.module}/${prevLesson.lesson}`, label: prevLesson.title }
    : { href: "/learn", label: "Course overview" };

  return (
    <div className={styles.lessonLayout}>
      <LessonSidebar module={m} current={lesson} />
      <article className={styles.article}>
        <header>
          <p className={styles.tag}>
            <Link href={`/learn/${m.id}`} className="hit-area">
              Module {m.number}: {m.title}
            </Link>
            <span className={styles.tagRule} aria-hidden="true" />
          </p>
          <h1 className={styles.h1}>{meta.title}</h1>
          <p className={styles.lede}>{meta.description}</p>
          <p className={styles.lessonMeta}>
            <span>
              Lesson {index + 1} of {m.lessons.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>About {meta.estimatedMinutes} minutes</span>
          </p>
        </header>
        <div className={`${proseStyles.prose} ${styles.lessonBody}`}>{content}</div>
        {index === m.lessons.length - 1 && <MoreResources number={m.number} resources={m.resources} />}
        <Credits credits={m.credits[lesson] ?? []} dataKeys={figureKeysIn(body)} />
        <div className={styles.lessonEnd}>
          <MarkComplete module={m.id} lesson={lesson} nextHref={next.href} nextLabel={next.label} />
        </div>
        <nav className={styles.pager} aria-label="Lessons">
          <Link href={prev.href}>
            <span className={styles.pagerLabel}>Previous</span>
            <span className={styles.pagerTitle}>{prev.label}</span>
          </Link>
          <Link href={next.href}>
            <span className={styles.pagerLabel}>{next.kind}</span>
            <span className={styles.pagerTitle}>{next.label}</span>
          </Link>
        </nav>
      </article>
      <LessonTracker module={m.id} lesson={lesson} />
      <JsonLd
        data={[
          lessonLd({ title: meta.title, description: meta.description, path: `/learn/${m.id}/${lesson}`, minutes: meta.estimatedMinutes }),
          breadcrumbLd([
            { name: `Module ${m.number}: ${m.title}`, path: `/learn/${m.id}` },
            { name: meta.title, path: `/learn/${m.id}/${lesson}` },
          ]),
        ]}
      />
    </div>
  );
}
