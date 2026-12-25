export type Lang = 'fa' | 'en';

export type ThemeMode = 'light' | 'dark' | 'system';

export type DayKey = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

/** How a repeating task is distributed across the week. */
export type RepeatMode = 'none' | 'daily' | 'weekdays' | 'weekends' | 'custom';

export type ColorId =
  | 'emerald'
  | 'mint'
  | 'sky'
  | 'royal'
  | 'lavender'
  | 'purple'
  | 'rose'
  | 'pink'
  | 'coral'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'teal'
  | 'slate';

export interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  day: DayKey;
  /** Minutes from midnight, always a multiple of 15. */
  start: number;
  /** Minutes from midnight, always a multiple of 15. 1440 means 24:00. */
  end: number;
  color: ColorId;
  createdAt: string;
  updatedAt: string;
  /**
   * Shared identifier linking every occurrence of a repeating task.
   * Absent on one-off tasks (and therefore on all data saved by older versions).
   */
  groupId?: string;
  /** Repeat rule shared by every occurrence in the group. Absent on one-off tasks. */
  repeat?: RepeatMode;
  /** Canonical weekdays covered by the repeating task (resolved at save time). */
  weekdays?: DayKey[];
}

/** The user-editable fields of a task, as produced by the task modal. */
export interface TaskDraft {
  title: string;
  description: string;
  category: string;
  /** Primary day — the clicked day for new tasks, the task's own day when editing. */
  day: DayKey;
  /** Every day this task should be scheduled on (at least one). */
  days: DayKey[];
  repeat: RepeatMode;
  start: number;
  end: number;
  color: ColorId;
}

export interface TaskColor {
  id: ColorId;
  base: string;
  soft: string;
  deep: string;
}

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title?: string;
  message: string;
  detail?: string;
}

export type TaskModalState =
  | {
      mode: 'create';
      day: DayKey;
      start: number;
      end: number;
      color: ColorId;
      /** True when the user picked this day by clicking a timetable slot. */
      dayExplicit?: boolean;
    }
  | { mode: 'edit'; taskId: string }
  | { mode: 'edit-occurrence'; taskId: string }
  | { mode: 'edit-series'; taskId: string };

export interface ConfirmState {
  type: 'delete-task' | 'delete-occurrence' | 'delete-series' | 'clear-week';
  taskId?: string;
}
