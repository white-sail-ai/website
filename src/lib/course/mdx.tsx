import "server-only";
import { evaluate } from "@mdx-js/mdx";
import type { MDXComponents } from "mdx/types";
import { Fragment, type ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

// Lessons are MDX compiled at build time inside server components: KaTeX renders every equation to
// static HTML and MathML, so no math JavaScript reaches the browser.

type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[]; value?: string };

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const textOf = (node: HastNode): string =>
  node.type === "text" ? (node.value ?? "") : (node.children ?? []).map(textOf).join("");

/** Gives each h2 and h3 an id from its text, so sections can be linked to. */
function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const used = new Map<string, number>();
    const walk = (node: HastNode) => {
      if (node.type === "element" && (node.tagName === "h2" || node.tagName === "h3")) {
        const base = slugify(textOf(node)) || "section";
        const n = used.get(base) ?? 0;
        used.set(base, n + 1);
        node.properties = { ...node.properties, id: n ? `${base}-${n}` : base };
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

const katexOptions = { strict: "ignore" as const, output: "htmlAndMathml" as const };

type Message = { source?: string | null; reason: string; line?: number | null; cause?: unknown };
/**
 * rehype-katex records a LaTeX error as a message on the file and renders it in red; this runs after
 * it and fails the build instead, so a broken equation can't ship.
 */
function rehypeKatexStrict() {
  return (_tree: unknown, file: { messages: Message[] }) => {
    const m = file.messages.find((x) => x.source === "rehype-katex");
    if (m) {
      const cause = m.cause instanceof Error ? m.cause.message : "";
      throw new Error(`${m.line ? `line ${m.line}: ` : ""}${m.reason}${cause ? ` (${cause})` : ""}`);
    }
  };
}

// Finance prose is full of dollar amounts, so a single $ is just a dollar sign. Math is written with
// double dollars: $$r$$ inline, or $$ on lines of its own for a displayed equation.
const math: [typeof remarkMath, { singleDollarTextMath: boolean }] = [remarkMath, { singleDollarTextMath: false }];

export async function renderMdx(source: string, components: MDXComponents, file = "lesson"): Promise<ReactNode> {
  try {
    const { default: Content } = await evaluate(source, {
      ...runtime,
      remarkPlugins: [remarkGfm, math],
      rehypePlugins: [[rehypeKatex, katexOptions], rehypeKatexStrict, rehypeHeadingIds],
    });
    return <Content components={components} />;
  } catch (error) {
    throw new Error(`${file}: ${(error as Error).message}`);
  }
}

const inlineComponents: MDXComponents = { p: Fragment };

/**
 * Renders a short Markdown string from JSON content (quiz questions, lab steps, concept checks):
 * Markdown plus $$math$$, no JSX. With `inline`, the paragraph wrapper is dropped so the result can sit
 * inside a label or a button.
 */
export async function Md({ source, inline = false }: { source: string; inline?: boolean }) {
  const { default: Content } = await evaluate(source, {
    ...runtime,
    format: "md",
    remarkPlugins: [remarkGfm, math],
    rehypePlugins: [[rehypeKatex, katexOptions], rehypeKatexStrict],
  });
  return <Content components={inline ? inlineComponents : {}} />;
}
