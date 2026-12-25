import type { CSSProperties } from 'react';
import { Clock3, ListChecks, Sparkles } from 'lucide-react';
import { COLOR_MAP, HOURS_PER_DAY, SLOTS_PER_DAY, SLOT_MINUTES } from '../lib/constants';
import { createTranslator, localizeDigits } from '../lib/i18n';
import {
  formatDuration,
  formatLongDate,
  formatNumber,
  formatTime,
  formatTimeRange,
  formatWeekRange,
  formatYear,
  sortTasksByTime,
  summarizeWeek,
  type DayInfo,
} from '../lib/time';
import type { Lang, Task } from '../types';
import { BrandMark } from './BrandMark';

interface PdfDocumentProps {
  tasks: Task[];
  lang: Lang;
  days: DayInfo[];
  generatedAt: Date;
}

interface KeyItem {
  index: number;
  task: Task;
}

const HOURS = Array.from({ length: HOURS_PER_DAY }, (_, hour) => hour);

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

function mixHex(a: string, b: string, weightB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const toHex = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  return `#${toHex(ar + (br - ar) * weightB)}${toHex(ag + (bg - ag) * weightB)}${toHex(
    ab + (bb - ab) * weightB,
  )}`;
}

/** Pick a readable foreground (white or near-black) for a coloured badge. */
function readableInk(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.42 ? '#1c1936' : '#ffffff';
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * The print-ready A4 landscape planner. It is rendered off-screen at exactly 1123 × 794 CSS px
 * (A4 at 96 DPI), rasterised at 3× by html2canvas-pro and embedded into a PDF page — so Persian
 * shaping, bidi text and every colour are rendered by the browser's own text engine.
 */
export function PdfDocument({ tasks, lang, days, generatedAt }: PdfDocumentProps) {
  const t = createTranslator(lang);
  const summary = summarizeWeek(tasks, lang);
  const weekRange = formatWeekRange(lang, days);
  const year = days.length > 0 ? formatYear(days[days.length - 1].date, lang) : '';
  const generated = formatLongDate(generatedAt, lang);

  const keyItems: KeyItem[] = [];
  const keyIndexByTask = new Map<string, number>();
  let nextKeyIndex = 1;

  // English titles rarely fit the narrow 1–1¾ hour columns, so those blocks are numbered
  // and listed in full in the task key below the timetable.
  const mediumUsesKey = lang === 'en';
  const needsKeyForSlots = (slots: number, task: Task) =>
    slots <= 3 || (slots <= 7 && (mediumUsesKey || task.description.trim().length > 0));

  const tasksByDay = new Map<string, Task[]>();
  for (const day of days) {
    const sorted = sortTasksByTime(tasks.filter((task) => task.day === day.key));
    tasksByDay.set(day.key, sorted);
    for (const task of sorted) {
      const slots = (task.end - task.start) / SLOT_MINUTES;
      if (needsKeyForSlots(slots, task)) {
        keyIndexByTask.set(task.id, nextKeyIndex);
        keyItems.push({ index: nextKeyIndex, task });
        nextKeyIndex += 1;
      }
    }
  }

  return (
    <div className="pdf-doc" dir={lang === 'fa' ? 'rtl' : 'ltr'} lang={lang === 'fa' ? 'fa' : 'en-US'} aria-hidden="true">
      <header className="pdf-header">
        <div className="pdf-brand">
          <BrandMark size="lg" className="pdf-logo" />
          <div className="pdf-brand-copy">
            <span className="pdf-kicker">{t('pdf.kicker')}</span>
            <h1 className="pdf-title">{t('pdf.title')}</h1>
            <span className="pdf-week">
              {weekRange} {year}
              <span className="pdf-dot"> · </span>
              {t('pdf.generated', { date: generated })}
            </span>
          </div>
        </div>

        <div className="pdf-stats">
          <div className="pdf-stat">
            <span className="pdf-stat-icon pdf-stat-icon--violet">
              <Clock3 size={17} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="pdf-stat-copy">
              <span>{t('pdf.scheduled')}</span>
              <strong>{formatDuration(summary.totalMinutes, lang)}</strong>
            </div>
          </div>
          <div className="pdf-stat">
            <span className="pdf-stat-icon pdf-stat-icon--teal">
              <ListChecks size={17} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="pdf-stat-copy">
              <span>{t('pdf.tasks')}</span>
              <strong>{formatNumber(summary.taskCount, lang)}</strong>
            </div>
          </div>
        </div>
      </header>

      <main className="pdf-board">
        <div className="pdf-table-wrap">
          <div className="pdf-table">
            <div className="pdf-row pdf-row--head">
              <div className="pdf-corner">{t('panel.timeColumn')}</div>
              <div className="pdf-hours" aria-hidden="true">
                {HOURS.map((hour) => (
                  <div className="pdf-hour-cell" key={hour}>
                    {formatTime(hour * 60, lang)}
                  </div>
                ))}
              </div>
            </div>

            {days.map((day) => {
              const dayTasks = tasksByDay.get(day.key) ?? [];
              return (
                <div
                  key={day.key}
                  className={`pdf-row pdf-row--day ${day.isToday ? 'is-today' : ''}`}
                >
                  <div className="pdf-day-label">
                    <span className="pdf-day-name">{day.name}</span>
                    <span className="pdf-day-date">{day.dateLabel}</span>
                  </div>

                  <div className="pdf-track">
                    {dayTasks.map((task) => {
                      const color = COLOR_MAP[task.color];
                      const startSlot = task.start / SLOT_MINUTES;
                      const slots = Math.max(1, (task.end - task.start) / SLOT_MINUTES);
                      const isNarrowKeyed = mediumUsesKey && slots >= 4 && slots <= 7;
                      const isMarker = slots <= 3 || isNarrowKeyed;
                      const isMedium = slots >= 4 && slots <= 7 && !isMarker;
                      const showDescription = slots >= 8 && task.description.trim().length > 0;
                      const keyIndex = keyIndexByTask.get(task.id);
                      const range = formatTimeRange(task.start, task.end, lang);
                      const style = {
                        insetInlineStart: `calc(${(startSlot / SLOTS_PER_DAY) * 100}% + 1px)`,
                        width: `calc(${(slots / SLOTS_PER_DAY) * 100}% - 2px)`,
                        color: color.deep,
                        backgroundColor: color.soft,
                        backgroundImage: `linear-gradient(135deg, ${mixHex(color.soft, '#ffffff', 0.28)} 0%, ${color.soft} 55%, ${mixHex(color.soft, color.base, 0.14)} 100%)`,
                        borderColor: rgba(color.base, 0.42),
                        ['--pdf-accent' as string]: color.base,
                        ['--pdf-deep' as string]: color.deep,
                      } as CSSProperties;

                      return (
                        <div
                          key={task.id}
                          className={[
                            'pdf-task',
                            isMarker ? 'is-marker' : '',
                            isMedium ? 'is-medium' : '',
                            slots === 1 ? 'is-single' : '',
                            showDescription ? 'has-desc' : '',
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          style={style}
                        >
                          <span className="pdf-task-bar" aria-hidden="true" />
                          {isMarker ? (
                            <span className="pdf-task-badge">
                              {localizeDigits(keyIndex ?? 0, lang)}
                            </span>
                          ) : (
                            <div className="pdf-task-body">
                              <span className="pdf-task-title">{task.title}</span>
                              {!isMedium && (
                                <span className="pdf-task-meta">
                                  {range}
                                  {task.category ? ` · ${task.category}` : ''}
                                </span>
                              )}
                              {showDescription && (
                                <span className="pdf-task-desc">{task.description}</span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {tasks.length === 0 && (
            <div className="pdf-empty">
              <Sparkles size={15} aria-hidden="true" />
              <span>{t('pdf.empty')}</span>
            </div>
          )}
        </div>

        {keyItems.length > 0 && (
          <div
            className={[
              'pdf-key',
              keyItems.length > 8 ? 'is-three' : '',
              keyItems.length > 36 ? 'is-four' : '',
              keyItems.length > 12 ? 'is-dense' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div className="pdf-key-head">
              <span className="pdf-key-title">{t('pdf.keyTitle')}</span>
              <span className="pdf-key-hint">{t('pdf.keyHint')}</span>
            </div>
            <div className="pdf-key-grid">
              {keyItems.map(({ index, task }) => {
                const color = COLOR_MAP[task.color];
                return (
                  <div className="pdf-key-item" key={task.id}>
                    <span
                      className="pdf-key-num"
                      style={{ backgroundColor: color.base, color: readableInk(color.base) }}
                    >
                      {localizeDigits(index, lang)}
                    </span>
                    <span className="pdf-key-text">
                      <b>{task.title}</b>
                      <span className="pdf-key-time">
                        {' '}
                        · {formatTimeRange(task.start, task.end, lang)}
                      </span>
                      {task.description.trim() && (
                        <span className="pdf-key-desc"> — {task.description.trim()}</span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="pdf-footer">
        <span>{t('pdf.footer')}</span>
        <span>{t('pdf.page')}</span>
      </footer>
    </div>
  );
}
