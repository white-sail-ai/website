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
 * option or an option has no explanation. Write the options in any order: the page places the right
 * answer in a different position for each question.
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
    questions.map(async (q, i) => ({
      prompt: await Md({ source: q.prompt, inline: true }),
      options: arrange(
        await Promise.all(
          q.options.map(async (o, j) => ({
            // Ids follow the order written, so answers saved in a browser survive a new arrangement.
            id: String.fromCharCode(97 + j),
            correct: o.correct === true,
            text: await Md({ source: o.text, inline: true }),
            why: await Md({ source: o.why, inline: true }),
          })),
        ),
        hash(lessonKey) + i,
        hash(q.prompt),
      ),
    })),
  );
  return <ConceptCheckClient lessonKey={lessonKey} questions={prepared} />;
}

/** FNV-1a: a small, stable string hash, so the order is the same on every build and every visit. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/**
 * Writers list the right answer first; readers must not be able to rely on that. The right answer
 * goes to position `slot` (mod the option count), which steps by one from question to question so
 * a lesson's answers never share a position, and the wrong ones fill the rest in a shuffled order.
 */
function arrange<T extends { correct: boolean }>(options: T[], slot: number, seed: number): T[] {
  const right = options.find((o) => o.correct)!;
  const wrong = options.filter((o) => !o.correct);
  let s = seed || 1;
  for (let k = wrong.length - 1; k > 0; k--) {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0;
    const j = s % (k + 1);
    [wrong[k], wrong[j]] = [wrong[j], wrong[k]];
  }
  wrong.splice(slot % options.length, 0, right);
  return wrong;
}
