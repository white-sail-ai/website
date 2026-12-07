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
