import Link from "next/link";
import { ProgressBar, ProgressControls, ResumeButton, StorageNotice } from "@/components/course/progress/ProgressUI";
import { getCourse, getModules, moduleMinutes } from "@/lib/course/content";
import { courseMetadata } from "@/lib/course/seo";
import { site } from "@/lib/site";
import styles from "@/components/course/Course.module.css";

export function generateMetadata() {
  const course = getCourse();
  return courseMetadata({ title: course.title, description: course.description, path: "/learn" });
}

const hours = (h: number) => (h < 1 ? `${Math.round(h * 60)} minutes` : `${h} ${h === 1 ? "hour" : "hours"}`);

export default function CourseLanding() {
  const course = getCourse();
  const modules = getModules();
  const lessonCount = modules.reduce((n, m) => n + m.lessons.length, 0);
  const labCount = modules.filter((m) => m.lab).length;
  const first = modules[0];
  const firstHref = first.lessons[0] ? `/learn/${first.id}/${first.lessons[0].id}` : `/learn/${first.id}`;

  // Structured data: the course, its provider and its parts, so search engines can show it as one.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: `${site.url}/learn`,
    inLanguage: course.language,
    isAccessibleForFree: true,
    educationalLevel: "Beginner",
    teaches: course.outcomes,
    coursePrerequisites: course.prerequisites,
    timeRequired: `PT${course.totalHours}H`,
    provider: { "@type": "Organization", name: course.organization, url: site.url },
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD", category: "Free" },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `PT${course.totalHours}H`,
    },
    hasPart: modules.map((m) => ({
      "@type": "Course",
      name: `Module ${m.number}: ${m.title}`,
      description: m.description,
      url: `${site.url}/learn/${m.id}`,
      provider: { "@type": "Organization", name: course.organization, url: site.url },
    })),
  };

  return (
    <>
      <header className={styles.hero}>
        <div>
          <p className={styles.tag}>
            Free course
            <span aria-hidden="true">·</span>
            {course.totalHours} hours
            <span aria-hidden="true">·</span>
            Self-paced
            <span className={styles.tagRule} aria-hidden="true" />
          </p>
          <h1 className={styles.display}>{course.title}</h1>
          <p className={styles.lede}>{course.tagline}</p>
          <div className={styles.actions}>
            <ResumeButton firstHref={firstHref} />
            <a href="#course-map" className={`button button-ghost`}>
              See the course map
            </a>
          </div>
          <div className={styles.heroProgress}>
            <ProgressBar scope="course" />
          </div>
          <div className={styles.heroProgress}>
            <StorageNotice />
          </div>
        </div>
        <dl className={styles.facts} aria-label="The course at a glance">
          <div className={styles.fact}>
            <dt>Modules</dt>
            <dd>{modules.length}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Lessons</dt>
            <dd>{lessonCount}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Labs</dt>
            <dd>{labCount}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Hours</dt>
            <dd>{course.totalHours}</dd>
          </div>
        </dl>
      </header>

      <section className={styles.section} aria-labelledby="who">
        <div className={styles.columns}>
          <div className={styles.sectionHead}>
            <h2 id="who" className={styles.h2}>
              Who it&apos;s for
            </h2>
            <p className={styles.muted}>{course.description}</p>
          </div>
          <div>
            <ul className={styles.bullets}>
              {course.audience.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <p className={`${styles.muted} ${styles.small}`} style={{ marginTop: 16 }}>
              <strong>Before you start:</strong> {course.prerequisites}
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="outcomes">
        <div className={styles.sectionHead}>
          <h2 id="outcomes" className={styles.h2}>
            What you&apos;ll be able to do
          </h2>
        </div>
        <ol className={styles.outcomes}>
          {course.outcomes.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="course-map">
        <div className={styles.sectionHead}>
          <h2 id="course-map" className={styles.h2}>
            Course map
          </h2>
          <p className={styles.muted}>A short primer, then ten modules in four parts. Take them in order: each builds on the one before.</p>
        </div>
        {course.parts.map((part) => (
          <div key={part.id} className={styles.part}>
            <div className={styles.partHead}>
              <span className={styles.partNumber}>Part {part.id}</span>
              <h3 className={styles.h3}>{part.title}</h3>
            </div>
            <ol className={styles.moduleGrid}>
              {part.modules.map((id) => {
                const m = modules.find((x) => x.id === id)!;
                const minutes = moduleMinutes(m);
                return (
                  <li key={m.id} className={styles.moduleCard}>
                    <div className={styles.cardTop}>
                      <span className={styles.marker} aria-hidden="true">
                        {m.number}
                      </span>
                      <span className={styles.cardMeta}>
                        {hours(m.hours)} ·{" "}
                        {m.lessons.length === 0 ? "coming soon" : `${m.lessons.length} ${m.lessons.length === 1 ? "lesson" : "lessons"}`}
                        {m.lab ? " · lab" : ""}
                      </span>
                    </div>
                    <h4 className={styles.h3}>
                      <Link href={`/learn/${m.id}`} className={styles.cardLink}>
                        <span className="sr-only">Module {m.number}: </span>
                        {m.title}
                      </Link>
                    </h4>
                    <p className={styles.cardQuestion}>{m.coreQuestion}</p>
                    <div>
                      <ProgressBar scope={m.id} label={`Module ${m.number} progress`} compact />
                      <span className="sr-only">About {Math.round(minutes.total / 5) * 5} minutes in all.</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </section>

      <section className={styles.section} aria-labelledby="how">
        <div className={styles.columns}>
          <div className={styles.sectionHead}>
            <h2 id="how" className={styles.h2}>
              How it works
            </h2>
            <p className={styles.muted}>
              Each lesson ends with a quick concept check, and each module with a lab and a ten-question quiz (pass mark
              70%, retake as often as you like). Apple runs through the course as a worked case: every Apple figure comes
              from its SEC filings, with the source one hover away.
            </p>
          </div>
          <div>
            <ul className={styles.bullets}>
              <li>
                No account needed. Your progress is saved in this browser only and never leaves it. Export it to a file to
                move to another device, then import it there.
              </li>
              <li>
                Finish every lesson in Modules 1 to 9 and pass their quizzes to unlock a{" "}
                <Link href="/learn/certificate" className={styles.textLink} style={{ minHeight: 0 }}>
                  certificate of completion
                </Link>
                . It is a record of your own progress, not a verified credential.
              </li>
              <li>
                Look up any term in the{" "}
                <Link href="/learn/glossary" className={styles.textLink} style={{ minHeight: 0 }}>
                  glossary
                </Link>
                ; underlined terms in lessons show their definition when you hover, focus or tap them.
              </li>
            </ul>
            <div style={{ marginTop: 24 }}>
              <ProgressControls />
            </div>
          </div>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
