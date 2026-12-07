import "katex/dist/katex.min.css";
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
      <Footer />
    </div>
  );
}
