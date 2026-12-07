import type { MDXComponents } from "mdx/types";
import type { ComponentProps, ReactNode } from "react";
import { BarChart, FunctionChart, LineChart } from "../charts/Charts";
import { allFigures } from "../figures";
import { AILandscape } from "../AILandscape";
import { Callout, Derivation, EngineersLens, Figure, KeyTakeaways, WorkedExample } from "./Boxes";
import { ConceptCheck, type ConceptCheckQuestion } from "./ConceptCheck";
import { Apple, ApplePeriod, Calc, Macro, Peer, StatementTable, Verify } from "./Numbers";
import { Term } from "./Term";
import styles from "./Mdx.module.css";

/**
 * Everything a lesson's MDX can use. `where` names the lesson ("accounting/double-entry"), so a
 * concept check records answers against it and errors say which file to fix.
 */
export function lessonComponents(where: string): MDXComponents {
  return {
    EngineersLens,
    Derivation,
    WorkedExample,
    KeyTakeaways,
    Callout,
    Figure,
    ConceptCheck: ({ questions }: { questions: ConceptCheckQuestion[] }) => <ConceptCheck questions={questions} lessonKey={where} />,
    Term: (props: ComponentProps<typeof Term>) => <Term {...props} where={where} />,
    Apple,
    ApplePeriod,
    Calc,
    Macro,
    Peer,
    Verify,
    StatementTable,
    FunctionChart,
    LineChart,
    BarChart,
    AILandscape,
    ...allFigures,
    // Wide tables scroll inside a focusable region instead of breaking the page width.
    table: ({ children }: { children?: ReactNode }) => (
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Table">
        <table>{children}</table>
      </div>
    ),
    a: ({ href = "", children }: { href?: string; children?: ReactNode }) => {
      const external = /^https?:/.test(href);
      return (
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {children}
        </a>
      );
    },
  };
}
