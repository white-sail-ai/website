import Link from "next/link";
import { notFound } from "next/navigation";
import { Credits } from "@/components/course/Credits";
import { JsonLd } from "@/components/course/JsonLd";
import { LessonSidebar } from "@/components/course/LessonSidebar";
import { QuizRunner, type RunnerQuestion } from "@/components/course/quiz/QuizRunner";
import { getModule, getModules } from "@/lib/course/content";
import { Md } from "@/lib/course/mdx";
import { breadcrumbLd, courseMetadata } from "@/lib/course/seo";
import styles from "@/components/course/Course.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return getModules()
    .filter((m) => m.quiz)
    .map((m) => ({ module: m.id }));
}

function quizOf(id: string) {
  const m = getModule(id);
  if (!m.quiz) notFound();
  return { m, quiz: m.quiz };
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]/quiz">) {
  const { m, quiz } = quizOf((await params).module);
  return courseMetadata({
    title: `Module ${m.number} quiz: ${m.title}`,
    description: `Ten questions on ${m.title.toLowerCase()}. Pass mark ${Math.round(quiz.passMark * 100)}%, unlimited retakes.`,
    path: `/learn/${m.id}/quiz`,
    image: m.id,
  });
}

export default async function QuizPage({ params }: PageProps<"/learn/[module]/quiz">) {
  const { m, quiz } = quizOf((await params).module);
  const modules = getModules();
  const nextModule = modules[modules.findIndex((x) => x.id === m.id) + 1];
  const next = nextModule
    ? { href: `/learn/${nextModule.id}`, label: `On to Module ${nextModule.number}` }
    : { href: "/learn/certificate", label: "See your certificate" };
  // The pager at the foot of the page, shown whether or not the quiz has been passed.
  const lastLesson = m.lessons[m.lessons.length - 1];
  const back = m.lab
    ? { href: `/learn/${m.id}/lab`, label: `Lab: ${m.lab.title}` }
    : lastLesson
      ? { href: `/learn/${m.id}/${lastLesson.id}`, label: lastLesson.title }
      : { href: `/learn/${m.id}`, label: "Module overview" };
  const onward = nextModule
    ? { href: `/learn/${nextModule.id}`, kind: "Next module", label: `Module ${nextModule.number}: ${nextModule.title}` }
    : { href: "/learn/certificate", kind: "Finish", label: "Your certificate" };

  // Markdown and $$math$$ in questions are rendered here, at build time, and handed to the client.
  const questions: RunnerQuestion[] = await Promise.all(
    quiz.questions.map(async (q) => ({
      id: q.id,
      kind: q.kind,
      prompt: await Md({ source: q.prompt, inline: true }),
      explanation: await Md({ source: q.explanation }),
      options: await Promise.all(
        q.options.map(async (o) => ({ id: o.id, correct: o.correct === true, text: await Md({ source: o.text, inline: true }) })),
      ),
    })),
  );

  return (
    <div className={styles.lessonLayout}>
      <LessonSidebar module={m} current="quiz" />
      <article className={styles.article}>
        <header>
          <p className={styles.tag}>
            <Link href={`/learn/${m.id}`} className="hit-area">
              Module {m.number}: {m.title}
            </Link>
            <span className={styles.tagRule} aria-hidden="true" />
          </p>
          <h1 className={styles.h1}>{quiz.countsTowardCertificate ? `Module ${m.number} quiz` : "Course review quiz"}</h1>
          <p className={styles.lede}>
            {quiz.countsTowardCertificate
              ? "Questions test understanding and calculation, not vocabulary. Keep a calculator handy."
              : "An optional review across the whole course. It doesn't count toward the certificate."}
          </p>
        </header>
        <div className={styles.lessonBody}>
          <QuizRunner module={m.id} passMark={quiz.passMark} questions={questions} counts={quiz.countsTowardCertificate} next={next} />
        </div>
        <Credits credits={m.credits.quiz ?? []} />
        <nav className={styles.pager} aria-label="Modules">
          <Link href={back.href}>
            <span className={styles.pagerLabel}>Previous</span>
            <span className={styles.pagerTitle}>{back.label}</span>
          </Link>
          <Link href={onward.href}>
            <span className={styles.pagerLabel}>{onward.kind}</span>
            <span className={styles.pagerTitle}>{onward.label}</span>
          </Link>
        </nav>
      </article>
      <JsonLd
        data={[
          breadcrumbLd([
            { name: `Module ${m.number}: ${m.title}`, path: `/learn/${m.id}` },
            { name: "Quiz", path: `/learn/${m.id}/quiz` },
          ]),
        ]}
      />
    </div>
  );
}
