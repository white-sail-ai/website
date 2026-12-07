import { emptyProgress, mergeProgress, migrate, type CourseProgress } from "./schema";

/**
 * Where a learner's progress lives. v1 ships LocalStorageProgressStore (this browser only). v2 adds a
 * server-backed store behind WorkOS sign-in that implements the same interface; on first sign-in it
 * reads the local copy and merges it in with mergeProgress(). Every method is async so a network store
 * can implement it without changing a single caller.
 */
export interface ProgressStore {
  /** False when progress cannot be kept (storage blocked or full): the course works, but forgets. */
  readonly persistent: boolean;
  getProgress(): Promise<CourseProgress>;
  markLessonComplete(module: string, lesson: string): Promise<CourseProgress>;
  markLessonIncomplete(module: string, lesson: string): Promise<CourseProgress>;
  setLastVisited(module: string, lesson: string): Promise<CourseProgress>;
  addTimeSpent(module: string, lesson: string, ms: number): Promise<CourseProgress>;
  recordConceptCheck(key: string, answer: string, correct: boolean): Promise<CourseProgress>;
  recordQuizAttempt(module: string, score: number, total: number, passMark: number): Promise<CourseProgress>;
  markLabComplete(module: string): Promise<CourseProgress>;
  setCapstoneItem(item: string, done: boolean): Promise<CourseProgress>;
  saveDraft(key: string, text: string): Promise<CourseProgress>;
  markCertificateEarned(): Promise<CourseProgress>;
  /** A JSON document of everything, for download. */
  exportProgress(): Promise<string>;
  /** Merges an exported document into the current progress. Throws with a readable message if invalid. */
  importProgress(json: string): Promise<CourseProgress>;
  reset(): Promise<CourseProgress>;
  /** Called with the new progress after every change, including changes made in another tab. */
  subscribe(listener: (progress: CourseProgress) => void): () => void;
}

export const STORAGE_KEY = "whitesail-course-progress-v1";

/** How much active time one lesson visit may add, so a tab left open overnight doesn't count. */
export const MAX_SESSION_MS = 60 * 60 * 1000;

type Mutation = (p: CourseProgress, now: string) => void;

/**
 * Progress in window.localStorage under one key. If storage is missing (server render), blocked
 * (some private modes, strict privacy settings) or full, it keeps progress in memory for the visit
 * and reports persistent = false.
 */
export class LocalStorageProgressStore implements ProgressStore {
  private state: CourseProgress = emptyProgress();
  private loaded = false;
  private listeners = new Set<(p: CourseProgress) => void>();
  persistent = false;

  constructor(private readonly key = STORAGE_KEY) {
    if (typeof window === "undefined") return;
    try {
      const probe = `${key}:probe`;
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      this.persistent = true;
      // Another tab changed progress: pick it up.
      window.addEventListener("storage", (event) => {
        if (event.key !== this.key) return;
        this.state = this.read();
        this.emit();
      });
    } catch {
      this.persistent = false;
    }
  }

  private read(): CourseProgress {
    if (!this.persistent) return this.state;
    try {
      const raw = window.localStorage.getItem(this.key);
      return raw ? migrate(JSON.parse(raw)) : emptyProgress();
    } catch {
      return emptyProgress();
    }
  }

  private write() {
    if (!this.persistent) return;
    try {
      window.localStorage.setItem(this.key, JSON.stringify(this.state));
    } catch {
      // Quota exceeded or storage revoked mid-visit: carry on in memory.
      this.persistent = false;
    }
  }

  private emit() {
    for (const listener of this.listeners) listener(this.state);
  }

  private ensureLoaded() {
    if (!this.loaded) {
      this.state = this.read();
      this.loaded = true;
    }
  }

  private async mutate(change: Mutation): Promise<CourseProgress> {
    this.ensureLoaded();
    const now = new Date().toISOString();
    // Work on a copy, so React sees a new object and nothing half-applied is ever visible.
    const next = structuredClone(this.state);
    change(next, now);
    next.updatedAt = now;
    next.startedAt ??= now;
    this.state = next;
    this.write();
    this.emit();
    return this.state;
  }

  async getProgress() {
    this.ensureLoaded();
    return this.state;
  }

  markLessonComplete(module: string, lesson: string) {
    return this.mutate((p, now) => {
      const key = `${module}/${lesson}`;
      p.lessons[key] = { ...p.lessons[key], completedAt: p.lessons[key]?.completedAt ?? now };
    });
  }

  markLessonIncomplete(module: string, lesson: string) {
    return this.mutate((p) => {
      const key = `${module}/${lesson}`;
      if (p.lessons[key]) delete p.lessons[key].completedAt;
    });
  }

  setLastVisited(module: string, lesson: string) {
    return this.mutate((p, now) => {
      const key = `${module}/${lesson}`;
      p.lessons[key] = { ...p.lessons[key], lastVisitedAt: now };
      p.lastVisited = { module, lesson, at: now };
    });
  }

  addTimeSpent(module: string, lesson: string, ms: number) {
    const add = Math.max(0, Math.min(ms, MAX_SESSION_MS));
    return this.mutate((p) => {
      const key = `${module}/${lesson}`;
      p.lessons[key] = { ...p.lessons[key], timeSpentMs: (p.lessons[key]?.timeSpentMs ?? 0) + add };
    });
  }

  recordConceptCheck(key: string, answer: string, correct: boolean) {
    return this.mutate((p, now) => {
      p.conceptChecks[key] = { answer, correct, at: now };
    });
  }

  recordQuizAttempt(module: string, score: number, total: number, passMark: number) {
    return this.mutate((p, now) => {
      const passed = total > 0 && score / total >= passMark - 1e-9;
      const q = p.quizzes[module] ?? { attempts: [], bestScore: 0 };
      q.attempts.push({ at: now, score, total, passed });
      q.bestScore = Math.max(q.bestScore, total > 0 ? score / total : 0);
      if (passed) q.passedAt ??= now;
      p.quizzes[module] = q;
    });
  }

  markLabComplete(module: string) {
    return this.mutate((p, now) => {
      p.labs[module] ??= { completedAt: now };
    });
  }

  setCapstoneItem(item: string, done: boolean) {
    return this.mutate((p) => {
      p.capstone.checklist[item] = done;
    });
  }

  saveDraft(key: string, text: string) {
    return this.mutate((p, now) => {
      p.drafts[key] = { text, updatedAt: now };
    });
  }

  markCertificateEarned() {
    return this.mutate((p, now) => {
      p.certificate ??= { earnedAt: now };
    });
  }

  async exportProgress() {
    this.ensureLoaded();
    return JSON.stringify({ ...this.state, exportedAt: new Date().toISOString() }, null, 2);
  }

  async importProgress(json: string) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      throw new Error("That file isn't valid JSON. Choose a progress file exported from this course.");
    }
    if (typeof parsed !== "object" || parsed === null || !("lessons" in parsed || "quizzes" in parsed)) {
      throw new Error("That file doesn't look like course progress. Choose a file exported from this course.");
    }
    const incoming = migrate(parsed);
    this.ensureLoaded();
    this.state = mergeProgress(this.state, incoming);
    this.write();
    this.emit();
    return this.state;
  }

  async reset() {
    this.state = emptyProgress();
    this.loaded = true;
    if (this.persistent) {
      try {
        window.localStorage.removeItem(this.key);
      } catch {
        // Nothing to remove.
      }
    }
    this.emit();
    return this.state;
  }

  subscribe(listener: (p: CourseProgress) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
