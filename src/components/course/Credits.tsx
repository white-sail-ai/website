import Link from "next/link";
import type { ReactNode } from "react";
import { DataSourceItems } from "@/components/course/mdx/Numbers";
import type { Credit, Resource } from "@/lib/course/types";
import styles from "./Credits.module.css";

const external = { target: "_blank", rel: "noopener noreferrer" } as const;

function CreditItem({ c }: { c: Credit }) {
  const lead = [c.author, c.year ? `(${c.year})` : ""].filter(Boolean).join(" ");
  return (
    <li>
      {lead && <>{lead}. </>}
      {c.url ? (
        <a href={c.url} {...external}>
          {c.title}
        </a>
      ) : (
        <cite>{c.title}</cite>
      )}
      {c.publisher && <>, {c.publisher}</>}.{c.for && <span className={styles.for}> Source for {c.for}.</span>}
    </li>
  );
}

/**
 * The end of every lesson, quiz and lab page: what the page draws on and where its numbers come from.
 * Credits come from the module's sources.json; data sources from the figures the page uses.
 */
export function Credits({ credits, dataKeys = [], children }: { credits: Credit[]; dataKeys?: string[]; children?: ReactNode }) {
  const data = DataSourceItems({ keys: dataKeys });
  return (
    <section className={styles.credits} aria-labelledby="sources-and-credits">
      <h2 id="sources-and-credits">Sources and credits</h2>
      <p>
        The text, diagrams and worked examples were written for this course.{" "}
        {credits.length > 0 && "The ideas, rules and evidence it relies on come from the works below. "}
        {data && "Numbers about real companies and the economy come from the data listed."}
      </p>
      {credits.length > 0 && (
        <>
          <h3>Ideas, rules and evidence</h3>
          <ul>
            {credits.map((c) => (
              <CreditItem key={`${c.title}|${c.for ?? ""}`} c={c} />
            ))}
          </ul>
        </>
      )}
      {data && (
        <>
          <h3>Data</h3>
          <ul>{data}</ul>
        </>
      )}
      {children}
      <p className={styles.small}>
        Company, product and index names are trademarks of their owners and are used only to identify them. See{" "}
        <Link href="/learn/credits">the course credits</Link> for trademarks, software and fonts.
      </p>
    </section>
  );
}

const TYPE_LABEL: Record<Resource["type"], string> = {
  course: "Course",
  book: "Book",
  article: "Article",
  paper: "Paper",
  guide: "Guide",
  data: "Data",
  video: "Video",
};

/** "More resources": where to go deeper after a module. At the end of its last lesson and on its page. */
export function MoreResources({ number, resources }: { number: number; resources?: Resource[] }) {
  if (!resources?.length) return null;
  return (
    <section className={styles.resources} aria-labelledby="more-resources">
      <h2 id="more-resources">More resources</h2>
      <p>To go deeper into Module {number}, start with these. Each link opens on the publisher&rsquo;s own site.</p>
      <ul>
        {resources.map((r) => (
          <li key={r.url}>
            <p className={styles.resourceHead}>
              <a href={r.url} {...external}>
                {r.title}
              </a>
              <span className={styles.by}> {r.author}</span>
            </p>
            <p className={styles.tags}>
              <span>{TYPE_LABEL[r.type]}</span>
              <span>{r.free ? "Free" : "Paid"}</span>
            </p>
            <p>{r.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
