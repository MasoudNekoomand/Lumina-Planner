import { useRef } from 'react';
import { Trash2, TriangleAlert } from 'lucide-react';
import { COLOR_MAP } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import { formatNumber, formatTimeRange, getDayName } from '../lib/time';
import type { Lang, Task } from '../types';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  t: Translator;
  lang: Lang;
  type: 'delete-task' | 'delete-occurrence' | 'delete-series' | 'clear-week';
  task?: Task;
  /** Every occurrence of the repeating task (only for `delete-series`). */
  occurrences?: Task[];
  taskCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  t,
  lang,
  type,
  task,
  occurrences = [],
  taskCount,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isDelete = type !== 'clear-week';

  const title = t(
    type === 'delete-series'
      ? 'confirm.deleteSeriesTitle'
      : type === 'delete-occurrence'
        ? 'confirm.deleteOccurrenceTitle'
        : type === 'delete-task'
          ? 'confirm.deleteTitle'
          : 'confirm.clearTitle',
  );

  const message =
    type === 'delete-task' && task
      ? t('confirm.deleteBody', { title: task.title })
      : type === 'delete-occurrence' && task
        ? t('confirm.deleteOccurrenceBody', { title: task.title })
        : type === 'delete-series' && task
          ? t('confirm.deleteSeriesBody', {
              title: task.title,
              count: formatNumber(occurrences.length, lang),
            })
          : taskCount === 1
            ? t('confirm.clearBodyOne')
            : t('confirm.clearBody', { count: formatNumber(taskCount, lang) });

  const confirmLabel = t(
    type === 'delete-series'
      ? 'action.deleteSeries'
      : type === 'delete-occurrence'
        ? 'action.deleteOccurrence'
        : type === 'delete-task'
          ? 'action.deleteConfirm'
          : 'action.clearConfirm',
  );

  const cancelLabel = t(isDelete ? 'action.keep' : 'action.cancel');

  return (
    <Modal
      labelledBy="confirm-title"
      describedBy="confirm-message"
      onClose={onCancel}
      initialFocusRef={cancelRef}
      className="confirm-modal"
    >
      <div className="confirm-body">
        <span className={`confirm-icon ${isDelete ? 'is-danger' : 'is-warning'}`} aria-hidden="true">
          {isDelete ? <Trash2 size={24} /> : <TriangleAlert size={24} />}
        </span>
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-message">{message}</p>

        {isDelete && task && (
          <div className="confirm-task">
            <span
              className="confirm-task-dot"
              style={{ backgroundColor: COLOR_MAP[task.color].base }}
              aria-hidden="true"
            />
            <span className="confirm-task-title">{task.title}</span>
            {type === 'delete-occurrence' && (
              <span className="confirm-task-day">{getDayName(task.day, lang)}</span>
            )}
            <span className="confirm-task-time">
              {formatTimeRange(task.start, task.end, lang)}
            </span>
          </div>
        )}

        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn btn-glass" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            <Trash2 size={16} aria-hidden="true" />
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
