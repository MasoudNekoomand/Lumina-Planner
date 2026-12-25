import { ALL_DAYS, COLOR_MAP, STORAGE_KEY } from './constants';
import { normalizeDayList, normalizeRecurringTasks, REPEAT_MODES } from './recurrence';
import { isValidTask, isValidTimeRange } from './time';
import type { DayKey, Lang, RepeatMode, Task, ThemeMode } from '../types';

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

function sanitizeDays(value: unknown): DayKey[] {
  if (!Array.isArray(value)) return [];
  const days = value.filter(
    (entry): entry is DayKey => typeof entry === 'string' && (ALL_DAYS as string[]).includes(entry),
  );
  return normalizeDayList(days);
}

function sanitizeTask(task: Task): Task | null {
  if (!isValidTask(task)) return null;
  if (!Object.prototype.hasOwnProperty.call(COLOR_MAP, task.color)) return null;
  if (!isValidTimeRange(task.start, task.end)) return null;
  if (task.start >= 24 * 60) return null;

  const base: Task = {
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

  // Recurrence metadata is optional: older saved tasks simply have none and
  // load unchanged as one-off tasks.
  const rawGroupId = (task as Task & { groupId?: unknown }).groupId;
  if (typeof rawGroupId === 'string' && rawGroupId.trim().length > 0) {
    const groupId = rawGroupId.trim();
    const rawRepeat = (task as Task & { repeat?: unknown }).repeat;
    const repeat: RepeatMode =
      typeof rawRepeat === 'string' && (REPEAT_MODES as string[]).includes(rawRepeat)
        ? (rawRepeat as RepeatMode)
        : 'custom';
    const rawWeekdays = sanitizeDays((task as Task & { weekdays?: unknown }).weekdays);
    const weekdays = rawWeekdays.length > 0 ? rawWeekdays : [task.day];
    return { ...base, groupId, repeat, weekdays };
  }

  return base;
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

    return { version: 1, lang, theme, tasks: normalizeRecurringTasks(tasks) };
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
