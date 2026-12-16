import { useMemo, useSyncExternalStore } from "react";

// A student's quiz progress and best scores live only in their own browser (localStorage). Nothing
// here is ever sent to the server, and it is never tied to a name or an account.
//
// Browsers can refuse storage (private mode, blocked cookies). So everything is also kept in memory:
// if saving fails the quiz still works for this visit, it just isn't remembered next time.

const memory = new Map<string, string | null>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  memory.set(key, value);
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage is blocked or full: the in-memory copy above still works.
  }
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changed something: forget our copy so the next read comes from storage.
  const onStorage = (event: StorageEvent) => {
    if (event.key) memory.delete(event.key);
    else memory.clear();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// While the page is built on the server there is no storage, so the first render shows "nothing saved".
const useStored = (key: string) =>
  useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );

// {"some-id": 2} becomes a record. Anything that isn't a record of whole numbers becomes empty.
function parseNumbers(text: string | null): Record<string, number> {
  const result: Record<string, number> = {};
  if (!text) return result;
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [key, entry] of Object.entries(value)) {
        if (typeof entry === "number" && Number.isFinite(entry) && key !== "__proto__") result[key] = entry;
      }
    }
  } catch {
    // Damaged data is treated as "nothing saved".
  }
  return result;
}

/* ---------- Answers a student has already checked, per exam ---------- */

const progressKey = (examId: string) => `cic-quiz:${examId}`;

// Question ID -> the option number the student picked when they pressed "Check answer".
export function useChecked(examId: string) {
  const text = useStored(progressKey(examId));
  return useMemo(() => parseNumbers(text), [text]);
}

export const saveChecked = (examId: string, checked: Record<string, number>) =>
  write(progressKey(examId), JSON.stringify(checked));

export const clearChecked = (examId: string) => write(progressKey(examId), null);

/* ---------- Best score (percent) per exam ---------- */

const BEST_KEY = "cic-quiz-best";

export function useBestScores() {
  const text = useStored(BEST_KEY);
  return useMemo(() => parseNumbers(text), [text]);
}

export function saveBest(examId: string, percent: number) {
  const best = parseNumbers(read(BEST_KEY));
  if ((best[examId] ?? -1) >= percent) return;
  best[examId] = percent;
  write(BEST_KEY, JSON.stringify(best));
}

/* ---------- Clear history ---------- */

// Forgets the checked answers and the best score of these exams (the ones on the list the student
// pressed Clear history on). Other courses' history stays.
export function clearHistory(examIds: string[]) {
  for (const id of examIds) write(progressKey(id), null);

  const best = parseNumbers(read(BEST_KEY));
  for (const id of examIds) delete best[id];
  write(BEST_KEY, Object.keys(best).length > 0 ? JSON.stringify(best) : null);
}
