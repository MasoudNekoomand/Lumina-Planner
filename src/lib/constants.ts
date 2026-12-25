import type { ColorId, DayKey, Lang, TaskColor, ThemeMode } from '../types';
import type { TranslationKey } from './i18n';

export const STORAGE_KEY = 'lumina.planner.v1';

export const SLOT_MINUTES = 15;
export const SLOTS_PER_HOUR = 4;
export const HOURS_PER_DAY = 24;
export const SLOTS_PER_DAY = 24 * SLOTS_PER_HOUR;
export const MINUTES_PER_DAY = 24 * 60;
export const DEFAULT_DURATION_MINUTES = 60;

/** Canonical weekday keys, ordered naturally by the JS Date#getDay numbering. */
export const ALL_DAYS: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Week order follows the language: Saturday → Friday in Persian, Monday → Sunday in English. */
export const DAY_ORDER: Record<Lang, DayKey[]> = {
  fa: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'],
  en: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
};

/** JS getDay() (0 = Sunday) → canonical key. */
export const JS_DAY_TO_KEY: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export const COLOR_LIST: TaskColor[] = [
  { id: 'emerald', base: '#2FAE8B', soft: '#C9F1E4', deep: '#0A4D3C' },
  { id: 'mint', base: '#58C5AE', soft: '#D4F4EC', deep: '#0B4F46' },
  { id: 'sky', base: '#58A6E6', soft: '#D5EAFB', deep: '#0B3F6B' },
  { id: 'royal', base: '#5B74E8', soft: '#DCE1FC', deep: '#1E2D86' },
  { id: 'lavender', base: '#8E8DE8', soft: '#E6E4FB', deep: '#33318A' },
  { id: 'purple', base: '#9B6FE0', soft: '#EBDDFA', deep: '#442478' },
  { id: 'rose', base: '#DE6E8C', soft: '#FADDE5', deep: '#781F3C' },
  { id: 'pink', base: '#E486B7', soft: '#FBE0EE', deep: '#7A2455' },
  { id: 'coral', base: '#ED846C', soft: '#FCE2DB', deep: '#7E2B1C' },
  { id: 'orange', base: '#EF9B55', soft: '#FDE8D4', deep: '#7B3D0B' },
  { id: 'amber', base: '#EDB24C', soft: '#FBECD0', deep: '#6C4607' },
  { id: 'yellow', base: '#E8CD58', soft: '#F9F1CC', deep: '#5B4A05' },
  { id: 'lime', base: '#9BC85D', soft: '#E8F4D2', deep: '#3B5412' },
  { id: 'teal', base: '#39ADB4', soft: '#D0EFF1', deep: '#0C4A4F' },
  { id: 'slate', base: '#7D8CA7', soft: '#E0E5EE', deep: '#2C3A54' },
];

export const COLOR_MAP: Record<ColorId, TaskColor> = COLOR_LIST.reduce(
  (acc, color) => {
    acc[color.id] = color;
    return acc;
  },
  {} as Record<ColorId, TaskColor>,
);

export const COLOR_NAME_KEYS: Record<ColorId, TranslationKey> = {
  emerald: 'color.emerald',
  mint: 'color.mint',
  sky: 'color.sky',
  royal: 'color.royal',
  lavender: 'color.lavender',
  purple: 'color.purple',
  rose: 'color.rose',
  pink: 'color.pink',
  coral: 'color.coral',
  orange: 'color.orange',
  amber: 'color.amber',
  yellow: 'color.yellow',
  lime: 'color.lime',
  teal: 'color.teal',
  slate: 'color.slate',
};

export const THEME_OPTIONS: ThemeMode[] = ['light', 'dark', 'system'];

/** Six suggested durations (minutes) shown as quick chips in the task editor. */
export const DURATION_PRESETS = [30, 45, 60, 90, 120];
