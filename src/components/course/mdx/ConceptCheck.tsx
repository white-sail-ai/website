import { Md } from "@/lib/course/mdx";
import { ConceptCheckClient, type CheckQuestion } from "./ConceptCheckClient";

export type ConceptCheckQuestion = {
  prompt: string;
  options: { text: string; correct?: boolean; why: string }[];
};

/**
 * Two or three multiple-choice questions at the end of a lesson, each option with its own
 * explanation. Written in MDX as
 *
 *   <ConceptCheck questions={[{ prompt: "…", options: [{ text: "…", correct: true, why: "…" }, …] }]} />
 *
 * Text may use Markdown and $$math$$ (a single $ is a dollar sign). The build fails if a question doesn't have exactly one correct
 * option or an option has no explanation.
 */
export async function ConceptCheck({ questions, lessonKey }: { questions: ConceptCheckQuestion[]; lessonKey: string }) {
  if (!Array.isArray(questions) || questions.length < 2 || questions.length > 3)
    throw new Error(`${lessonKey}: <ConceptCheck> needs 2 or 3 questions`);
  questions.forEach((q, i) => {
    const where = `${lessonKey}: <ConceptCheck> question ${i + 1}`;
    if (!q.prompt?.trim()) throw new Error(`${where} has no prompt`);
    if (!Array.isArray(q.options) || q.options.length < 3) throw new Error(`${where} needs at least 3 options`);
    if (q.options.filter((o) => o.correct === true).length !== 1) throw new Error(`${where} must have exactly one correct option`);
    q.options.forEach((o, j) => {
      if (!o.text?.trim() || !o.why?.trim()) throw new Error(`${where}, option ${j + 1}: needs text and a "why" explanation`);
    });
  });
  const prepared: CheckQuestion[] = await Promise.all(
    questions.map(async (q) => ({
      prompt: await Md({ source: q.prompt, inline: true }),
      options: await Promise.all(
        q.options.map(async (o, j) => ({
          id: String.fromCharCode(97 + j),
          correct: o.correct === true,
          text: await Md({ source: o.text, inline: true }),
          why: await Md({ source: o.why, inline: true }),
        })),
      ),
    })),
  );
  return <ConceptCheckClient lessonKey={lessonKey} questions={prepared} />;
}
