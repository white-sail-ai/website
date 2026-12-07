// Shapes of the course content in content/course/. The loaders in content.ts read and check these at
// build time; client components receive plain, serializable subsets of them.

export type CourseConfig = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  /** The organization named on the certificate, in LinkedIn and in structured data. */
  organization: string;
  language: string;
  totalHours: number;
  version: string;
  published: string;
  audience: string[];
  prerequisites: string;
  outcomes: string[];
  parts: { id: string; title: string; modules: string[] }[];
  /** Module folders, in course order. */
  modules: string[];
  certificate: { requiredModules: string[]; note: string };
};

export type ModuleMeta = {
  id: string;
  number: number;
  title: string;
  part: string;
  hours: number;
  coreQuestion: string;
  keyIdea: string;
  objectives: string[];
  engineersLens: string;
  /** Free preview once v2 adds sign-in; v1 gates nothing. */
  publicPreview: boolean;
  description: string;
};

export type LessonMeta = {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  order: number;
  /** Path from the repo root, for error messages and the VERIFY report. */
  file: string;
};

export type QuizOption = { id: string; text: string; correct?: boolean };

export type QuizQuestion = {
  id: string;
  /** concept: understanding; numeric: a calculation; what-if: reasoning about a change. */
  kind: "concept" | "numeric" | "what-if";
  prompt: string;
  options: QuizOption[];
  explanation: string;
};

export type Quiz = {
  passMark: number;
  estimatedMinutes: number;
  /** False for the capstone's review quiz, which the certificate does not need. */
  countsTowardCertificate: boolean;
  questions: QuizQuestion[];
};

export type LabNotebook = {
  /** File name in public/notebooks/. */
  file: string;
  title: string;
  description: string;
  /** Data files the notebook reads, in public/notebooks/data/. */
  data?: string[];
};

export type Lab = {
  title: string;
  estimatedMinutes: number;
  /** Markdown. */
  intro: string;
  /** Markdown, one item per step. */
  steps: string[];
  /** Key in the interactive-lab registry (src/components/course/labs/registry.tsx). */
  interactive?: string;
  notebook?: LabNotebook;
  /** Markdown questions to think about once the lab is done. */
  reflection?: string[];
};

export type GlossaryTerm = {
  id: string;
  term: string;
  aliases?: string[];
  definition: string;
  related?: string[];
  /** Module id where the term is first introduced. */
  module: string;
};

/** A module with everything a page needs, minus lesson bodies. */
export type ModuleSummary = ModuleMeta & {
  folder: string;
  lessons: LessonMeta[];
  lab: Lab | null;
  /** null only for a module not yet written (no lessons): it shows as "coming soon". */
  quiz: Quiz | null;
};

/** What client components need to compute progress: ids and counts only. */
export type CourseIndex = {
  modules: {
    id: string;
    number: number;
    title: string;
    lessons: { id: string; title: string; minutes: number }[];
    hasLab: boolean;
    hasQuiz: boolean;
    quizCounts: boolean;
  }[];
  requiredModules: string[];
};
