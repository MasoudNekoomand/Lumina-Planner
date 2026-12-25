import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock3,
  Hourglass,
  Repeat2,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import {
  CATEGORY_KEYS,
  DAY_NAME_KEYS,
  localizeDigits,
  type TranslationKey,
  type Translator,
} from '../lib/i18n';
import {
  COLOR_LIST,
  COLOR_MAP,
  COLOR_NAME_KEYS,
  DAY_ORDER,
  DEFAULT_DURATION_MINUTES,
  DURATION_PRESETS,
  MINUTES_PER_DAY,
  SLOT_MINUTES,
} from '../lib/constants';
import {
  detectRepeatMode,
  normalizeDayList,
  REPEAT_MODES,
  resolveRepeatDays,
  sortDaysForLang,
} from '../lib/recurrence';
import {
  findConflictForDays,
  formatDuration,
  formatPresetDuration,
  formatTimeRange,
  getDayName,
  isValidTimeRange,
  pad2,
} from '../lib/time';
import type { ColorId, DayKey, Lang, RepeatMode, Task, TaskDraft } from '../types';
import { Modal } from './Modal';

export type TaskModalMode = 'create' | 'edit' | 'edit-occurrence' | 'edit-series';

interface TaskModalProps {
  t: Translator;
  lang: Lang;
  mode: TaskModalMode;
  initial: TaskDraft;
  /** For new tasks: true when the day came from clicking a specific timetable slot. */
  dayExplicit?: boolean;
  /** The task being edited (representative occurrence for a repeating task). */
  task?: Task;
  /** Number of existing occurrences when editing a repeating task. */
  occurrenceCount: number;
  tasks: Task[];
  onClose: () => void;
  /** Returns true when the task was saved; false when a conflict or validation blocked it. */
  onSave: (draft: TaskDraft) => boolean;
  onRequestDelete: () => void;
  onInvalid: (message: string) => void;
}

type TitleError = 'required' | 'long' | null;

const MINUTE_OPTIONS = [0, 15, 30, 45];

const REPEAT_LABEL_KEYS: Record<RepeatMode, TranslationKey> = {
  none: 'repeat.none',
  daily: 'repeat.daily',
  weekdays: 'repeat.weekdays',
  weekends: 'repeat.weekends',
  custom: 'repeat.custom',
};

function validateTitle(value: string): TitleError {
  const trimmed = value.trim();
  if (!trimmed) return 'required';
  if (trimmed.length > 80) return 'long';
  return null;
}

function swatchInk(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.66 ? '#243044' : '#ffffff';
}

function twoDigits(value: number): string {
  return pad2(value);
}

export function TaskModal({
  t,
  lang,
  mode,
  initial,
  dayExplicit = false,
  task,
  occurrenceCount,
  tasks,
  onClose,
  onSave,
  onRequestDelete,
  onInvalid,
}: TaskModalProps) {
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [category, setCategory] = useState(initial.category);
  const [days, setDays] = useState<DayKey[]>(() =>
    normalizeDayList(initial.days.length > 0 ? initial.days : [initial.day]),
  );
  const [repeat, setRepeat] = useState<RepeatMode>(initial.repeat);
  /**
   * A brand-new task opened from "New task" starts with today pre-selected as a
   * convenience. Until the user touches the day chips, that default is only a
   * suggestion: the first day they pick replaces it, so selecting Monday and
   * Saturday schedules exactly those two days. Slot-clicked days and edited
   * tasks are treated as explicit choices and stay selected.
   */
  const [daysPristine, setDaysPristine] = useState(mode === 'create' && !dayExplicit);
  const [startMin, setStartMin] = useState(initial.start);
  const [endMin, setEndMin] = useState(initial.end);
  const [color, setColor] = useState<ColorId>(initial.color);
  const [titleError, setTitleError] = useState<TitleError>(null);
  const [shaking, setShaking] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const shakeTimer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    },
    [],
  );

  const isEditing = mode !== 'create';
  const isOccurrence = mode === 'edit-occurrence';
  const isSeries = mode === 'edit-series';
  const showRepeat = !isOccurrence;

  const startHour = Math.floor(startMin / 60);
  const startMinute = startMin % 60;
  const endHour = Math.floor(endMin / 60);
  const endMinute = endMin === MINUTES_PER_DAY ? 0 : endMin % 60;
  const timeValid = isValidTimeRange(startMin, endMin);
  const duration = Math.max(0, endMin - startMin);
  const dayOptions = DAY_ORDER[lang].map((key) => ({ key, label: t(DAY_NAME_KEYS[key]) }));
  const selectedColor = COLOR_MAP[color];

  const heading = t(
    mode === 'create'
      ? 'modal.newTitle'
      : mode === 'edit-series'
        ? 'modal.editSeriesTitle'
        : mode === 'edit-occurrence'
          ? 'modal.editOccurrenceTitle'
          : 'modal.editTitle',
  );
  const subheading = t(
    mode === 'create'
      ? 'modal.newSubtitle'
      : mode === 'edit-series'
        ? 'modal.editSeriesSubtitle'
        : mode === 'edit-occurrence'
          ? 'modal.editOccurrenceSubtitle'
          : 'modal.editSubtitle',
  );
  const deleteLabel = t(
    isSeries ? 'action.deleteSeries' : isOccurrence ? 'action.deleteOccurrence' : 'action.delete',
  );

  /** Ids of tasks the candidate replaces, so a task (or its own series) never conflicts with itself. */
  const ignoreIds = useMemo(() => {
    if (!task) return undefined;
    if ((mode === 'edit-series' || mode === 'edit') && task.groupId) {
      return tasks.filter((entry) => entry.groupId === task.groupId).map((entry) => entry.id);
    }
    return [task.id];
  }, [mode, task, tasks]);

  const conflict = useMemo(() => {
    if (!timeValid || days.length === 0) return null;
    return findConflictForDays(tasks, days, startMin, endMin, ignoreIds);
  }, [tasks, days, startMin, endMin, ignoreIds, timeValid]);

  const conflictDayName = conflict ? getDayName(conflict.day, lang) : null;

  const triggerShake = () => {
    if (shakeTimer.current) window.clearTimeout(shakeTimer.current);
    setShaking(false);
    window.requestAnimationFrame(() => setShaking(true));
    shakeTimer.current = window.setTimeout(() => setShaking(false), 520);
  };

  const changeStart = (hour: number, minute: number) => {
    const nextStart = hour * 60 + minute;
    setStartMin(nextStart);
    if (nextStart >= endMin) {
      const nextDuration = Math.max(SLOT_MINUTES, duration || DEFAULT_DURATION_MINUTES);
      setEndMin(Math.min(MINUTES_PER_DAY, nextStart + nextDuration));
    }
  };

  const changeEnd = (hour: number, minute: number) => {
    if (hour >= 24) {
      setEndMin(MINUTES_PER_DAY);
      return;
    }
    setEndMin(hour * 60 + minute);
  };

  const applyPreset = (preset: number) => {
    setEndMin(Math.min(MINUTES_PER_DAY, startMin + preset));
  };

  const changeRepeat = (next: RepeatMode) => {
    setRepeat(next);
    if (next === 'none') {
      // "Does not repeat" always means exactly one day — keep the clicked/primary day.
      const preferred = days.includes(initial.day)
        ? initial.day
        : sortDaysForLang(days, lang)[0] ?? initial.day;
      setDays([preferred]);
      return;
    }
    if (next === 'daily' || next === 'weekdays' || next === 'weekends') {
      setDays(resolveRepeatDays(next, lang, days));
      setDaysPristine(false);
    }
    // 'custom' (and 'none') keep the current selection; the first manual chip
    // pick still replaces the suggested day while the selection is pristine.
  };

  const toggleDay = (key: DayKey) => {
    if (isOccurrence) {
      // Editing a single occurrence: still a single day, just movable.
      setDays([key]);
      return;
    }
    let base = days;
    if (daysPristine) {
      setDaysPristine(false);
      base = [];
    }
    let next: DayKey[];
    if (base.includes(key)) {
      if (base.length <= 1) return; // At least one day must stay selected.
      next = base.filter((entry) => entry !== key);
    } else {
      next = [...base, key];
    }
    const normalized = normalizeDayList(next);
    setDays(normalized);
    setRepeat(detectRepeatMode(normalized, lang));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextTitleError = validateTitle(title);
    setTitleError(nextTitleError);

    if (nextTitleError) {
      triggerShake();
      titleRef.current?.focus();
      onInvalid(t(nextTitleError === 'required' ? 'error.titleRequired' : 'error.titleLong'));
      return;
    }
    if (!timeValid) {
      triggerShake();
      onInvalid(t('error.endAfterStart'));
      return;
    }
    if (days.length === 0) {
      triggerShake();
      onInvalid(t('error.daysRequired'));
      return;
    }

    const selectedDays = isOccurrence ? [days[0]] : days;
    const saved = onSave({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      day: selectedDays[0],
      days: selectedDays,
      repeat: isOccurrence ? 'none' : repeat,
      start: startMin,
      end: endMin,
      color,
    });

    if (!saved) triggerShake();
  };

  return (
    <Modal
      labelledBy="task-modal-title"
      describedBy="task-modal-desc"
      onClose={onClose}
      initialFocusRef={titleRef as RefObject<HTMLElement | null>}
      className="task-modal"
    >
      <form className={`task-form ${shaking ? 'is-shaking' : ''}`} onSubmit={handleSubmit} noValidate>
        <header className="modal-head">
          <span
            className="modal-head-icon"
            style={{ ['--preview' as string]: selectedColor.base }}
            aria-hidden="true"
          >
            {isSeries ? (
              <Repeat2 size={22} strokeWidth={2} />
            ) : isOccurrence ? (
              <CalendarDays size={22} strokeWidth={2} />
            ) : (
              <CalendarPlus size={22} strokeWidth={2} />
            )}
          </span>
          <div className="modal-head-copy">
            <h2 id="task-modal-title">{heading}</h2>
            <p id="task-modal-desc">{subheading}</p>
          </div>
          <button
            type="button"
            className="icon-btn modal-close"
            onClick={onClose}
            aria-label={t('modal.close')}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </header>

        <div className="form-body">
          <div className="field">
            <div className="field-label-row">
              <label htmlFor="task-title">
                {t('field.title')} <span className="required-mark">*</span>
              </label>
              <span className={`field-counter ${title.length >= 75 ? 'is-near' : ''}`}>
                {localizeDigits(title.length, lang)}/{localizeDigits(80, lang)}
              </span>
            </div>
            <input
              ref={titleRef}
              id="task-title"
              className={`input ${titleError ? 'has-error' : ''}`}
              type="text"
              value={title}
              onChange={(event) => {
                const value = event.target.value;
                setTitle(value);
                if (titleError) setTitleError(validateTitle(value));
              }}
              onBlur={() => {
                if (titleError) setTitleError(validateTitle(title));
              }}
              maxLength={80}
              placeholder={t('field.titlePlaceholder')}
              autoComplete="off"
              aria-required="true"
              aria-invalid={titleError ? 'true' : 'false'}
              aria-describedby={titleError ? 'task-title-error' : undefined}
            />
            {titleError && (
              <p className="field-error" id="task-title-error" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                {t(titleError === 'required' ? 'error.titleRequired' : 'error.titleLong')}
              </p>
            )}
          </div>

          <div className="field">
            <div className="field-label-row">
              <label htmlFor="task-description">{t('field.description')}</label>
              <span className="field-optional">{t('task.optional')}</span>
            </div>
            <textarea
              id="task-description"
              className="input textarea"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={400}
              placeholder={t('field.descPlaceholder')}
            />
          </div>

          <div className={`form-grid-2 ${showRepeat ? '' : 'is-single'}`}>
            <div className="field">
              <div className="field-label-row">
                <label htmlFor="task-category">{t('field.category')}</label>
                <span className="field-optional">{t('task.optional')}</span>
              </div>
              <input
                id="task-category"
                className="input"
                type="text"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                maxLength={40}
                placeholder={t('field.categoryPlaceholder')}
                autoComplete="off"
              />
              <div className="category-chips" role="group" aria-label={t('field.category')}>
                {CATEGORY_KEYS.slice(0, 4).map((key) => {
                  const label = t(key);
                  const active = category.trim() === label;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`chip ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => setCategory(active ? '' : label)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {showRepeat && (
              <div className="field">
                <label htmlFor="task-repeat">{t('field.repeat')}</label>
                <div className="select-shell">
                  <Repeat2 size={16} className="select-icon" aria-hidden="true" />
                  <select
                    id="task-repeat"
                    className="select has-icon"
                    value={repeat}
                    onChange={(event) => changeRepeat(event.target.value as RepeatMode)}
                  >
                    {REPEAT_MODES.map((option) => (
                      <option key={option} value={option}>
                        {t(REPEAT_LABEL_KEYS[option])}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="select-chevron" aria-hidden="true" />
                </div>
              </div>
            )}
          </div>

          <div className="field days-field">
            <div className="field-label-row">
              <span className="field-legend" id="task-days-label">
                {t('field.days')}
              </span>
              <span className="days-count">
                {t(days.length === 1 ? 'field.daysSelectedOne' : 'field.daysSelected', {
                  count: localizeDigits(days.length, lang),
                })}
              </span>
            </div>
            <div className="day-chips" role="group" aria-labelledby="task-days-label">
              {dayOptions.map((option) => {
                const selected = days.includes(option.key);
                return (
                  <button
                    key={option.key}
                    type="button"
                    className={`day-chip ${selected ? 'is-selected' : ''}`}
                    aria-pressed={selected}
                    aria-label={option.label}
                    title={option.label}
                    onClick={() => toggleDay(option.key)}
                  >
                    <span className="day-chip-mark" aria-hidden="true" />
                    <span className="day-chip-label">
                      {lang === 'en' ? option.label.slice(0, 3) : option.label}
                    </span>
                  </button>
                );
              })}
            </div>
            {isOccurrence && <p className="days-note">{t('modal.occurrenceNote')}</p>}
            {isSeries && (
              <p className="days-note">
                {t('modal.seriesNote', { count: localizeDigits(occurrenceCount, lang) })}
              </p>
            )}
          </div>

          <div className="field">
            <div className="field-label-row">
              <span className="field-legend">
                {t('field.start')} — {t('field.end')}
              </span>
              <span className={`duration-pill ${!timeValid ? 'is-invalid' : ''}`}>
                <Hourglass size={13} aria-hidden="true" />
                <span>{t('task.duration')}:</span>
                <strong>{timeValid ? formatDuration(duration, lang) : '—'}</strong>
              </span>
            </div>

            <div className="time-grid">
              <div className="time-box">
                <span className="time-box-label" id="start-time-label">
                  {t('field.start')}
                </span>
                <div className="time-selects" role="group" aria-labelledby="start-time-label">
                  <div className="time-select-shell">
                    <select
                      className="time-select"
                      value={startHour}
                      onChange={(event) => changeStart(Number(event.target.value), startMinute)}
                      aria-label={t('field.hour')}
                    >
                      {Array.from({ length: 24 }, (_, hour) => (
                        <option key={hour} value={hour}>
                          {localizeDigits(twoDigits(hour), lang)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
                  </div>
                  <span className="time-colon" aria-hidden="true">
                    :
                  </span>
                  <div className="time-select-shell time-select-shell--minute">
                    <select
                      className="time-select"
                      value={startMinute}
                      onChange={(event) => changeStart(startHour, Number(event.target.value))}
                      aria-label={t('field.minute')}
                    >
                      {MINUTE_OPTIONS.map((minute) => (
                        <option key={minute} value={minute}>
                          {localizeDigits(twoDigits(minute), lang)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <span className="time-arrow" aria-hidden="true">
                {lang === 'fa' ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
              </span>

              <div className="time-box">
                <span className="time-box-label" id="end-time-label">
                  {t('field.end')}
                </span>
                <div className="time-selects" role="group" aria-labelledby="end-time-label">
                  <div className="time-select-shell">
                    <select
                      className="time-select"
                      value={endHour}
                      onChange={(event) =>
                        changeEnd(Number(event.target.value), endHour >= 24 ? 0 : endMinute)
                      }
                      aria-label={t('field.endHour')}
                    >
                      {Array.from({ length: 25 }, (_, hour) => (
                        <option key={hour} value={hour}>
                          {localizeDigits(twoDigits(hour), lang)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
                  </div>
                  <span className="time-colon" aria-hidden="true">
                    :
                  </span>
                  <div className="time-select-shell time-select-shell--minute">
                    <select
                      className="time-select"
                      value={endMinute}
                      onChange={(event) => changeEnd(endHour, Number(event.target.value))}
                      aria-label={t('field.endMinute')}
                    >
                      {(endHour >= 24 ? [0] : MINUTE_OPTIONS).map((minute) => (
                        <option key={minute} value={minute}>
                          {localizeDigits(twoDigits(minute), lang)}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} className="select-chevron" aria-hidden="true" />
                  </div>
                </div>
              </div>
            </div>

            <div className="preset-row">
              <span className="preset-label">{t('field.durationPresets')}</span>
              <div className="preset-chips" role="group" aria-label={t('field.durationPresets')}>
                {DURATION_PRESETS.map((preset) => {
                  const active = timeValid && duration === preset;
                  const label = formatPresetDuration(preset, lang);
                  return (
                    <button
                      key={preset}
                      type="button"
                      className={`chip chip--preset ${active ? 'is-active' : ''}`}
                      aria-pressed={active}
                      aria-label={t('field.durationPreset', { duration: label })}
                      onClick={() => applyPreset(preset)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!timeValid && (
              <p className="field-error" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                {t('error.endAfterStart')}
              </p>
            )}
          </div>

          {conflict && conflictDayName && (
            <div
              className="conflict-alert"
              role="alert"
              aria-live="assertive"
              key={`${conflict.id}-${conflict.day}-${startMin}-${endMin}-${days.join('-')}`}
            >
              <span className="conflict-alert-icon" aria-hidden="true">
                <TriangleAlert size={19} />
              </span>
              <div className="conflict-alert-body">
                <strong>{t('conflict.title')}</strong>
                <p>{t('conflict.message')}</p>
                <div className="conflict-task">
                  <span
                    className="conflict-dot"
                    style={{ backgroundColor: COLOR_MAP[conflict.color].base }}
                    aria-hidden="true"
                  />
                  <span className="conflict-day">
                    <CalendarDays size={12} aria-hidden="true" />
                    {conflictDayName}
                  </span>
                  <span className="conflict-with">
                    {t('conflict.with')}: <b>{conflict.title}</b>
                  </span>
                  <span className="conflict-time">
                    <Clock3 size={13} aria-hidden="true" />
                    {formatTimeRange(conflict.start, conflict.end, lang)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {!conflict && timeValid && (
            <p className="conflict-ok">
              <ShieldCheck size={15} aria-hidden="true" />
              {t('task.overlapFree')}
            </p>
          )}

          <fieldset className="field color-field">
            <legend className="field-legend">
              {t('field.color')}
              <span className="color-current">{t(COLOR_NAME_KEYS[color])}</span>
            </legend>
            <div className="swatch-grid" role="radiogroup" aria-label={t('field.colorGroup')}>
              {COLOR_LIST.map((item) => {
                const isSelected = item.id === color;
                const name = t(COLOR_NAME_KEYS[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={name}
                    className={`swatch ${isSelected ? 'is-selected' : ''}`}
                    style={{
                      ['--swatch' as string]: item.base,
                      ['--swatch-ink' as string]: swatchInk(item.base),
                    }}
                    onClick={() => setColor(item.id)}
                  >
                    {isSelected && <Check size={16} strokeWidth={3} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <footer className="modal-foot">
          {isEditing && (
            <button type="button" className="btn btn-danger-ghost" onClick={onRequestDelete}>
              <Trash2 size={16} aria-hidden="true" />
              <span>{deleteLabel}</span>
            </button>
          )}
          <div className="modal-foot-actions">
            <button type="button" className="btn btn-glass" onClick={onClose}>
              {t('action.cancel')}
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={17} aria-hidden="true" />
              <span>{t(isEditing ? 'action.saveEdit' : 'action.saveNew')}</span>
            </button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}
