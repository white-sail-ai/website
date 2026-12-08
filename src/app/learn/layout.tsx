import "katex/dist/katex.min.css";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ProgressProvider } from "@/components/course/progress/ProgressProvider";
import { getCourseIndex } from "@/lib/course/content";
import styles from "@/components/course/Course.module.css";

// Every page under /learn: the site's header and footer around the course, and the progress
// provider that reads and writes the learner's progress in this browser.
export default function LearnLayout({ children }: LayoutProps<"/learn">) {
  return (
    <div className={styles.page}>
      <div className={styles.band}>
        <Header />
      </div>
      <ProgressProvider index={getCourseIndex()}>
        <main className={styles.main}>{children}</main>
      </ProgressProvider>
      <p className={styles.creditStrip}>
        Written for this course. Lessons, labs and quizzes list their sources at the end of the page; trademarks, data and
        software are credited on the <Link href="/learn/credits">credits page</Link>.
      </p>
      <Footer />
    </div>
  );
}
