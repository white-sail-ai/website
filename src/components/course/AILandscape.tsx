import landscape from "../../../content/course/data/ai-landscape.json";
import styles from "./AILandscape.module.css";

type Company = { name: string; description: string; url: string; status: string };
type Category = { id: string; title: string; description?: string; companies: Company[] };

const data = landscape as { lastReviewed: string; reviewCadence: string; note?: string; categories: Category[] };

const isDev = process.env.NODE_ENV !== "production";

/**
 * Module 9's company landscape, from content/course/data/ai-landscape.json. The file is refreshed
 * quarterly; the date it was last reviewed is shown with it.
 */
export function AILandscape() {
  const reviewed = new Date(`${data.lastReviewed}T12:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className={styles.landscape}>
      <p className={styles.reviewed}>
        Last reviewed <time dateTime={data.lastReviewed}>{reviewed}</time>. Reviewed {data.reviewCadence}. Inclusion is
        illustrative, not an endorsement or a ranking.
      </p>
      {data.categories.map((c) => (
        <section key={c.id} className={styles.category} aria-labelledby={`landscape-${c.id}`}>
          <h3 id={`landscape-${c.id}`}>{c.title}</h3>
          {c.description && <p className={styles.categoryNote}>{c.description}</p>}
          <ul className={styles.list}>
            {c.companies.map((co) => (
              <li key={co.name}>
                <a href={co.url} target="_blank" rel="noopener noreferrer" className={styles.name}>
                  {co.name}
                </a>
                {isDev && co.status === "VERIFY" && <mark className={styles.verify}>[VERIFY]</mark>}
                <span className={styles.description}>{co.description}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
