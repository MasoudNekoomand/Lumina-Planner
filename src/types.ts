export type Lang = 'fa' | 'en';

export type ThemeMode = 'light' | 'dark' | 'system';

export type DayKey = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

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
}

/** The user-editable fields of a task. */
export type TaskDraft = Pick<
  Task,
  'title' | 'description' | 'category' | 'day' | 'start' | 'end' | 'color'
>;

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
  | { mode: 'create'; day: DayKey; start: number; end: number; color: ColorId }
  | { mode: 'edit'; taskId: string };

export interface ConfirmState {
  type: 'delete-task' | 'clear-week';
  taskId?: string;
}
