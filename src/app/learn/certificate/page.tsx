import Link from "next/link";
import { Certificate } from "@/components/course/certificate/Certificate";
import { getCourse, getModules } from "@/lib/course/content";
import { courseMetadata } from "@/lib/course/seo";
import { site } from "@/lib/site";
import styles from "@/components/course/Course.module.css";

export const metadata = courseMetadata({
  title: "Your certificate",
  description: "Finish Modules 1 to 9 and pass their quizzes to download a certificate of completion as PNG or PDF.",
  path: "/learn/certificate",
});

export default function CertificatePage() {
  const course = getCourse();
  const modules = getModules().length;
  return (
    <div className={styles.glossaryLayout} style={{ maxWidth: "60rem" }}>
      <header>
        <p className={styles.tag}>
          <Link href="/learn" className="hit-area">
            Course
          </Link>
          <span aria-hidden="true">/</span>
          <span>Certificate</span>
          <span className={styles.tagRule} aria-hidden="true" />
        </p>
        <h1 className={styles.h1}>Certificate of completion</h1>
        <p className={styles.lede}>{course.certificate.note}</p>
      </header>
      <div className={styles.lessonBody}>
        <Certificate
          courseTitle={course.title}
          organization={course.organization}
          detail={`${modules} modules · about ${course.totalHours} hours of lessons, labs and quizzes`}
          url={`${site.url}/learn`}
        />
      </div>
    </div>
  );
}
