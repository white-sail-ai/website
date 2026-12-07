import type { ReactNode } from "react";
import { findTerm } from "@/lib/course/content";
import { TermTip } from "./TermTip";

const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : node && typeof node === "object" && "props" in node
        ? textOf((node.props as { children?: ReactNode }).children)
        : "";

/**
 * A glossary term: <Term>net present value</Term>, or <Term id="npv">NPV</Term> when the words on the
 * page differ from the glossary entry. The build fails if the term isn't in glossary.json.
 */
export function Term({ id, children, where = "lesson" }: { id?: string; children: ReactNode; where?: string }) {
  const key = id ?? textOf(children);
  const term = findTerm(key);
  if (!term) throw new Error(`${where}: <Term> "${key}" is not in content/course/glossary.json (add it, or pass id="…")`);
  return (
    <TermTip id={term.id} term={term.term} definition={term.definition}>
      {children}
    </TermTip>
  );
}
