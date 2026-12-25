import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  LocateFixed,
  Pencil,
  Plus,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { COLOR_MAP, HOURS_PER_DAY, SLOTS_PER_DAY, SLOT_MINUTES } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import {
  clamp,
  formatDuration,
  formatNumber,
  formatTime,
  formatTimeRange,
  getNowMinutes,
  sortTasksByTime,
  type DayInfo,
} from '../lib/time';
import type { DayKey, Lang, Task } from '../types';
import { TaskBlock } from './TaskBlock';

interface PlannerProps {
  t: Translator;
  lang: Lang;
  days: DayInfo[];
  tasks: Task[];
  exitingIds: Set<string>;
  now: Date;
  onSlotClick: (day: DayKey, startMinutes: number) => void;
  onTaskClick: (task: Task) => void;
  onNewTask: () => void;
  onClearRequest: () => void;
}

interface HoverState {
  task: Task;
  rect: DOMRect;
}

const TOOLTIP_WIDTH = 304;
const TOOLTIP_GAP = 10;
const HOURS = Array.from({ length: HOURS_PER_DAY }, (_, hour) => hour);

export function Planner({
  t,
  lang,
  days,
  tasks,
  exitingIds,
  now,
  onSlotClick,
  onTaskClick,
  onNewTask,
  onClearRequest,
}: PlannerProps) {
  const isRtl = lang === 'fa';
  const scrollerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Partial<Record<DayKey, HTMLDivElement | null>>>({});
  const centerTimeRef = useRef(12 * 60);
  const didInitScrollRef = useRef(false);
  const nowRef = useRef(now);
  nowRef.current = now;

  const [hoverSlot, setHoverSlot] = useState<{ day: DayKey; slot: number } | null>(null);
  const [hoverTask, setHoverTask] = useState<HoverState | null>(null);
  const [pulseDay, setPulseDay] = useState<DayKey | null>(null);
  const pulseTimer = useRef<number | null>(null);

  const currentDay = days.find((day) => day.isToday)?.key ?? null;
  const nowMinutes = getNowMinutes(now);
  const nowLabel = formatTime(Math.floor(nowMinutes), lang);

  const tasksByDay = useMemo(() => {
    const grouped = new Map<DayKey, Task[]>();
    for (const task of tasks) {
      const bucket = grouped.get(task.day);
      if (bucket) bucket.push(task);
      else grouped.set(task.day, [task]);
    }
    for (const [day, bucket] of grouped) grouped.set(day, sortTasksByTime(bucket));
    return grouped;
  }, [tasks]);

  useEffect(
    () => () => {
      if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
    },
    [],
  );

  // Dismiss the floating task details whenever the schedule or language changes.
  useEffect(() => {
    setHoverTask(null);
  }, [tasks, lang]);

  /** Layout metrics of the horizontally scrollable timetable (day labels are sticky at inline-start). */
  const getScrollMetrics = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return null;
    const track = scroller.querySelector<HTMLElement>('.day-track');
    const trackWidth = track?.getBoundingClientRect().width ?? 0;
    const viewport = scroller.clientWidth;
    if (!trackWidth || !viewport) return null;
    const labelWidth = Math.max(0, scroller.scrollWidth - trackWidth);
    const usable = Math.max(1, viewport - labelWidth);
    const maxOffset = Math.max(0, scroller.scrollWidth - viewport);
    return { scroller, trackWidth, viewport, usable, maxOffset };
  }, []);

  const readCenterFromScroll = useCallback(() => {
    const metrics = getScrollMetrics();
    if (!metrics) return centerTimeRef.current;
    const { scroller, trackWidth, usable } = metrics;
    const offset = Math.abs(scroller.scrollLeft);
    return clamp(((offset + usable / 2) / trackWidth) * 24 * 60, 0, 24 * 60);
  }, [getScrollMetrics]);

  /** Scrolls so that `minutes` sits at `anchor` (0–1) of the visible timeline area from the inline start. */
  const scrollToMinutes = useCallback(
    (minutes: number, behavior: ScrollBehavior = 'smooth', anchor = 0.5) => {
      const metrics = getScrollMetrics();
      if (!metrics) return;
      const { scroller, trackWidth, usable, maxOffset } = metrics;
      const targetOffset =
        (clamp(minutes, 0, 24 * 60) / (24 * 60)) * trackWidth - anchor * usable;
      const offset = clamp(targetOffset, 0, maxOffset);
      scroller.scrollTo({ left: isRtl ? -offset : offset, behavior });
      if (behavior === 'auto') {
        centerTimeRef.current = clamp(
          minutes + (0.5 - anchor) * (usable / trackWidth) * 24 * 60,
          0,
          24 * 60,
        );
      }
    },
    [getScrollMetrics, isRtl],
  );

  // First visit: bring the current time into view. On language change: preserve the visible time.
  useLayoutEffect(() => {
    if (!didInitScrollRef.current) {
      didInitScrollRef.current = true;
      scrollToMinutes(getNowMinutes(nowRef.current), 'auto', 0.34);
    } else {
      scrollToMinutes(centerTimeRef.current, 'auto', 0.5);
    }
    centerTimeRef.current = readCenterFromScroll();
  }, [lang, scrollToMinutes, readCenterFromScroll]);

  const handleScroll = useCallback(() => {
    centerTimeRef.current = readCenterFromScroll();
    setHoverTask((current) => (current ? null : current));
    setHoverSlot((current) => (current ? null : current));
  }, [readCenterFromScroll]);

  const ensureRowVisible = (day: DayKey) => {
    const row = rowRefs.current[day];
    if (!row) return;
    const rect = row.getBoundingClientRect();
    const topSafe = 28;
    const bottomSafe = window.innerHeight - 28;
    if (rect.top < topSafe || rect.bottom > bottomSafe) {
      const targetTop = Math.max(28, window.innerHeight * 0.28);
      window.scrollBy({ top: rect.top - targetTop, behavior: 'smooth' });
    }
  };

  const pulseTodayRow = (day: DayKey | null) => {
    if (!day) return;
    if (pulseTimer.current) window.clearTimeout(pulseTimer.current);
    setPulseDay(null);
    window.requestAnimationFrame(() => setPulseDay(day));
    pulseTimer.current = window.setTimeout(() => setPulseDay(null), 1600);
  };

  const handleGoToday = () => {
    scrollToMinutes(getNowMinutes(nowRef.current), 'smooth', 0.5);
    if (currentDay) {
      ensureRowVisible(currentDay);
      pulseTodayRow(currentDay);
    }
  };

  const handleGoStart = () => {
    scrollToMinutes(0, 'smooth', 0);
  };

  const slotFromPointer = (event: ReactMouseEvent<HTMLDivElement>): number => {
    const rect = event.currentTarget.getBoundingClientRect();
    const fromInlineStart = isRtl ? rect.right - event.clientX : event.clientX - rect.left;
    return clamp(Math.floor(fromInlineStart / (rect.width / SLOTS_PER_DAY)), 0, SLOTS_PER_DAY - 1);
  };

  const handleTrackClick = (day: DayKey, event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const slot = slotFromPointer(event);
    onSlotClick(day, slot * SLOT_MINUTES);
  };

  const handleTrackMouseMove = (day: DayKey, event: ReactMouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.task-block')) {
      setHoverSlot((current) => (current ? null : current));
      return;
    }
    const slot = slotFromPointer(event);
    setHoverSlot((current) =>
      current && current.day === day && current.slot === slot ? current : { day, slot },
    );
  };

  const handleTaskHoverStart = (task: Task, element: HTMLElement) => {
    setHoverTask({ task, rect: element.getBoundingClientRect() });
  };

  const hoverCard = (() => {
    if (!hoverTask) return null;
    const { task, rect } = hoverTask;
    const color = COLOR_MAP[task.color];
    const viewportWidth = window.innerWidth;
    const width = Math.min(TOOLTIP_WIDTH, viewportWidth - 24);
    const left = clamp(
      rect.left + rect.width / 2 - width / 2,
      12,
      Math.max(12, viewportWidth - width - 12),
    );
    const above = rect.top > 200;
    const top = above ? rect.top - TOOLTIP_GAP : rect.bottom + TOOLTIP_GAP;
    const range = formatTimeRange(task.start, task.end, lang);
    const repeatCount = task.groupId
      ? tasks.filter((entry) => entry.groupId === task.groupId).length
      : 0;
    const style = {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      ['--tip-color' as string]: color.base,
    } as CSSProperties;

    return createPortal(
      <div
        className={`task-tooltip ${above ? 'is-above' : 'is-below'}`}
        style={style}
        role="tooltip"
      >
        <div className="tooltip-head">
          <span className="tooltip-dot" aria-hidden="true" />
          <h3>{task.title}</h3>
        </div>
        {task.category && <span className="tooltip-category">{task.category}</span>}
        <div className="tooltip-meta">
          <Clock3 size={13} aria-hidden="true" />
          <span>{range}</span>
          <span className="tooltip-sep" aria-hidden="true">
            ·
          </span>
          <span>
            {t('task.duration')}: {formatDuration(task.end - task.start, lang)}
          </span>
        </div>
        <p className={`tooltip-desc ${task.description ? '' : 'is-empty'}`}>
          {task.description || t('task.noDescription')}
        </p>
        <div className={`tooltip-foot ${repeatCount > 1 ? 'is-repeating' : ''}`}>
          {repeatCount > 1 ? (
            <Repeat2 size={12} aria-hidden="true" />
          ) : (
            <Pencil size={12} aria-hidden="true" />
          )}
          <span>
            {repeatCount > 1
              ? t('task.repeats', { count: formatNumber(repeatCount, lang) })
              : t('task.editHint')}
          </span>
        </div>
      </div>,
      document.body,
    );
  })();

  return (
    <section className="planner-panel glass" aria-labelledby="planner-title">
      <div className="panel-head">
        <div className="panel-heading">
          <span className="panel-icon" aria-hidden="true">
            <CalendarDays size={20} strokeWidth={2} />
          </span>
          <div className="panel-heading-copy">
            <h2 id="planner-title">{t('panel.title')}</h2>
            <p>{t('panel.hint')}</p>
          </div>
        </div>

        <div className="panel-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={onNewTask}>
            <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>{t('panel.newTask')}</span>
          </button>
          <button
            type="button"
            className="btn btn-glass btn-sm has-tip"
            onClick={handleGoToday}
            aria-label={t('panel.todayTip')}
            data-tip={t('panel.todayTip')}
          >
            <LocateFixed size={16} aria-hidden="true" />
            <span className="btn-label">{t('panel.today')}</span>
          </button>
          <button
            type="button"
            className="btn btn-glass btn-sm has-tip"
            onClick={handleGoStart}
            aria-label={t('panel.startTip')}
            data-tip={t('panel.startTip')}
          >
            {isRtl ? (
              <ArrowRight size={16} aria-hidden="true" />
            ) : (
              <ArrowLeft size={16} aria-hidden="true" />
            )}
            <span className="btn-label">{t('panel.start')}</span>
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm has-tip"
            onClick={onClearRequest}
            disabled={tasks.length === 0}
            aria-label={t('panel.clearTip')}
            data-tip={t('panel.clearTip')}
          >
            <Trash2 size={16} aria-hidden="true" />
            <span className="btn-label">{t('panel.clear')}</span>
          </button>
        </div>
      </div>

      {tasks.length === 0 && (
        <div className="empty-banner">
          <span className="empty-illustration" aria-hidden="true">
            <Sparkles size={20} />
          </span>
          <div className="empty-copy">
            <strong>{t('empty.title')}</strong>
            <span>{t('empty.body')}</span>
          </div>
          <button type="button" className="btn btn-primary btn-sm empty-cta" onClick={onNewTask}>
            <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>{t('empty.cta')}</span>
          </button>
        </div>
      )}

      <div
        ref={scrollerRef}
        className="timetable-scroll"
        onScroll={handleScroll}
        role="region"
        aria-label={t('panel.gridLabel')}
        tabIndex={0}
      >
        <div className="timetable">
          <div className="time-header">
            <div className="corner">{t('panel.timeColumn')}</div>
            <div className="hours" aria-hidden="true">
              {HOURS.map((hour) => (
                <div className="hour-cell" key={hour}>
                  {formatTime(hour * 60, lang)}
                </div>
              ))}
            </div>
          </div>

          <div className="days">
            {days.map((day) => {
              const dayTasks = tasksByDay.get(day.key) ?? [];
              return (
                <div
                  key={day.key}
                  ref={(element) => {
                    rowRefs.current[day.key] = element;
                  }}
                  className={[
                    'day-row',
                    day.isToday ? 'is-today' : '',
                    pulseDay === day.key ? 'is-pulsing' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <div className="day-label">
                    <span className="day-name">{day.name}</span>
                    <span className="day-meta">
                      <span className="day-date">{day.dateLabel}</span>
                      {day.isToday && (
                        <span className="today-pill">
                          <span className="today-dot" aria-hidden="true" />
                          {t('panel.todayBadge')}
                        </span>
                      )}
                    </span>
                  </div>

                  <div
                    className="day-track"
                    onClick={(event) => handleTrackClick(day.key, event)}
                    onMouseMove={(event) => handleTrackMouseMove(day.key, event)}
                    onMouseLeave={() => setHoverSlot(null)}
                  >
                    {dayTasks.map((task) => (
                      <TaskBlock
                        key={task.id}
                        task={task}
                        lang={lang}
                        t={t}
                        exiting={exitingIds.has(task.id)}
                        onSelect={(selected) => onTaskClick(selected)}
                        onHoverStart={handleTaskHoverStart}
                        onHoverEnd={() => setHoverTask(null)}
                      />
                    ))}

                    {hoverSlot?.day === day.key && (
                      <span
                        className="slot-ghost"
                        style={{
                          insetInlineStart: `calc(${(hoverSlot.slot / SLOTS_PER_DAY) * 100}% + 2px)`,
                          width: `calc(${100 / SLOTS_PER_DAY}% - 4px)`,
                        }}
                        aria-hidden="true"
                      >
                        <Plus size={12} strokeWidth={2.6} />
                      </span>
                    )}

                    {day.isToday && (
                      <div
                        className="now-indicator"
                        style={{ ['--now-pos' as string]: `${(nowMinutes / (24 * 60)) * 100}%` }}
                        aria-hidden="true"
                      >
                        <span className="now-pill">
                          <span className="now-pill-dot" />
                          {nowLabel}
                        </span>
                        <span className="now-line" />
                        <span className="now-dot" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="panel-foot">
        <span className="foot-note">
          <ShieldCheck size={15} aria-hidden="true" />
          <span>{t('panel.precision')}</span>
        </span>
        <span className="foot-now">
          <Clock3 size={14} aria-hidden="true" />
          <span>
            {t('panel.localTime')}: <b>{nowLabel}</b>
          </span>
        </span>
      </div>

      {hoverCard}
    </section>
  );
}
