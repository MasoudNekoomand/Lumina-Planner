import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { PdfDocument } from './components/PdfDocument';
import { Planner } from './components/Planner';
import { TaskModal } from './components/TaskModal';
import { Toasts } from './components/Toasts';
import { COLOR_LIST, MINUTES_PER_DAY, STORAGE_KEY } from './lib/constants';
import { createTranslator } from './lib/i18n';
import { exportPlannerPdf } from './lib/pdf';
import { loadState, saveState } from './lib/storage';
import {
  describeConflict,
  findConflict,
  getDefaultDraft,
  getWeekDays,
  isValidTimeRange,
} from './lib/time';
import type {
  ConfirmState,
  DayKey,
  Lang,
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
      setTaskModal({
        mode: 'create',
        day,
        start,
        end,
        color: nextPaletteColor(tasks.length),
      });
    },
    [tasks.length, clearToasts],
  );

  const openNewTask = useCallback(() => {
    const draft = getDefaultDraft(new Date());
    clearToasts();
    setConfirm(null);
    setTaskModal({
      mode: 'create',
      day: draft.day,
      start: draft.start,
      end: draft.end,
      color: nextPaletteColor(tasks.length),
    });
  }, [tasks.length, clearToasts]);

  const openEditTask = useCallback(
    (task: Task) => {
      clearToasts();
      setConfirm(null);
      setTaskModal({ mode: 'edit', taskId: task.id });
    },
    [clearToasts],
  );

  const closeTaskModal = useCallback(() => {
    setTaskModal(null);
    setConfirm(null);
  }, []);

  const saveTask = useCallback(
    (draft: TaskDraft): boolean => {
      if (!taskModal) return false;
      if (!isValidTimeRange(draft.start, draft.end)) return false;

      const editingId = taskModal.mode === 'edit' ? taskModal.taskId : undefined;
      const conflict = findConflict(tasks, draft, editingId);
      if (conflict) {
        const description = describeConflict(conflict, lang);
        pushToast({
          kind: 'error',
          title: t('conflict.title'),
          message: t('conflict.message'),
          detail: `${t('conflict.with')}: ${description.detail}`,
        });
        return false;
      }

      const timestamp = new Date().toISOString();
      const clean: TaskDraft = {
        title: draft.title.trim().slice(0, 80),
        description: draft.description.trim().slice(0, 400),
        category: draft.category.trim().slice(0, 40),
        day: draft.day,
        start: draft.start,
        end: draft.end,
        color: draft.color,
      };

      if (editingId) {
        const existing = tasks.find((task) => task.id === editingId);
        if (!existing) {
          setTaskModal(null);
          return false;
        }
        setTasks((current) =>
          current.map((task) =>
            task.id === editingId
              ? { ...task, ...clean, updatedAt: timestamp }
              : task,
          ),
        );
        pushToast({ kind: 'success', message: t('toast.updated') });
      } else {
        const created: Task = {
          id: createId(),
          ...clean,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        setTasks((current) => [...current, created]);
        pushToast({ kind: 'success', message: t('toast.created') });
      }

      setTaskModal(null);
      return true;
    },
    [taskModal, tasks, lang, pushToast, t],
  );

  const requestDeleteTask = useCallback(() => {
    if (taskModal?.mode !== 'edit') return;
    setConfirm({ type: 'delete-task', taskId: taskModal.taskId });
  }, [taskModal]);

  const requestClearWeek = useCallback(() => {
    if (tasks.length === 0) return;
    setConfirm({ type: 'clear-week' });
  }, [tasks.length]);

  const confirmTask = confirm?.type === 'delete-task'
    ? tasks.find((task) => task.id === confirm.taskId)
    : undefined;

  const handleConfirm = useCallback(() => {
    if (!confirm) return;

    if (confirm.type === 'delete-task' && confirm.taskId) {
      const id = confirm.taskId;
      setConfirm(null);
      setTaskModal(null);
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

    if (confirm.type === 'clear-week') {
      setConfirm(null);
      setTaskModal(null);
      setTasks([]);
      setExitingIds(new Set());
      pushToast({ kind: 'success', message: t('toast.cleared') });
    }
  }, [confirm, pushToast, t]);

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
  const editingTask = taskModal?.mode === 'edit'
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
        start: taskModal.start,
        end: taskModal.end,
        color: taskModal.color,
      };
    }
    if (!editingTask) return null;
    return {
      title: editingTask.title,
      description: editingTask.description,
      category: editingTask.category,
      day: editingTask.day,
      start: editingTask.start,
      end: editingTask.end,
      color: editingTask.color,
    };
  })();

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
            onTaskClick={openEditTask}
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
        </footer>
      </div>

      {taskModal && modalInitial && (
        <TaskModal
          key={taskModal.mode === 'edit' ? taskModal.taskId : `new-${taskModal.day}-${taskModal.start}`}
          t={t}
          lang={lang}
          initial={modalInitial}
          task={editingTask}
          isEditing={taskModal.mode === 'edit'}
          tasks={tasks}
          onClose={closeTaskModal}
          onSave={saveTask}
          onRequestDelete={requestDeleteTask}
          onInvalid={(message) => pushToast({ kind: 'error', message })}
        />
      )}

      {confirm && (confirm.type === 'clear-week' || confirmTask) && (
        <ConfirmDialog
          t={t}
          lang={lang}
          type={confirm.type}
          task={confirmTask}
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
