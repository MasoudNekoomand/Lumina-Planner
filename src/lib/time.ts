import {
  DAY_NAME_KEYS,
  localizeDigits,
  translate,
  type TranslationKey,
} from './i18n';
import {
  ALL_DAYS,
  DAY_ORDER,
  DEFAULT_DURATION_MINUTES,
  JS_DAY_TO_KEY,
  MINUTES_PER_DAY,
  SLOT_MINUTES,
  SLOTS_PER_DAY,
} from './constants';
import type { DayKey, Lang, Task, TaskDraft } from '../types';

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const pad2 = (value: number): string => String(value).padStart(2, '0');

export const isQuarterMinute = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes % SLOT_MINUTES === 0;

export const snapDownToSlot = (minutes: number): number =>
  clamp(Math.floor(minutes / SLOT_MINUTES) * SLOT_MINUTES, 0, MINUTES_PER_DAY - SLOT_MINUTES);

export const ceilToSlot = (minutes: number): number =>
  clamp(Math.ceil(minutes / SLOT_MINUTES) * SLOT_MINUTES, 0, MINUTES_PER_DAY - SLOT_MINUTES);

export const slotToMinutes = (slot: number): number =>
  clamp(slot, 0, SLOTS_PER_DAY - 1) * SLOT_MINUTES;

export const minutesToSlot = (minutes: number): number =>
  clamp(Math.floor(minutes / SLOT_MINUTES), 0, SLOTS_PER_DAY - 1);

/** Formats minutes-from-midnight as a 24-hour clock label, e.g. 07:15 or 24:00. */
export function formatTime(minutes: number, lang: Lang): string {
  const safe = clamp(Math.round(minutes), 0, MINUTES_PER_DAY);
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  const raw = `${pad2(hours)}:${pad2(mins)}`;
  return localizeDigits(raw, lang);
}

export function formatTimeRange(start: number, end: number, lang: Lang): string {
  return `${formatTime(start, lang)} – ${formatTime(end, lang)}`;
}

export function formatNumber(value: number, lang: Lang): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US').format(value);
}

/** Exact, human duration such as "1h 30m" or «۱ ساعت و ۳۰ دقیقه». */
export function formatDuration(totalMinutes: number, lang: Lang): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === 'fa') {
    if (hours === 0) return `${localizeDigits(mins, 'fa')} دقیقه`;
    if (mins === 0) return `${localizeDigits(hours, 'fa')} ساعت`;
    return `${localizeDigits(hours, 'fa')} ساعت و ${localizeDigits(mins, 'fa')} دقیقه`;
  }
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Compact duration for the timetable blocks. */
export function formatDurationShort(totalMinutes: number, lang: Lang): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === 'fa') {
    if (hours === 0) return `${localizeDigits(mins, 'fa')}د`;
    if (mins === 0) return `${localizeDigits(hours, 'fa')}س`;
    return `${localizeDigits(hours, 'fa')}س ${localizeDigits(mins, 'fa')}د`;
  }
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Duration label for quick preset chips. */
export function formatPresetDuration(totalMinutes: number, lang: Lang): string {
  if (lang === 'fa') {
    if (totalMinutes < 60) return `${localizeDigits(totalMinutes, 'fa')} دقیقه`;
    const hours = totalMinutes / 60;
    const formatted = Number.isInteger(hours)
      ? localizeDigits(hours, 'fa')
      : localizeDigits(new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 }).format(hours), 'fa');
    return `${formatted} ساعت`;
  }
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hours = totalMinutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

/** Total scheduled hours as a compact decimal, localised for both languages. */
export function formatHoursDecimal(totalMinutes: number, lang: Lang): string {
  const hours = totalMinutes / 60;
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
    maximumFractionDigits: 1,
  }).format(hours);
}

export function getDayKey(date: Date): DayKey {
  return JS_DAY_TO_KEY[date.getDay()];
}

export function getDayName(day: DayKey, lang: Lang): string {
  return translate(lang, DAY_NAME_KEYS[day] as TranslationKey);
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export interface DayInfo {
  key: DayKey;
  date: Date;
  isToday: boolean;
  name: string;
  nameShort: string;
  dateLabel: string;
}

/** Builds the seven days of the current week in the order used by the active language. */
export function getWeekDays(lang: Lang, now: Date): DayInfo[] {
  const offset = lang === 'fa' ? (now.getDay() + 1) % 7 : (now.getDay() + 6) % 7;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - offset);
  const locale = lang === 'fa' ? 'fa-IR' : 'en-US';
  const dateFormatter = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });

  return DAY_ORDER[lang].map((key, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      key,
      date,
      isToday: isSameLocalDay(date, now),
      name: getDayName(key, lang),
      nameShort: getDayName(key, lang),
      dateLabel: dateFormatter.format(date),
    };
  });
}

export function formatWeekRange(lang: Lang, days: DayInfo[]): string {
  if (days.length === 0) return '';
  const start = days[0].date;
  const end = days[days.length - 1].date;
  const formatter = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
    day: 'numeric',
    month: lang === 'fa' ? 'long' : 'short',
  });
  if (typeof formatter.formatRange === 'function') {
    return formatter.formatRange(start, end);
  }
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

export function formatYear(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
    year: 'numeric',
  }).format(date);
}

export function formatLongDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Minutes since midnight, including seconds as a fraction for a smooth live indicator. */
export function getNowMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;
}

/** First free quarter-hour at or after the current time (clamped to the day). */
export function getSuggestedStart(now: Date): number {
  const rounded = Math.ceil((now.getHours() * 60 + now.getMinutes()) / SLOT_MINUTES) * SLOT_MINUTES;
  return clamp(rounded, 0, MINUTES_PER_DAY - SLOT_MINUTES);
}

export function getDefaultDraft(now: Date): TaskDraft {
  const start = getSuggestedStart(now);
  const end = Math.min(MINUTES_PER_DAY, start + DEFAULT_DURATION_MINUTES);
  const day = getDayKey(now);
  return {
    title: '',
    description: '',
    category: '',
    day,
    days: [day],
    repeat: 'none',
    start,
    end,
    color: 'lavender',
  };
}

export function timesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  // Strict inequalities allow back-to-back tasks (08:00–09:00 and 09:00–10:00).
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Returns the first conflicting task across every candidate day, or null.
 * `ignoreIds` excludes tasks that are being replaced (the edited task, or every
 * existing occurrence of a repeating task being edited as a series).
 */
export function findConflictForDays(
  tasks: Task[],
  days: readonly DayKey[],
  start: number,
  end: number,
  ignoreIds?: Iterable<string>,
): Task | null {
  if (days.length === 0) return null;
  const ignored = ignoreIds ? new Set(ignoreIds) : null;
  const daySet = new Set<DayKey>(days);
  const matches = tasks
    .filter(
      (task) =>
        !ignored?.has(task.id) &&
        daySet.has(task.day) &&
        timesOverlap(start, end, task.start, task.end),
    )
    .sort(
      (a, b) =>
        ALL_DAYS.indexOf(a.day) - ALL_DAYS.indexOf(b.day) ||
        a.start - b.start ||
        a.end - b.end,
    );
  return matches[0] ?? null;
}

/** Returns the conflicting task on the same day, or null. Excludes the task being edited. */
export function findConflict(
  tasks: Task[],
  candidate: Pick<TaskDraft, 'day' | 'start' | 'end'>,
  ignoreId?: string,
): Task | null {
  return findConflictForDays(
    tasks,
    [candidate.day],
    candidate.start,
    candidate.end,
    ignoreId ? [ignoreId] : undefined,
  );
}

export function isValidTimeRange(start: number, end: number): boolean {
  return (
    isQuarterMinute(start) &&
    isQuarterMinute(end) &&
    start >= 0 &&
    end <= MINUTES_PER_DAY &&
    start < end
  );
}

export interface ConflictDescription {
  task: Task;
  title: string;
  start: string;
  end: string;
  range: string;
  detail: string;
}

export function describeConflict(conflict: Task, lang: Lang): ConflictDescription {
  const start = formatTime(conflict.start, lang);
  const end = formatTime(conflict.end, lang);
  return {
    task: conflict,
    title: conflict.title,
    start,
    end,
    range: translate(lang, 'conflict.range', { start, end }),
    detail: translate(lang, 'conflict.detail', { title: conflict.title, start, end }),
  };
}

export function sortTasksByTime(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => a.start - b.start || a.end - b.end);
}

export interface PlannerSummary {
  totalMinutes: number;
  taskCount: number;
  busiestDay: DayKey | null;
  busiestMinutes: number;
}

export function summarizeWeek(tasks: Task[], lang: Lang): PlannerSummary {
  let totalMinutes = 0;
  const perDay = new Map<DayKey, number>();
  for (const task of tasks) {
    const duration = Math.max(0, task.end - task.start);
    totalMinutes += duration;
    perDay.set(task.day, (perDay.get(task.day) ?? 0) + duration);
  }
  let busiestDay: DayKey | null = null;
  let busiestMinutes = 0;
  for (const day of DAY_ORDER[lang]) {
    const minutes = perDay.get(day) ?? 0;
    if (minutes > busiestMinutes) {
      busiestMinutes = minutes;
      busiestDay = day;
    }
  }
  return { totalMinutes, taskCount: tasks.length, busiestDay, busiestMinutes };
}

/** Validates that a stored task has a shape we can safely render. */
export function isValidTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false;
  const task = value as Record<string, unknown>;
  return (
    typeof task.id === 'string' &&
    task.id.trim().length > 0 &&
    typeof task.title === 'string' &&
    task.title.trim().length > 0 &&
    typeof task.description === 'string' &&
    typeof task.category === 'string' &&
    typeof task.day === 'string' &&
    (ALL_DAYS as string[]).includes(task.day) &&
    typeof task.start === 'number' &&
    typeof task.end === 'number' &&
    typeof task.color === 'string' &&
    typeof task.createdAt === 'string' &&
    typeof task.updatedAt === 'string'
  );
}
