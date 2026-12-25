import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { PdfDocument } from './components/PdfDocument';
import { Planner } from './components/Planner';
import { ScopeDialog } from './components/ScopeDialog';
import { TaskModal } from './components/TaskModal';
import { Toasts } from './components/Toasts';
import { COLOR_LIST, MINUTES_PER_DAY, STORAGE_KEY } from './lib/constants';
import { createTranslator, localizeDigits } from './lib/i18n';
import { exportPlannerPdf } from './lib/pdf';
import {
  getGroupOccurrences,
  normalizeDayList,
  normalizeRecurringTasks,
  stripGroupInfo,
} from './lib/recurrence';
import { loadState, saveState } from './lib/storage';
import {
  describeConflict,
  findConflictForDays,
  getDayName,
  getDefaultDraft,
  getWeekDays,
  isValidTimeRange,
} from './lib/time';
import type {
  ConfirmState,
  DayKey,
  Lang,
  RepeatMode,
  Task,
  TaskDraft,
  TaskModalState,
  ThemeMode,
  ToastItem,
  ToastKind,
} from './types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function nextPaletteColor(taskCount: number) {
  return COLOR_LIST[taskCount % COLOR_LIST.length].id;
}

export default function App() {
  const [boot] = useState(() => loadState());
  const [tasks, setTasks] = useState<Task[]>(boot.tasks);
  const [lang, setLang] = useState<Lang>(boot.lang);
  const [themeMode, setThemeMode] = useState<ThemeMode>(boot.theme);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [taskModal, setTaskModal] = useState<TaskModalState | null>(null);
  const [scopeTaskId, setScopeTaskId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [exitingIds, setExitingIds] = useState<Set<string>>(() => new Set());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [exporting, setExporting] = useState(false);

  const toastTimers = useRef<Map<string, number>>(new Map());
  const exitTimers = useRef<number[]>([]);

  const t = useMemo(() => createTranslator(lang), [lang]);
  const resolvedTheme = themeMode === 'system' ? (systemDark ? 'dark' : 'light') : themeMode;
  const days = useMemo(() => getWeekDays(lang, now), [lang, now]);

  // ---- Live clock -------------------------------------------------------------------------
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  // ---- System theme tracking --------------------------------------------------------------
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = resolvedTheme === 'dark' ? '#0a0f1e' : '#f5f3fb';
  }, [resolvedTheme]);

  // ---- Language / document direction -------------------------------------------------------
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = lang === 'fa' ? 'لومینا | برنامه‌ریز هفتگی' : 'Lumina | Weekly Planner';
  }, [lang]);

  // ---- Persistence -------------------------------------------------------------------------
  useEffect(() => {
    saveState({ version: 1, lang, theme: themeMode, tasks });
  }, [tasks, lang, themeMode]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      const next = loadState();
      setTasks(next.tasks);
      setLang(next.lang);
      setThemeMode(next.theme);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(
    () => () => {
      toastTimers.current.forEach((timer) => window.clearTimeout(timer));
      exitTimers.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );

  // ---- Toasts ------------------------------------------------------------------------------
  const dismissToast = useCallback((id: string) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  /** Removes every visible toast, e.g. before a dialog opens so feedback never hides the dialog. */
  const clearToasts = useCallback(() => {
    toastTimers.current.forEach((timer) => window.clearTimeout(timer));
    toastTimers.current.clear();
    setToasts([]);
  }, []);

  const pushToast = useCallback(
    (toast: { kind: ToastKind; title?: string; message: string; detail?: string }) => {
      const id = createId();
      const item: ToastItem = { id, ...toast };
      // Keep at most two stacked toasts so the feedback never crowds the screen.
      setToasts((current) => [...current.slice(-1), item]);
      const duration = toast.kind === 'error' ? 7000 : 4200;
      const timer = window.setTimeout(() => {
        toastTimers.current.delete(id);
        setToasts((current) => current.filter((entry) => entry.id !== id));
      }, duration);
      toastTimers.current.set(id, timer);
    },
    [],
  );

  // ---- Task actions ------------------------------------------------------------------------
  const openCreateAt = useCallback(
    (day: DayKey, start: number) => {
      const end = Math.min(MINUTES_PER_DAY, start + 60);
      clearToasts();
      setConfirm(null);
      setScopeTaskId(null);
      setTaskModal({
        mode: 'create',
        day,
        start,
        end,
        color: nextPaletteColor(tasks.length),
        dayExplicit: true,
      });
    },
    [tasks.length, clearToasts],
  );

  const openNewTask = useCallback(() => {
    const draft = getDefaultDraft(new Date());
    clearToasts();
    setConfirm(null);
    setScopeTaskId(null);
    setTaskModal({
      mode: 'create',
      day: draft.day,
      start: draft.start,
      end: draft.end,
      color: nextPaletteColor(tasks.length),
    });
  }, [tasks.length, clearToasts]);

  /** Clicking a one-off task opens its editor directly; repeating tasks ask for the scope first. */
  const handleTaskClick = useCallback(
    (task: Task) => {
      clearToasts();
      setConfirm(null);
      if (task.groupId) {
        setScopeTaskId(task.id);
        return;
      }
      setScopeTaskId(null);
      setTaskModal({ mode: 'edit', taskId: task.id });
    },
    [clearToasts],
  );

  const closeTaskModal = useCallback(() => {
    setTaskModal(null);
    setConfirm(null);
  }, []);

  // ---- Repeating-task scope dialog actions --------------------------------------------------
  const closeScope = useCallback(() => {
    setScopeTaskId(null);
  }, []);

  const scopeEditOccurrence = useCallback(
    (taskId: string) => {
      setScopeTaskId(null);
      clearToasts();
      setTaskModal({ mode: 'edit-occurrence', taskId });
    },
    [clearToasts],
  );

  const scopeEditSeries = useCallback(
    (taskId: string) => {
      setScopeTaskId(null);
      clearToasts();
      setTaskModal({ mode: 'edit-series', taskId });
    },
    [clearToasts],
  );

  const scopeDeleteOccurrence = useCallback((taskId: string) => {
    setConfirm({ type: 'delete-occurrence', taskId });
  }, []);

  const scopeDeleteSeries = useCallback((taskId: string) => {
    setConfirm({ type: 'delete-series', taskId });
  }, []);

  const saveTask = useCallback(
    (draft: TaskDraft): boolean => {
      if (!taskModal) return false;
      if (!isValidTimeRange(draft.start, draft.end)) return false;

      const modal = taskModal;
      const editingTask =
        modal.mode === 'create' ? undefined : tasks.find((task) => task.id === modal.taskId);
      if (modal.mode !== 'create' && !editingTask) {
        setTaskModal(null);
        return false;
      }

      const normalizedDays = normalizeDayList(draft.days.length > 0 ? draft.days : [draft.day]);
      if (normalizedDays.length === 0) return false;
      // "Does not repeat" always produces exactly one occurrence, on the primary day.
      const repeat: RepeatMode = modal.mode === 'edit-occurrence' ? 'none' : draft.repeat;
      const effectiveDays =
        modal.mode === 'edit-occurrence' || repeat === 'none'
          ? [normalizedDays.includes(draft.day) ? draft.day : normalizedDays[0]]
          : normalizedDays;

      // Tasks replaced by this save never conflict with the candidate.
      const groupTasks = editingTask
        ? editingTask.groupId
          ? tasks.filter((task) => task.groupId === editingTask.groupId)
          : [editingTask]
        : [];
      const ignoreIds =
        modal.mode === 'edit-occurrence'
          ? editingTask
            ? [editingTask.id]
            : []
          : groupTasks.map((task) => task.id);

      const conflict = findConflictForDays(
        tasks,
        effectiveDays,
        draft.start,
        draft.end,
        ignoreIds,
      );
      if (conflict) {
        const description = describeConflict(conflict, lang);
        pushToast({
          kind: 'error',
          title: t('conflict.title'),
          message: t('conflict.message'),
          detail: t('conflict.dayDetail', {
            day: getDayName(conflict.day, lang),
            detail: description.detail,
          }),
        });
        return false;
      }

      const timestamp = new Date().toISOString();
      const base = {
        title: draft.title.trim().slice(0, 80),
        description: draft.description.trim().slice(0, 400),
        category: draft.category.trim().slice(0, 40),
        start: draft.start,
        end: draft.end,
        color: draft.color,
      };

      if (modal.mode === 'create') {
        const recurring = repeat !== 'none' || effectiveDays.length > 1;
        let created: Task[];
        if (recurring) {
          const groupId = createId();
          const weekdays = normalizeDayList(effectiveDays);
          const nextRepeat: RepeatMode = repeat === 'none' ? 'custom' : repeat;
          created = effectiveDays.map((day) => ({
            id: createId(),
            ...base,
            day,
            groupId,
            repeat: nextRepeat,
            weekdays,
            createdAt: timestamp,
            updatedAt: timestamp,
          }));
        } else {
          created = [
            {
              id: createId(),
              ...base,
              day: effectiveDays[0],
              createdAt: timestamp,
              updatedAt: timestamp,
            },
          ];
        }
        setTasks((current) => [...current, ...created]);
        pushToast({
          kind: 'success',
          message:
            created.length > 1
              ? t('toast.createdSeries', { count: localizeDigits(created.length, lang) })
              : t('toast.created'),
        });
        setTaskModal(null);
        setScopeTaskId(null);
        return true;
      }

      const target = editingTask as Task;

      if (modal.mode === 'edit-occurrence') {
        // Editing one occurrence detaches it from the repeating task.
        const day = effectiveDays[0];
        setTasks((current) =>
          normalizeRecurringTasks(
            current.map((task) =>
              task.id === target.id
                ? { ...stripGroupInfo(task), ...base, day, updatedAt: timestamp }
                : task,
            ),
          ),
        );
        pushToast({ kind: 'success', message: t('toast.updated') });
        setTaskModal(null);
        setScopeTaskId(null);
        return true;
      }

      // 'edit' and 'edit-series': update the single task or every occurrence atomically.
      const recurring = repeat !== 'none' || effectiveDays.length > 1;
      const replacedIds = new Set(groupTasks.map((task) => task.id));
      const remaining = tasks.filter((task) => !replacedIds.has(task.id));
      const previousByDay = new Map(groupTasks.map((task) => [task.day, task]));

      let nextTasks: Task[];
      if (recurring) {
        const groupId = target.groupId ?? createId();
        const weekdays = normalizeDayList(effectiveDays);
        const nextRepeat: RepeatMode = repeat === 'none' ? 'custom' : repeat;
        const occurrences: Task[] = effectiveDays.map((day) => {
          const previous = previousByDay.get(day);
          return {
            id: previous?.id ?? createId(),
            ...base,
            day,
            groupId,
            repeat: nextRepeat,
            weekdays,
            createdAt: previous?.createdAt ?? timestamp,
            updatedAt: timestamp,
          };
        });
        nextTasks = normalizeRecurringTasks([...remaining, ...occurrences]);
        pushToast({
          kind: 'success',
          message: t('toast.updatedSeries', { count: localizeDigits(occurrences.length, lang) }),
        });
      } else {
        const day = effectiveDays[0];
        const previous = previousByDay.get(day) ?? groupTasks[0];
        const single: Task = {
          id: previous?.id ?? createId(),
          ...base,
          day,
          createdAt: previous?.createdAt ?? timestamp,
          updatedAt: timestamp,
        };
        nextTasks = normalizeRecurringTasks([...remaining, single]);
        pushToast({ kind: 'success', message: t('toast.updated') });
      }

      setTasks(nextTasks);
      setTaskModal(null);
      setScopeTaskId(null);
      return true;
    },
    [taskModal, tasks, lang, pushToast, t],
  );

  const requestDeleteTask = useCallback(() => {
    if (!taskModal || taskModal.mode === 'create') return;
    const type =
      taskModal.mode === 'edit-series'
        ? 'delete-series'
        : taskModal.mode === 'edit-occurrence'
          ? 'delete-occurrence'
          : 'delete-task';
    setConfirm({ type, taskId: taskModal.taskId });
  }, [taskModal]);

  const requestClearWeek = useCallback(() => {
    if (tasks.length === 0) return;
    setConfirm({ type: 'clear-week' });
  }, [tasks.length]);

  const confirmTask = confirm?.taskId
    ? tasks.find((task) => task.id === confirm.taskId)
    : undefined;

  const confirmOccurrences = useMemo(() => {
    if (confirm?.type !== 'delete-series' || !confirmTask?.groupId) return [];
    return tasks.filter((task) => task.groupId === confirmTask.groupId);
  }, [confirm, confirmTask, tasks]);

  const handleConfirm = useCallback(() => {
    if (!confirm) return;

    if (confirm.type === 'delete-task' && confirm.taskId) {
      const id = confirm.taskId;
      setConfirm(null);
      setTaskModal(null);
      setScopeTaskId(null);
      setExitingIds((current) => new Set(current).add(id));
      pushToast({ kind: 'success', message: t('toast.deleted') });
      const timer = window.setTimeout(() => {
        setTasks((current) => current.filter((task) => task.id !== id));
        setExitingIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
      }, 190);
      exitTimers.current.push(timer);
      return;
    }

    if (
      (confirm.type === 'delete-occurrence' || confirm.type === 'delete-series') &&
      confirm.taskId
    ) {
      const anchor = tasks.find((task) => task.id === confirm.taskId);
      if (!anchor) {
        setConfirm(null);
        setScopeTaskId(null);
        return;
      }
      const ids =
        confirm.type === 'delete-series'
          ? anchor.groupId
            ? tasks.filter((task) => task.groupId === anchor.groupId).map((task) => task.id)
            : [anchor.id]
          : [anchor.id];
      const idSet = new Set(ids);
      const isSeries = confirm.type === 'delete-series';
      setConfirm(null);
      setScopeTaskId(null);
      setTaskModal(null);
      setExitingIds((current) => new Set([...current, ...ids]));
      pushToast({
        kind: 'success',
        message: isSeries ? t('toast.deletedSeries') : t('toast.deleted'),
      });
      const timer = window.setTimeout(() => {
        setTasks((current) =>
          normalizeRecurringTasks(current.filter((task) => !idSet.has(task.id))),
        );
        setExitingIds((current) => {
          const next = new Set(current);
          ids.forEach((id) => next.delete(id));
          return next;
        });
      }, 190);
      exitTimers.current.push(timer);
      return;
    }

    if (confirm.type === 'clear-week') {
      setConfirm(null);
      setTaskModal(null);
      setScopeTaskId(null);
      setTasks([]);
      setExitingIds(new Set());
      pushToast({ kind: 'success', message: t('toast.cleared') });
    }
  }, [confirm, tasks, pushToast, t]);

  // ---- PDF export ---------------------------------------------------------------------------
  const handleExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // Give the browser one frame to paint the busy state before the heavy capture starts.
      await new Promise<void>((resolve) => window.setTimeout(resolve, 80));
      await exportPlannerPdf(lang);
      pushToast({ kind: 'success', title: t('export.button'), message: t('export.success') });
    } catch (error) {
      console.error('PDF export failed', error);
      pushToast({ kind: 'error', message: t('export.error') });
    } finally {
      setExporting(false);
    }
  }, [exporting, lang, pushToast, t]);

  // ---- Derived modal props ------------------------------------------------------------------
  const editingTask =
    taskModal && taskModal.mode !== 'create'
      ? tasks.find((task) => task.id === taskModal.taskId)
      : undefined;

  const modalInitial: TaskDraft | null = (() => {
    if (!taskModal) return null;
    if (taskModal.mode === 'create') {
      return {
        title: '',
        description: '',
        category: '',
        day: taskModal.day,
        days: [taskModal.day],
        repeat: 'none',
        start: taskModal.start,
        end: taskModal.end,
        color: taskModal.color,
      };
    }
    if (!editingTask) return null;
    if (taskModal.mode === 'edit-occurrence') {
      return {
        title: editingTask.title,
        description: editingTask.description,
        category: editingTask.category,
        day: editingTask.day,
        days: [editingTask.day],
        repeat: 'none',
        start: editingTask.start,
        end: editingTask.end,
        color: editingTask.color,
      };
    }
    const groupOccurrences = editingTask.groupId
      ? tasks.filter((task) => task.groupId === editingTask.groupId)
      : [editingTask];
    const storedDays =
      editingTask.weekdays && editingTask.weekdays.length > 0
        ? editingTask.weekdays
        : groupOccurrences.map((task) => task.day);
    const selectedDays = normalizeDayList([editingTask.day, ...storedDays]);
    const repeat: RepeatMode =
      editingTask.repeat && editingTask.repeat !== 'none'
        ? editingTask.repeat
        : selectedDays.length > 1
          ? 'custom'
          : 'none';
    return {
      title: editingTask.title,
      description: editingTask.description,
      category: editingTask.category,
      day: editingTask.day,
      days: selectedDays,
      repeat,
      start: editingTask.start,
      end: editingTask.end,
      color: editingTask.color,
    };
  })();

  const modalOccurrenceCount =
    editingTask?.groupId
      ? tasks.filter((task) => task.groupId === editingTask.groupId).length
      : 1;

  const scopeTask = scopeTaskId
    ? tasks.find((task) => task.id === scopeTaskId)
    : undefined;
  const scopeOccurrences = useMemo(
    () =>
      scopeTask?.groupId
        ? getGroupOccurrences(tasks, scopeTask.groupId, lang)
        : [],
    [scopeTask, tasks, lang],
  );

  return (
    <div className="app" id="top">
      <div className="backdrop" aria-hidden="true">
        <span className="blob blob--1" />
        <span className="blob blob--2" />
        <span className="blob blob--3" />
        <span className="blob blob--4" />
        <span className="grain" />
      </div>

      <div className="app-container">
        <Header
          t={t}
          lang={lang}
          themeMode={themeMode}
          exporting={exporting}
          onLangChange={setLang}
          onThemeChange={setThemeMode}
          onExport={handleExport}
        />

        <main className="app-main">
          <Hero t={t} lang={lang} tasks={tasks} days={days} />
          <Planner
            t={t}
            lang={lang}
            days={days}
            tasks={tasks}
            exitingIds={exitingIds}
            now={now}
            onSlotClick={openCreateAt}
            onTaskClick={handleTaskClick}
            onNewTask={openNewTask}
            onClearRequest={requestClearWeek}
          />
        </main>

        <footer className="app-footer">
          <span className="footer-privacy">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>{t('footer.privacy')}</span>
          </span>
          <span className="footer-note">{t('footer.note')}</span>
          <span className="footer-credit">
            <span>{t('footer.ideaBy')}</span>
            <a
              className="footer-credit-link"
              href="https://masoudnekoomand.ir"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('footer.siteLabel')}
            >
              {t('footer.author')}
            </a>
          </span>
        </footer>
      </div>

      {taskModal && modalInitial && (
        <TaskModal
          key={taskModal.mode === 'create' ? `new-${taskModal.day}-${taskModal.start}` : taskModal.taskId}
          t={t}
          lang={lang}
          mode={taskModal.mode}
          initial={modalInitial}
          dayExplicit={taskModal.mode === 'create' ? taskModal.dayExplicit : undefined}
          task={editingTask}
          occurrenceCount={modalOccurrenceCount}
          tasks={tasks}
          onClose={closeTaskModal}
          onSave={saveTask}
          onRequestDelete={requestDeleteTask}
          onInvalid={(message) => pushToast({ kind: 'error', message })}
        />
      )}

      {scopeTask && scopeTask.groupId && scopeOccurrences.length > 1 && (
        <ScopeDialog
          t={t}
          lang={lang}
          task={scopeTask}
          occurrences={scopeOccurrences}
          onEditOccurrence={() => scopeEditOccurrence(scopeTask.id)}
          onEditSeries={() => scopeEditSeries(scopeTask.id)}
          onDeleteOccurrence={() => scopeDeleteOccurrence(scopeTask.id)}
          onDeleteSeries={() => scopeDeleteSeries(scopeTask.id)}
          onClose={closeScope}
        />
      )}

      {confirm && (confirm.type === 'clear-week' || confirmTask) && (
        <ConfirmDialog
          t={t}
          lang={lang}
          type={confirm.type}
          task={confirmTask}
          occurrences={confirmOccurrences}
          taskCount={tasks.length}
          onCancel={() => setConfirm(null)}
          onConfirm={handleConfirm}
        />
      )}

      <Toasts toasts={toasts} t={t} onDismiss={dismissToast} />

      {/* Off-screen print layout captured by the PDF exporter. */}
      <div className="pdf-host" aria-hidden="true">
        <div id="pdf-document">
          <PdfDocument tasks={tasks} lang={lang} days={days} generatedAt={now} />
        </div>
      </div>
    </div>
  );
}
