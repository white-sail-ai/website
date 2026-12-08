import Link from "next/link";
import { getCourse } from "@/lib/course/content";
import { courseMetadata } from "@/lib/course/seo";
import { site } from "@/lib/site";
import proseStyles from "@/components/course/mdx/Mdx.module.css";
import styles from "@/components/course/Course.module.css";

export const metadata = courseMetadata({
  title: "Credits: sources, data, trademarks and software",
  description:
    "How Intro to Financial Markets for Engineers credits the work it builds on, and the data, trademarks, software and fonts it uses.",
  path: "/learn/credits",
});

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

export default function CreditsPage() {
  const course = getCourse();
  return (
    <div className={styles.glossaryLayout}>
      <header>
        <p className={styles.tag}>
          <Link href="/learn" className="hit-area">
            Course
          </Link>
          <span aria-hidden="true">/</span>
          <span>Credits</span>
          <span className={styles.tagRule} aria-hidden="true" />
        </p>
        <h1 className={styles.h1}>Credits</h1>
        <p className={styles.lede}>
          How {course.title} credits the work it builds on, and the data, trademarks, software and fonts it uses.
        </p>
      </header>
      <div className={`${proseStyles.prose} ${styles.lessonBody}`}>
        <h2>How the course credits its sources</h2>
        <ul>
          <li>
            The text, diagrams, charts, quizzes and worked examples were written for this course. Definitions in the{" "}
            <Link href="/learn/glossary">glossary</Link> are our own wording.
          </li>
          <li>
            Every lesson, lab and quiz ends with <strong>Sources and credits</strong>: the papers, books, laws and official
            pages its ideas and facts come from, and the data behind its numbers.
          </li>
          <li>
            Numbers about real companies and the economy come from the course&rsquo;s data files, never typed into the text.
            Hover over, focus or tap one to see what it is and where it comes from. Numbers in hypothetical examples are
            labeled as assumptions.
          </li>
          <li>
            Every module ends with <strong>More resources</strong>, a short list of free courses, guides, papers and books for
            going deeper.
          </li>
          <li>
            If you think something is missing a credit, or is wrong, write to{" "}
            <a href={`mailto:${site.email}?subject=${encodeURIComponent("Course credits")}`}>{site.email}</a> and we will fix it.
          </li>
        </ul>

        <h2>Data</h2>
        <ul>
          <li>
            <a href="https://www.sec.gov/edgar/search/" {...external}>
              U.S. Securities and Exchange Commission, EDGAR
            </a>
            : Apple&rsquo;s and other companies&rsquo; annual and quarterly reports, bond term sheets, and the XBRL company
            facts the notebooks read. Each figure links to the filing it comes from.
          </li>
          <li>
            <a href="https://fred.stlouisfed.org/" {...external}>
              FRED, Federal Reserve Bank of St. Louis
            </a>
            : interest rates, inflation and unemployment, cited by FRED series ID. FRED republishes series from their original
            sources, such as the Board of Governors of the Federal Reserve System and the U.S. Bureau of Labor Statistics.
          </li>
          <li>The returns in the Module 5 lab are simulated, and the lab says so.</li>
        </ul>

        <h2>Trademarks</h2>
        <p>
          Apple is a trademark of Apple Inc. S&amp;P 500 is a registered trademark of Standard &amp; Poor&rsquo;s Financial
          Services LLC. Nasdaq and Nasdaq-100 are registered trademarks of Nasdaq, Inc. Moody&rsquo;s is a trademark of
          Moody&rsquo;s Corporation, and Fitch Ratings of Fitch Ratings, Inc. Other company, fund, product and index names
          are trademarks of their owners.
        </p>
        <p>
          The course names companies only to identify them and to teach with real examples. It is not affiliated with,
          sponsored or endorsed by any of them, and nothing in it is investment advice.
        </p>

        <h2>Software and fonts</h2>
        <ul>
          <li>
            Built with Next.js and React, with lessons written in MDX and math typeset by KaTeX, all under the MIT License.
          </li>
          <li>
            Type: Zen Kaku Gothic Antique by Yoshimichi Ohira and Cormorant Garamond by Christian Thalmann, both under the SIL
            Open Font License 1.1.
          </li>
          <li>The notebooks use Python with NumPy, pandas, Matplotlib and SciPy, each under its own open-source license.</li>
        </ul>
      </div>
    </div>
  );
}
