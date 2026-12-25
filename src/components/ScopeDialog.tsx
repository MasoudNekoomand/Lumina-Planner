import { useRef } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pencil,
  Repeat2,
  Trash2,
  X,
} from 'lucide-react';
import { COLOR_MAP } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import { formatNumber, formatTimeRange, getDayName } from '../lib/time';
import type { Lang, Task } from '../types';
import { Modal } from './Modal';

interface ScopeDialogProps {
  t: Translator;
  lang: Lang;
  /** The clicked occurrence (identifies the repeating task). */
  task: Task;
  /** Every occurrence in the same repeating task, in the active week order. */
  occurrences: Task[];
  onEditOccurrence: () => void;
  onEditSeries: () => void;
  onDeleteOccurrence: () => void;
  onDeleteSeries: () => void;
  onClose: () => void;
}

/**
 * Shown when a repeating task is clicked, so the user can choose between acting
 * on just the clicked day or on the whole repeating task.
 */
export function ScopeDialog({
  t,
  lang,
  task,
  occurrences,
  onEditOccurrence,
  onEditSeries,
  onDeleteOccurrence,
  onDeleteSeries,
  onClose,
}: ScopeDialogProps) {
  const firstActionRef = useRef<HTMLButtonElement>(null);
  const color = COLOR_MAP[task.color];
  const count = occurrences.length;
  const countLabel = formatNumber(count, lang);
  const dayNames = occurrences.map((occurrence) => getDayName(occurrence.day, lang));
  const daysText = dayNames.join(lang === 'fa' ? '، ' : ', ');
  const Chevron = lang === 'fa' ? ChevronLeft : ChevronRight;

  return (
    <Modal
      labelledBy="scope-title"
      describedBy="scope-desc"
      onClose={onClose}
      initialFocusRef={firstActionRef}
      className="scope-modal"
    >
      <div className="scope-body">
        <header className="scope-head">
          <span
            className="scope-icon"
            style={{ ['--scope-color' as string]: color.base }}
            aria-hidden="true"
          >
            <Repeat2 size={21} strokeWidth={2.1} />
          </span>
          <div className="scope-head-copy">
            <h2 id="scope-title">{t('scope.title')}</h2>
            <p id="scope-desc">{t('scope.subtitle', { count: countLabel })}</p>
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

        <div className="scope-task">
          <span
            className="scope-task-dot"
            style={{ backgroundColor: color.base }}
            aria-hidden="true"
          />
          <div className="scope-task-copy">
            <strong>{task.title}</strong>
            <span className="scope-task-meta">
              <Clock3 size={12} aria-hidden="true" />
              <span>{formatTimeRange(task.start, task.end, lang)}</span>
              <span className="scope-sep" aria-hidden="true">
                ·
              </span>
              <CalendarDays size={12} aria-hidden="true" />
              <span>{daysText}</span>
            </span>
          </div>
        </div>

        <div className="scope-options">
          <div className="scope-group">
            <button
              ref={firstActionRef}
              type="button"
              className="scope-option"
              onClick={onEditOccurrence}
            >
              <span className="scope-option-icon" aria-hidden="true">
                <Pencil size={16} />
              </span>
              <span className="scope-option-copy">
                <strong>{t('scope.editOccurrence')}</strong>
                <small>{t('scope.editOccurrenceHint', { day: getDayName(task.day, lang) })}</small>
              </span>
              <Chevron className="scope-option-chevron" size={17} aria-hidden="true" />
            </button>
            <button type="button" className="scope-option" onClick={onEditSeries}>
              <span className="scope-option-icon" aria-hidden="true">
                <Repeat2 size={16} />
              </span>
              <span className="scope-option-copy">
                <strong>{t('scope.editSeries')}</strong>
                <small>{t('scope.editSeriesHint', { count: countLabel })}</small>
              </span>
              <Chevron className="scope-option-chevron" size={17} aria-hidden="true" />
            </button>
          </div>

          <div className="scope-divider" aria-hidden="true" />

          <div className="scope-group">
            <button
              type="button"
              className="scope-option scope-option--danger"
              onClick={onDeleteOccurrence}
            >
              <span className="scope-option-icon" aria-hidden="true">
                <Trash2 size={16} />
              </span>
              <span className="scope-option-copy">
                <strong>{t('scope.deleteOccurrence')}</strong>
                <small>
                  {t('scope.deleteOccurrenceHint', { day: getDayName(task.day, lang) })}
                </small>
              </span>
              <Chevron className="scope-option-chevron" size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="scope-option scope-option--danger"
              onClick={onDeleteSeries}
            >
              <span className="scope-option-icon" aria-hidden="true">
                <Trash2 size={16} />
              </span>
              <span className="scope-option-copy">
                <strong>{t('scope.deleteSeries')}</strong>
                <small>{t('scope.deleteSeriesHint', { count: countLabel })}</small>
              </span>
              <Chevron className="scope-option-chevron" size={17} aria-hidden="true" />
            </button>
          </div>
        </div>

        <button type="button" className="btn btn-glass scope-cancel" onClick={onClose}>
          {t('action.cancel')}
        </button>
      </div>
    </Modal>
  );
}
