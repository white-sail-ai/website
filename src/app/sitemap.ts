import type { MetadataRoute } from "next";
import { getModules } from "@/lib/course/content";
import { posts } from "@/lib/posts";
import { site } from "@/lib/site";

// Written to out/sitemap.xml at build time.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${site.url}${path}`;
  const course = getModules().flatMap((m) => [
    url(`/learn/${m.id}`),
    ...m.lessons.map((l) => url(`/learn/${m.id}/${l.id}`)),
    ...(m.lab ? [url(`/learn/${m.id}/lab`)] : []),
    ...(m.quiz ? [url(`/learn/${m.id}/quiz`)] : []),
  ]);
  return [
    { url: url("/"), priority: 1 },
    { url: url("/learn"), priority: 0.9 },
    ...course.map((u) => ({ url: u, priority: 0.7 })),
    { url: url("/learn/glossary"), priority: 0.6 },
    { url: url("/learn/credits"), priority: 0.3 },
    { url: url("/learn/certificate"), priority: 0.3 },
    { url: url("/blog"), priority: 0.6 },
    ...posts.filter((p) => !p.link).map((p) => ({ url: url(`/blog/${p.slug}`), lastModified: p.published, priority: 0.5 })),
    { url: url("/privacy"), priority: 0.2 },
    { url: url("/terms"), priority: 0.2 },
  ];
}
