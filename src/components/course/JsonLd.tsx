/** Structured data for search engines: one or more schema.org objects in a single script tag. */
export function JsonLd({ data }: { data: Record<string, unknown>[] }) {
  const doc = { "@context": "https://schema.org", "@graph": data };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(doc).replace(/</g, "\\u003c") }} />;
}
