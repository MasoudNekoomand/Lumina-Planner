import { COLOR_MAP, STORAGE_KEY } from './constants';
import { isValidTask, isValidTimeRange } from './time';
import type { Lang, Task, ThemeMode } from '../types';

export interface PersistedState {
  version: 1;
  lang: Lang;
  theme: ThemeMode;
  tasks: Task[];
}

export const DEFAULT_STATE: PersistedState = {
  version: 1,
  lang: 'fa',
  theme: 'system',
  tasks: [],
};

function sanitizeTask(task: Task): Task | null {
  if (!isValidTask(task)) return null;
  if (!Object.prototype.hasOwnProperty.call(COLOR_MAP, task.color)) return null;
  if (!isValidTimeRange(task.start, task.end)) return null;
  if (task.start >= 24 * 60) return null;
  return {
    id: task.id,
    title: task.title.trim().slice(0, 80),
    description: task.description.trim().slice(0, 400),
    category: task.category.trim().slice(0, 40),
    day: task.day,
    start: task.start,
    end: task.end,
    color: task.color,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

/** Reads and validates the saved planner state. Never throws. */
export function loadState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<PersistedState> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_STATE };

    const lang: Lang = parsed.lang === 'en' ? 'en' : 'fa';
    const theme: ThemeMode =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : 'system';

    const seen = new Set<string>();
    const tasks: Task[] = [];
    if (Array.isArray(parsed.tasks)) {
      for (const rawTask of parsed.tasks) {
        const clean = sanitizeTask(rawTask);
        if (clean && !seen.has(clean.id)) {
          seen.add(clean.id);
          tasks.push(clean);
        }
      }
    }

    return { version: 1, lang, theme, tasks };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

/** Persists the planner state. Returns false when storage is unavailable or full. */
export function saveState(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
