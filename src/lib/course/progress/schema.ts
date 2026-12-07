// The learner's progress, as stored in the browser in v1 and on a server in v2. Everything is keyed by
// stable content ids (module id, lesson id), so editing a lesson's text never loses anyone's progress.

export const SCHEMA_VERSION = 1;
export const COURSE_ID = "intro-financial-markets-for-engineers";

/** "<module id>/<lesson id>" */
export type LessonKey = string;

export type QuizAttempt = {
  at: string;
  score: number;
  total: number;
  passed: boolean;
};

export type CourseProgress = {
  schemaVersion: typeof SCHEMA_VERSION;
  courseId: string;
  startedAt: string | null;
  updatedAt: string;
  lessons: Record<LessonKey, { completedAt?: string; timeSpentMs?: number; lastVisitedAt?: string }>;
  /** "<module>/<lesson>#<question index>" -> the chosen option and whether it was right. */
  conceptChecks: Record<string, { answer: string; correct: boolean; at: string }>;
  quizzes: Record<string, { attempts: QuizAttempt[]; bestScore: number; passedAt?: string }>;
  labs: Record<string, { completedAt: string }>;
  capstone: { checklist: Record<string, boolean> };
  /** Writing labs (Module 8's five investors, Module 10's memo) keep their text here. */
  drafts: Record<string, { text: string; updatedAt: string }>;
  lastVisited: { module: string; lesson: string; at: string } | null;
  certificate: { earnedAt: string } | null;
};

export function emptyProgress(now = new Date().toISOString()): CourseProgress {
  return {
    schemaVersion: SCHEMA_VERSION,
    courseId: COURSE_ID,
    startedAt: null,
    updatedAt: now,
    lessons: {},
    conceptChecks: {},
    quizzes: {},
    labs: {},
    capstone: { checklist: {} },
    drafts: {},
    lastVisited: null,
    certificate: null,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

function record<T>(v: unknown, each: (item: unknown) => T | undefined): Record<string, T> {
  if (!isObject(v)) return {};
  const out: Record<string, T> = {};
  for (const [k, item] of Object.entries(v)) {
    const parsed = each(item);
    if (parsed !== undefined) out[k] = parsed;
  }
  return out;
}

/**
 * Turns anything read from storage or an imported file into valid progress. Older schema versions are
 * upgraded step by step; unknown fields are dropped; malformed entries are skipped rather than
 * failing the whole file. Add a step here whenever SCHEMA_VERSION goes up.
 */
export function migrate(raw: unknown): CourseProgress {
  if (!isObject(raw)) return emptyProgress();
  let data: Record<string, unknown> = raw;

  // Version 0: a hypothetical pre-release shape with `completed: string[]` of lesson keys.
  if (data.schemaVersion === undefined && Array.isArray(data.completed)) {
    const now = new Date().toISOString();
    data = {
      ...data,
      schemaVersion: 1,
      lessons: Object.fromEntries((data.completed as unknown[]).filter((k) => typeof k === "string").map((k) => [k, { completedAt: now }])),
    };
  }

  if (typeof data.schemaVersion === "number" && data.schemaVersion > SCHEMA_VERSION) {
    throw new Error("This progress file comes from a newer version of the course. Reload the page and try again.");
  }

  const base = emptyProgress();
  return {
    ...base,
    courseId: str(data.courseId) ?? COURSE_ID,
    startedAt: str(data.startedAt) ?? null,
    updatedAt: str(data.updatedAt) ?? base.updatedAt,
    lessons: record(data.lessons, (v) =>
      isObject(v)
        ? { completedAt: str(v.completedAt), timeSpentMs: num(v.timeSpentMs), lastVisitedAt: str(v.lastVisitedAt) }
        : undefined,
    ),
    conceptChecks: record(data.conceptChecks, (v) =>
      isObject(v) && typeof v.answer === "string" && typeof v.correct === "boolean"
        ? { answer: v.answer, correct: v.correct, at: str(v.at) ?? base.updatedAt }
        : undefined,
    ),
    quizzes: record(data.quizzes, (v) => {
      if (!isObject(v)) return undefined;
      const attempts = (Array.isArray(v.attempts) ? v.attempts : [])
        .filter(isObject)
        .map((a) => ({ at: str(a.at) ?? base.updatedAt, score: num(a.score) ?? 0, total: num(a.total) ?? 0, passed: a.passed === true }))
        .filter((a) => a.total > 0);
      return { attempts, bestScore: num(v.bestScore) ?? Math.max(0, ...attempts.map((a) => a.score / a.total)), passedAt: str(v.passedAt) };
    }),
    labs: record(data.labs, (v) => (isObject(v) && str(v.completedAt) ? { completedAt: str(v.completedAt)! } : undefined)),
    capstone: {
      checklist: record(isObject(data.capstone) ? data.capstone.checklist : undefined, (v) => (typeof v === "boolean" ? v : undefined)),
    },
    drafts: record(data.drafts, (v) =>
      isObject(v) && typeof v.text === "string" ? { text: v.text, updatedAt: str(v.updatedAt) ?? base.updatedAt } : undefined,
    ),
    lastVisited:
      isObject(data.lastVisited) && str(data.lastVisited.module) && str(data.lastVisited.lesson)
        ? { module: str(data.lastVisited.module)!, lesson: str(data.lastVisited.lesson)!, at: str(data.lastVisited.at) ?? base.updatedAt }
        : null,
    certificate: isObject(data.certificate) && str(data.certificate.earnedAt) ? { earnedAt: str(data.certificate.earnedAt)! } : null,
    schemaVersion: SCHEMA_VERSION,
  };
}

const earliest = (a?: string, b?: string) => (!a ? b : !b ? a : a < b ? a : b);
const latest = (a?: string, b?: string) => (!a ? b : !b ? a : a > b ? a : b);

/**
 * Combines two progress records without losing work: a lesson done on either device stays done (at its
 * earliest date), time keeps the larger total (so importing a file into itself changes nothing), quiz attempts are unioned and the best score kept, and for anything
 * that can only have one value (a draft, a checklist tick, the last visit) the more recent side wins.
 *
 * Used when importing a file, and in v2 when a learner first signs in and their browser progress is
 * merged into the server copy.
 */
export function mergeProgress(a: CourseProgress, b: CourseProgress): CourseProgress {
  const lessons: CourseProgress["lessons"] = { ...a.lessons };
  for (const [k, v] of Object.entries(b.lessons)) {
    const mine = lessons[k] ?? {};
    lessons[k] = {
      completedAt: earliest(mine.completedAt, v.completedAt),
      timeSpentMs: Math.max(mine.timeSpentMs ?? 0, v.timeSpentMs ?? 0) || undefined,
      lastVisitedAt: latest(mine.lastVisitedAt, v.lastVisitedAt),
    };
  }

  const conceptChecks = { ...a.conceptChecks };
  for (const [k, v] of Object.entries(b.conceptChecks)) if (!conceptChecks[k] || conceptChecks[k].at < v.at) conceptChecks[k] = v;

  const quizzes: CourseProgress["quizzes"] = { ...a.quizzes };
  for (const [k, v] of Object.entries(b.quizzes)) {
    const mine = quizzes[k];
    if (!mine) {
      quizzes[k] = v;
      continue;
    }
    const seen = new Set(mine.attempts.map((x) => `${x.at}|${x.score}|${x.total}`));
    const attempts = [...mine.attempts, ...v.attempts.filter((x) => !seen.has(`${x.at}|${x.score}|${x.total}`))].sort((x, y) =>
      x.at.localeCompare(y.at),
    );
    quizzes[k] = { attempts, bestScore: Math.max(mine.bestScore, v.bestScore), passedAt: earliest(mine.passedAt, v.passedAt) };
  }

  const labs = { ...a.labs };
  for (const [k, v] of Object.entries(b.labs)) labs[k] = { completedAt: earliest(labs[k]?.completedAt, v.completedAt)! };

  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const older = newer === a ? b : a;

  const drafts = { ...a.drafts };
  for (const [k, v] of Object.entries(b.drafts)) if (!drafts[k] || drafts[k].updatedAt < v.updatedAt) drafts[k] = v;

  return {
    schemaVersion: SCHEMA_VERSION,
    courseId: a.courseId,
    startedAt: earliest(a.startedAt ?? undefined, b.startedAt ?? undefined) ?? null,
    updatedAt: latest(a.updatedAt, b.updatedAt)!,
    lessons,
    conceptChecks,
    quizzes,
    labs,
    capstone: { checklist: { ...older.capstone.checklist, ...newer.capstone.checklist } },
    drafts,
    lastVisited:
      !a.lastVisited || (b.lastVisited && b.lastVisited.at > a.lastVisited.at) ? (b.lastVisited ?? a.lastVisited) : a.lastVisited,
    certificate:
      a.certificate && b.certificate
        ? { earnedAt: earliest(a.certificate.earnedAt, b.certificate.earnedAt)! }
        : (a.certificate ?? b.certificate),
  };
}
