import { ALL_DAYS, DAY_ORDER } from './constants';
import type { DayKey, Lang, RepeatMode, Task } from '../types';

/** Order of the options shown in the repeat selector. */
export const REPEAT_MODES: RepeatMode[] = ['none', 'daily', 'weekdays', 'weekends', 'custom'];

/**
 * Working days and weekend days for each calendar convention.
 * English weeks run Monday → Sunday (Sat/Sun weekend); Persian weeks run
 * Saturday → Friday (Thu/Fri weekend, the Iranian calendar's weekend).
 * Everywhere else in the app days are stored as canonical DayKey values, so
 * switching language never moves an existing task to another weekday.
 */
export const WEEK_PRESETS: Record<Lang, { weekdays: DayKey[]; weekends: DayKey[] }> = {
  en: {
    weekdays: ['mon', 'tue', 'wed', 'thu', 'fri'],
    weekends: ['sat', 'sun'],
  },
  fa: {
    weekdays: ['sat', 'sun', 'mon', 'tue', 'wed'],
    weekends: ['thu', 'fri'],
  },
};

const DAY_SET = new Set<string>(ALL_DAYS);

/** Removes duplicates and invalid values, keeping canonical (Sunday → Saturday) order. */
export function normalizeDayList(days: readonly DayKey[]): DayKey[] {
  const unique = new Set<DayKey>();
  for (const day of days) {
    if (DAY_SET.has(day)) unique.add(day);
  }
  return ALL_DAYS.filter((day) => unique.has(day));
}

/** Orders days using the week order of the active language (e.g. Saturday first in Persian). */
export function sortDaysForLang(days: readonly DayKey[], lang: Lang): DayKey[] {
  const order = DAY_ORDER[lang];
  return normalizeDayList(days).sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function sameDaySet(a: readonly DayKey[], b: readonly DayKey[]): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const day of setA) {
    if (!setB.has(day)) return false;
  }
  return true;
}

/** Resolves the days a repeat preset covers in the active language. */
export function resolveRepeatDays(
  mode: RepeatMode,
  lang: Lang,
  current: readonly DayKey[] = [],
): DayKey[] {
  switch (mode) {
    case 'daily':
      return normalizeDayList(ALL_DAYS);
    case 'weekdays':
      return normalizeDayList(WEEK_PRESETS[lang].weekdays);
    case 'weekends':
      return normalizeDayList(WEEK_PRESETS[lang].weekends);
    case 'custom':
    case 'none':
    default:
      return normalizeDayList(current);
  }
}

/** Infers the cleanest repeat option for a set of manually chosen days. */
export function detectRepeatMode(days: readonly DayKey[], lang: Lang): RepeatMode {
  if (days.length <= 1) return 'none';
  if (sameDaySet(days, ALL_DAYS)) return 'daily';
  if (sameDaySet(days, WEEK_PRESETS[lang].weekdays)) return 'weekdays';
  if (sameDaySet(days, WEEK_PRESETS[lang].weekends)) return 'weekends';
  return 'custom';
}

/** Returns a copy of the task without any recurrence metadata. */
export function stripGroupInfo(task: Task): Task {
  if (task.groupId === undefined && task.repeat === undefined && task.weekdays === undefined) {
    return task;
  }
  const next: Task = { ...task };
  delete next.groupId;
  delete next.repeat;
  delete next.weekdays;
  return next;
}

/**
 * A repeat group only makes sense with two or more occurrences. If editing or
 * deleting an occurrence leaves a single task behind, it becomes a one-off task
 * again so the UI never presents a "repeating" task with one occurrence.
 */
export function normalizeRecurringTasks(tasks: Task[]): Task[] {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    if (task.groupId) counts.set(task.groupId, (counts.get(task.groupId) ?? 0) + 1);
  }
  let changed = false;
  const next = tasks.map((task) => {
    if (task.groupId && (counts.get(task.groupId) ?? 0) < 2) {
      changed = true;
      return stripGroupInfo(task);
    }
    return task;
  });
  return changed ? next : tasks;
}

/** Every occurrence sharing a group id, sorted into the active language's week order. */
export function getGroupOccurrences(
  tasks: Task[],
  groupId: string | undefined,
  lang: Lang,
): Task[] {
  if (!groupId) return [];
  const order = DAY_ORDER[lang];
  return tasks
    .filter((task) => task.groupId === groupId)
    .sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day));
}
