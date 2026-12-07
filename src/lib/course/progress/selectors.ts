import type { CourseIndex } from "../types";
import type { CourseProgress } from "./schema";

// Pure functions from (course index, progress) to what the UI shows. No storage, no React.

export const lessonKey = (module: string, lesson: string) => `${module}/${lesson}`;

export function isLessonDone(p: CourseProgress, module: string, lesson: string) {
  return Boolean(p.lessons[lessonKey(module, lesson)]?.completedAt);
}

export function isQuizPassed(p: CourseProgress, module: string) {
  return Boolean(p.quizzes[module]?.passedAt);
}

export function isLabDone(p: CourseProgress, module: string) {
  return Boolean(p.labs[module]);
}

/** A module's progress: lessons, lab and quiz each count as one item. */
export function moduleProgress(index: CourseIndex, p: CourseProgress, moduleId: string) {
  const m = index.modules.find((x) => x.id === moduleId);
  if (!m) return { done: 0, total: 0, fraction: 0, lessonsDone: 0, lessons: 0, quizPassed: false, labDone: false };
  const lessonsDone = m.lessons.filter((l) => isLessonDone(p, m.id, l.id)).length;
  const quizPassed = isQuizPassed(p, m.id);
  const labDone = isLabDone(p, m.id);
  const total = m.lessons.length + (m.hasQuiz ? 1 : 0) + (m.hasLab ? 1 : 0);
  const done = lessonsDone + (m.hasQuiz && quizPassed ? 1 : 0) + (m.hasLab && labDone ? 1 : 0);
  return { done, total, fraction: total ? done / total : 0, lessonsDone, lessons: m.lessons.length, quizPassed, labDone };
}

export function courseProgress(index: CourseIndex, p: CourseProgress) {
  let done = 0;
  let total = 0;
  for (const m of index.modules) {
    const mp = moduleProgress(index, p, m.id);
    done += mp.done;
    total += mp.total;
  }
  return { done, total, fraction: total ? done / total : 0 };
}

/** What the certificate still needs: every lesson in Modules 1-9 and their nine quizzes. */
export function certificateStatus(index: CourseIndex, p: CourseProgress) {
  const missing: { module: string; title: string; lessons: number; quiz: boolean }[] = [];
  for (const id of index.requiredModules) {
    const m = index.modules.find((x) => x.id === id);
    if (!m) continue;
    const lessons = m.lessons.filter((l) => !isLessonDone(p, m.id, l.id)).length;
    const quiz = !isQuizPassed(p, m.id);
    if (lessons || quiz) missing.push({ module: m.id, title: m.title, lessons, quiz });
  }
  return { eligible: missing.length === 0, missing };
}

/** Where "Resume" goes: the last lesson visited, else the first lesson not yet done. */
export function resumeTarget(index: CourseIndex, p: CourseProgress): { module: string; lesson: string; title: string } | null {
  const last = p.lastVisited;
  if (last) {
    const m = index.modules.find((x) => x.id === last.module);
    const l = m?.lessons.find((x) => x.id === last.lesson);
    if (m && l) {
      if (!isLessonDone(p, m.id, l.id)) return { module: m.id, lesson: l.id, title: l.title };
      // The last visit is done: go to the next lesson not yet done after it.
      const flat = index.modules.flatMap((mm) => mm.lessons.map((ll) => ({ module: mm.id, lesson: ll.id, title: ll.title })));
      const at = flat.findIndex((x) => x.module === m.id && x.lesson === l.id);
      const next = flat.slice(at + 1).find((x) => !isLessonDone(p, x.module, x.lesson));
      if (next) return next;
    }
  }
  for (const m of index.modules)
    for (const l of m.lessons) if (!isLessonDone(p, m.id, l.id)) return { module: m.id, lesson: l.id, title: l.title };
  return null;
}

export function hasStarted(p: CourseProgress) {
  return Object.keys(p.lessons).length > 0 || Object.keys(p.quizzes).length > 0 || p.lastVisited !== null;
}
