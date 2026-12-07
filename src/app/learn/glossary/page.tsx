import Link from "next/link";
import { GlossarySearch, type GlossaryEntry } from "@/components/course/glossary/GlossarySearch";
import { getCourse, getGlossary, getModules } from "@/lib/course/content";
import { courseMetadata } from "@/lib/course/seo";
import styles from "@/components/course/Course.module.css";

export const metadata = courseMetadata({
  title: "Glossary: finance terms for engineers",
  description:
    "Plain-English definitions of the finance terms used in Intro to Financial Markets for Engineers, from accrual to yield curve.",
  path: "/learn/glossary",
});

export default function GlossaryPage() {
  const course = getCourse();
  const terms = getGlossary();
  const modules = new Map(getModules().map((m) => [m.id, { id: m.id, number: m.number, title: m.title }]));
  const byId = new Map(terms.map((t) => [t.id, t.term]));
  const entries: GlossaryEntry[] = terms.map((t) => ({
    id: t.id,
    term: t.term,
    aliases: t.aliases ?? [],
    definition: t.definition,
    related: (t.related ?? []).map((id) => ({ id, term: byId.get(id)! })),
    module: modules.get(t.module)!,
  }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: `${course.title}: glossary`,
    hasDefinedTerm: terms.map((t) => ({ "@type": "DefinedTerm", name: t.term, description: t.definition, termCode: t.id })),
  };

  return (
    <div className={styles.glossaryLayout}>
      <header>
        <p className={styles.tag}>
          <Link href="/learn" className="hit-area">
            Course
          </Link>
          <span aria-hidden="true">/</span>
          <span>Glossary</span>
          <span className={styles.tagRule} aria-hidden="true" />
        </p>
        <h1 className={styles.h1}>Glossary</h1>
        <p className={styles.lede}>
          Every term the course uses, in plain English. In lessons, underlined terms show these definitions when you hover,
          focus or tap them.
        </p>
      </header>
      <div className={styles.lessonBody}>
        <GlossarySearch entries={entries} />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
