import "server-only";
import fs from "node:fs";
import path from "node:path";
import { LAB_KEYS } from "@/components/course/labs/keys";
import type {
  Credit,
  CourseConfig,
  CourseIndex,
  GlossaryTerm,
  Lab,
  LessonMeta,
  ModuleMeta,
  ModuleSummary,
  Quiz,
  QuizQuestion,
  Resource,
} from "./types";

// Reads the course from content/course/ at build time and checks it as it goes: a malformed quiz,
// a missing lab file or a duplicate slug fails `next build` with a message naming the file. The
// faster, wider check for writers is `npm run course:check` (scripts/course/validate.mjs).

const ROOT = process.cwd();
const DIR = path.join(ROOT, "content/course");
const rel = (file: string) => path.relative(ROOT, file);

class ContentError extends Error {
  constructor(file: string, message: string) {
    super(`${rel(file)}: ${message}`);
  }
}

function readJson<T>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch (error) {
    throw new ContentError(file, `could not read JSON (${(error as Error).message})`);
  }
}

function need(file: string, object: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = object[key];
    if (value === undefined || value === null || value === "") throw new ContentError(file, `missing "${key}"`);
  }
}

/** Front matter: `key: value` lines between --- fences, as in the blog's posts. */
export function parseFrontMatter(raw: string, file: string): { data: Record<string, string>; body: string } {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new ContentError(file, "missing the --- front matter block");
  const data = Object.fromEntries(
    match[1]
      .split(/\r?\n/)
      .map((line) => line.match(/^(\w+):\s*(.*)$/))
      .filter((m): m is RegExpMatchArray => m !== null)
      .map(([, key, value]) => [key, value.trim().replace(/^["'](.*)["']$/, "$1")]),
  );
  return { data, body: match[2] };
}

let courseCache: CourseConfig | undefined;
export function getCourse(): CourseConfig {
  if (courseCache) return courseCache;
  const file = path.join(DIR, "course.json");
  const course = readJson<CourseConfig>(file);
  need(file, course, ["id", "title", "description", "organization", "outcomes", "parts", "modules"]);
  return (courseCache = course);
}

function readLesson(folder: string, name: string): LessonMeta & { body: string } {
  const file = path.join(DIR, folder, name);
  const { data, body } = parseFrontMatter(fs.readFileSync(file, "utf8"), file);
  need(file, data, ["id", "title", "description", "estimatedMinutes", "order"]);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.id)) throw new ContentError(file, `id "${data.id}" must be lowercase words joined by hyphens`);
  if (data.id === "lab" || data.id === "quiz") throw new ContentError(file, `"${data.id}" is reserved for the module's ${data.id} page`);
  const minutes = Number(data.estimatedMinutes);
  if (!Number.isFinite(minutes) || minutes <= 0) throw new ContentError(file, "estimatedMinutes must be a positive number");
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    estimatedMinutes: minutes,
    order: Number(data.order),
    file: rel(file),
    body,
  };
}

export function validateQuiz(quiz: Quiz, file: string, expectCount = 10) {
  need(file, quiz as unknown as Record<string, unknown>, ["passMark", "questions"]);
  if (quiz.questions.length !== expectCount) throw new ContentError(file, `needs exactly ${expectCount} questions, has ${quiz.questions.length}`);
  const ids = new Set<string>();
  quiz.questions.forEach((q: QuizQuestion, i) => {
    const where = `question ${i + 1}${q.id ? ` (${q.id})` : ""}`;
    if (!q.id) throw new ContentError(file, `${where} has no id`);
    if (ids.has(q.id)) throw new ContentError(file, `${where}: duplicate id`);
    ids.add(q.id);
    if (!["concept", "numeric", "what-if"].includes(q.kind)) throw new ContentError(file, `${where}: kind must be concept, numeric or what-if`);
    if (!q.prompt?.trim()) throw new ContentError(file, `${where} has no prompt`);
    if (!Array.isArray(q.options) || q.options.length < 3) throw new ContentError(file, `${where} needs at least 3 options`);
    const correct = q.options.filter((o) => o.correct === true);
    if (correct.length !== 1) throw new ContentError(file, `${where} must have exactly one correct option, has ${correct.length}`);
    const optionIds = new Set(q.options.map((o) => o.id));
    if (optionIds.size !== q.options.length || q.options.some((o) => !o.id || !o.text?.trim()))
      throw new ContentError(file, `${where}: every option needs a unique id and text`);
    if (!q.explanation?.trim()) throw new ContentError(file, `${where} has no explanation`);
  });
  const reasoning = quiz.questions.filter((q) => q.kind !== "concept").length;
  if (reasoning < 3) throw new ContentError(file, `needs at least 3 numeric or what-if questions, has ${reasoning}`);
}

function readQuiz(folder: string, written: boolean, required: boolean): Quiz | null {
  const file = path.join(DIR, folder, "quiz.json");
  if (!fs.existsSync(file)) {
    // A module still being written (no lessons yet) shows as "coming soon", and a module the
    // certificate doesn't need (the Module 0 primer) may go without; every other one needs its quiz.
    if (!written || !required) return null;
    throw new ContentError(file, "every module the certificate requires needs a quiz.json");
  }
  const raw = readJson<Partial<Quiz>>(file);
  const quiz: Quiz = {
    passMark: raw.passMark ?? 0.7,
    estimatedMinutes: raw.estimatedMinutes ?? 15,
    countsTowardCertificate: raw.countsTowardCertificate ?? true,
    questions: raw.questions ?? [],
  };
  validateQuiz(quiz, file);
  return quiz;
}

function readLab(folder: string): Lab | null {
  const file = path.join(DIR, folder, "lab.json");
  if (!fs.existsSync(file)) return null;
  const lab = readJson<Lab>(file);
  need(file, lab as unknown as Record<string, unknown>, ["title", "estimatedMinutes", "intro"]);
  if (!lab.interactive && !lab.notebook) throw new ContentError(file, "a lab needs an interactive, a notebook, or both");
  if (lab.interactive && !(LAB_KEYS as readonly string[]).includes(lab.interactive))
    throw new ContentError(file, `unknown interactive "${lab.interactive}"; known: ${LAB_KEYS.join(", ")}`);
  if (lab.notebook) {
    const nb = path.join(ROOT, "public/notebooks", lab.notebook.file);
    if (!fs.existsSync(nb)) throw new ContentError(file, `notebook ${rel(nb)} does not exist`);
    for (const data of lab.notebook.data ?? []) {
      const csv = path.join(ROOT, "public/notebooks/data", data);
      if (!fs.existsSync(csv)) throw new ContentError(file, `notebook data ${rel(csv)} does not exist`);
    }
  }
  lab.steps ??= [];
  return lab;
}

type LoadedModule = ModuleSummary & { bodies: Map<string, string> };

const https = (url: unknown) => typeof url === "string" && /^https:\/\/[^\s]+$/.test(url);

/**
 * sources.json: the works each page of a module draws on, keyed by lesson id, plus "quiz" and "lab".
 * `npm run course:check` requires an entry for every lesson; the build checks the shape.
 */
function readCredits(folder: string, pages: Set<string>): Record<string, Credit[]> {
  const file = path.join(DIR, folder, "sources.json");
  if (!fs.existsSync(file)) return {};
  const credits = readJson<Record<string, Credit[]>>(file);
  for (const [page, list] of Object.entries(credits)) {
    if (page.startsWith("_")) continue;
    if (!pages.has(page)) throw new ContentError(file, `"${page}" is not a lesson id in this module, "quiz" or "lab"`);
    if (!Array.isArray(list)) throw new ContentError(file, `"${page}" must be a list`);
    list.forEach((c, i) => {
      if (!c.title?.trim()) throw new ContentError(file, `${page}, entry ${i + 1}: needs a title`);
      if (c.url !== undefined && !https(c.url)) throw new ContentError(file, `${page}, entry ${i + 1}: url must start with https://`);
    });
  }
  return Object.fromEntries(Object.entries(credits).filter(([page]) => !page.startsWith("_")));
}

const RESOURCE_TYPES = ["course", "book", "article", "paper", "guide", "data", "video"];

function checkResources(file: string, resources: Resource[] | undefined) {
  if (resources === undefined) return;
  if (!Array.isArray(resources)) throw new ContentError(file, `"resources" must be a list`);
  resources.forEach((r, i) => {
    const where = `resources, entry ${i + 1}`;
    if (!r.title?.trim() || !r.author?.trim() || !r.note?.trim()) throw new ContentError(file, `${where}: needs title, author and note`);
    if (!https(r.url)) throw new ContentError(file, `${where}: url must start with https://`);
    if (!RESOURCE_TYPES.includes(r.type)) throw new ContentError(file, `${where}: type must be one of ${RESOURCE_TYPES.join(", ")}`);
    if (typeof r.free !== "boolean") throw new ContentError(file, `${where}: "free" must be true or false`);
  });
}

let modulesCache: LoadedModule[] | undefined;

function loadModules(): LoadedModule[] {
  if (modulesCache) return modulesCache;
  const course = getCourse();
  const seen = new Set<string>();
  modulesCache = course.modules.map((folder) => {
    const file = path.join(DIR, folder, "module.json");
    const meta = readJson<ModuleMeta>(file);
    need(file, meta as unknown as Record<string, unknown>, ["id", "title", "part", "hours", "coreQuestion", "keyIdea", "objectives", "description"]);
    if (typeof meta.publicPreview !== "boolean") throw new ContentError(file, `"publicPreview" must be true or false`);
    if (seen.has(meta.id)) throw new ContentError(file, `duplicate module id "${meta.id}"`);
    checkResources(file, meta.resources);
    seen.add(meta.id);
    const lessonFiles = fs
      .readdirSync(path.join(DIR, folder))
      .filter((name) => name.endsWith(".mdx"))
      .sort();
    const lessons = lessonFiles.map((name) => readLesson(folder, name)).sort((a, b) => a.order - b.order);
    const lessonIds = new Set<string>();
    for (const lesson of lessons) {
      if (lessonIds.has(lesson.id)) throw new ContentError(path.join(ROOT, lesson.file), `duplicate lesson id "${lesson.id}" in ${folder}`);
      lessonIds.add(lesson.id);
    }
    const bodies = new Map(lessons.map((l) => [l.id, l.body]));
    return {
      ...meta,
      folder,
      lessons: lessons.map((lesson) => {
        const { body, ...rest } = lesson;
        void body;
        return rest;
      }),
      lab: readLab(folder),
      quiz: readQuiz(folder, lessons.length > 0, course.certificate.requiredModules.includes(meta.id)),
      credits: readCredits(folder, new Set([...lessonIds, "quiz", "lab"])),
      bodies,
    };
  });
  return modulesCache;
}

/** Modules in course order, without lesson bodies. */
export function getModules(): ModuleSummary[] {
  return loadModules().map((m) => {
    const { bodies, ...rest } = m;
    void bodies;
    return rest;
  });
}

export function getModule(id: string): ModuleSummary {
  const m = getModules().find((x) => x.id === id);
  if (!m) throw new Error(`No module "${id}" in content/course`);
  return m;
}

export function getLessonSource(moduleId: string, lessonId: string): { meta: LessonMeta; body: string } {
  const m = loadModules().find((x) => x.id === moduleId);
  const meta = m?.lessons.find((l) => l.id === lessonId);
  const body = m?.bodies.get(lessonId);
  if (!m || !meta || body === undefined) throw new Error(`No lesson "${moduleId}/${lessonId}" in content/course`);
  return { meta, body };
}

/** The ordered list of every lesson in the course, for previous/next links across modules. */
export function getLessonSequence() {
  return getModules().flatMap((m) => m.lessons.map((l) => ({ module: m.id, moduleTitle: m.title, lesson: l.id, title: l.title })));
}

let glossaryCache: GlossaryTerm[] | undefined;
export function getGlossary(): GlossaryTerm[] {
  if (glossaryCache) return glossaryCache;
  const file = path.join(DIR, "glossary.json");
  const terms = readJson<GlossaryTerm[]>(file);
  const ids = new Set<string>();
  const moduleIds = new Set(getModules().map((m) => m.id));
  for (const t of terms) {
    need(file, t as unknown as Record<string, unknown>, ["id", "term", "definition", "module"]);
    if (ids.has(t.id)) throw new ContentError(file, `duplicate glossary id "${t.id}"`);
    if (!moduleIds.has(t.module)) throw new ContentError(file, `term "${t.id}": unknown module "${t.module}"`);
    ids.add(t.id);
  }
  for (const t of terms)
    for (const r of t.related ?? []) if (!ids.has(r)) throw new ContentError(file, `term "${t.id}": related term "${r}" does not exist`);
  glossaryCache = [...terms].sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  return glossaryCache;
}

const normalize = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();

/** Finds a glossary term by id, term or alias (case-insensitive; a trailing plural "s" is forgiven). */
export function findTerm(key: string): GlossaryTerm | undefined {
  const k = normalize(key);
  const terms = getGlossary();
  const match = (cand: string) => {
    const c = normalize(cand);
    return c === k || `${c}s` === k || `${c}es` === k || c === k.replace(/s$/, "");
  };
  return terms.find((t) => t.id === k) ?? terms.find((t) => match(t.term) || (t.aliases ?? []).some(match));
}

/** Ids and counts for the client-side progress calculations. */
export function getCourseIndex(): CourseIndex {
  const course = getCourse();
  return {
    modules: getModules().map((m) => ({
      id: m.id,
      number: m.number,
      title: m.title,
      lessons: m.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.estimatedMinutes })),
      hasLab: m.lab !== null,
      hasQuiz: m.quiz !== null,
      quizCounts: m.quiz?.countsTowardCertificate ?? true,
    })),
    requiredModules: course.certificate.requiredModules,
  };
}

/** Reading, lab and quiz minutes for a module. */
export function moduleMinutes(m: ModuleSummary) {
  const reading = m.lessons.reduce((sum, l) => sum + l.estimatedMinutes, 0);
  const lab = m.lab?.estimatedMinutes ?? 0;
  const quiz = m.quiz?.estimatedMinutes ?? 0;
  return { reading, lab, quiz, total: reading + lab + quiz };
}
