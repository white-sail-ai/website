import type { Metadata } from "next";
import { site } from "@/lib/site";
import { getCourse } from "./content";

/** Title, description, canonical URL and share cards for a course page. */
export function courseMetadata({
  title,
  description,
  path,
  image = "course",
}: {
  title: string;
  description: string;
  path: string;
  /** Which share card: "course" or a module id (cards are /learn/og/<name>.png). */
  image?: string;
}): Metadata {
  const course = getCourse();
  const fullTitle = title === course.title ? `${course.title} | ${site.name}` : `${title} | ${course.title}`;
  const images = [{ url: `/learn/og/${image}.png`, width: 1200, height: 630, alt: `${course.title}: ${title}` }];
  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: { title: fullTitle, description, url: path, siteName: site.name, type: "website", locale: "en_US", images },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

type Crumb = { name: string; path: string };

/** schema.org breadcrumbs from the course home down to this page. */
export function breadcrumbLd(trail: Crumb[]) {
  const course = getCourse();
  const items = [{ name: course.title, path: "/learn" }, ...trail];
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${site.url}${c.path}` })),
  };
}

/** schema.org description of one lesson, as part of the course. */
export function lessonLd({ title, description, path, minutes }: { title: string; description: string; path: string; minutes: number }) {
  const course = getCourse();
  return {
    "@type": "LearningResource",
    name: title,
    description,
    url: `${site.url}${path}`,
    learningResourceType: "Lesson",
    educationalLevel: "Beginner",
    inLanguage: course.language,
    isAccessibleForFree: true,
    timeRequired: `PT${minutes}M`,
    isPartOf: { "@type": "Course", name: course.title, url: `${site.url}/learn` },
    provider: { "@type": "Organization", name: course.organization, url: site.url },
  };
}
