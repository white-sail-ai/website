"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import { emptyProgress, type CourseProgress } from "@/lib/course/progress/schema";
import { LocalStorageProgressStore, type ProgressStore } from "@/lib/course/progress/store";
import type { CourseIndex } from "@/lib/course/types";

type Actions = {
  markLessonComplete(module: string, lesson: string): Promise<void>;
  markLessonIncomplete(module: string, lesson: string): Promise<void>;
  visitLesson(module: string, lesson: string): Promise<void>;
  addTimeSpent(module: string, lesson: string, ms: number): Promise<void>;
  recordConceptCheck(key: string, answer: string, correct: boolean): Promise<void>;
  recordQuizAttempt(module: string, score: number, total: number, passMark: number): Promise<boolean>;
  markLabComplete(module: string): Promise<void>;
  setCapstoneItem(item: string, done: boolean): Promise<void>;
  saveDraft(key: string, text: string): Promise<void>;
  markCertificateEarned(): Promise<void>;
};

type ProgressContextValue = {
  progress: CourseProgress;
  /** False until the browser's copy has been read: before that, show nothing as done or not done. */
  ready: boolean;
  /** False if this browser cannot keep progress (storage blocked): the course works, but forgets. */
  persistent: boolean;
  index: CourseIndex;
  store: ProgressStore;
  actions: Actions;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

// One store per page load, shared by every component. Swapping in v2's server store happens here.
let sharedStore: ProgressStore | undefined;
function getStore(): ProgressStore {
  sharedStore ??= new LocalStorageProgressStore();
  return sharedStore;
}

export function ProgressProvider({ index, children }: { index: CourseIndex; children: ReactNode }) {
  const [progress, setProgress] = useState<CourseProgress>(() => emptyProgress("1970-01-01T00:00:00.000Z"));
  const [ready, setReady] = useState(false);
  const [persistent, setPersistent] = useState(true);
  const store = useMemo(() => (typeof window === "undefined" ? null : getStore()), []);

  useEffect(() => {
    if (!store) return;
    let live = true;
    store.getProgress().then((p) => {
      if (!live) return;
      setProgress(p);
      setPersistent(store.persistent);
      setReady(true);
    });
    const unsubscribe = store.subscribe((p) => {
      setProgress(p);
      setPersistent(store.persistent);
    });
    return () => {
      live = false;
      unsubscribe();
    };
  }, [store]);

  const value = useMemo<ProgressContextValue>(() => {
    const s = store ?? getStore();
    const started = async () => {
      if (!(await s.getProgress()).startedAt) track("course_started", {});
    };
    const actions: Actions = {
      async markLessonComplete(module, lesson) {
        await started();
        const before = (await s.getProgress()).lessons[`${module}/${lesson}`]?.completedAt;
        await s.markLessonComplete(module, lesson);
        if (!before) track("lesson_completed", { module, lesson });
      },
      async markLessonIncomplete(module, lesson) {
        await s.markLessonIncomplete(module, lesson);
      },
      async visitLesson(module, lesson) {
        await started();
        await s.setLastVisited(module, lesson);
      },
      async addTimeSpent(module, lesson, ms) {
        await s.addTimeSpent(module, lesson, ms);
      },
      async recordConceptCheck(key, answer, correct) {
        await s.recordConceptCheck(key, answer, correct);
      },
      async recordQuizAttempt(module, score, total, passMark) {
        await started();
        const before = (await s.getProgress()).quizzes[module]?.passedAt;
        const after = await s.recordQuizAttempt(module, score, total, passMark);
        const passed = after.quizzes[module].attempts.at(-1)?.passed ?? false;
        if (passed && !before) track("quiz_passed", { module, score: Math.round((score / total) * 100) });
        return passed;
      },
      async markLabComplete(module) {
        await started();
        const before = (await s.getProgress()).labs[module];
        await s.markLabComplete(module);
        if (!before) track("lab_completed", { module });
      },
      async setCapstoneItem(item, done) {
        await s.setCapstoneItem(item, done);
      },
      async saveDraft(key, text) {
        await s.saveDraft(key, text);
      },
      async markCertificateEarned() {
        const before = (await s.getProgress()).certificate;
        await s.markCertificateEarned();
        if (!before) track("certificate_earned", {});
      },
    };
    return { progress, ready, persistent, index, store: s, actions };
  }, [progress, ready, persistent, index, store]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const value = useContext(ProgressContext);
  if (!value) throw new Error("useProgress must be used inside <ProgressProvider> (the /learn layout provides it)");
  return value;
}
