import { useRef } from 'react';
import { Trash2, TriangleAlert } from 'lucide-react';
import { COLOR_MAP } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import { formatTimeRange, formatNumber } from '../lib/time';
import type { Lang, Task } from '../types';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  t: Translator;
  lang: Lang;
  type: 'delete-task' | 'clear-week';
  task?: Task;
  taskCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  t,
  lang,
  type,
  task,
  taskCount,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isDelete = type === 'delete-task';

  const title = t(isDelete ? 'confirm.deleteTitle' : 'confirm.clearTitle');
  const message = isDelete && task
    ? t('confirm.deleteBody', { title: task.title })
    : taskCount === 1
      ? t('confirm.clearBodyOne')
      : t('confirm.clearBody', { count: formatNumber(taskCount, lang) });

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
            <span className="confirm-task-time">
              {formatTimeRange(task.start, task.end, lang)}
            </span>
          </div>
        )}

        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn btn-glass" onClick={onCancel}>
            {t(isDelete ? 'action.keep' : 'action.cancel')}
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            <Trash2 size={16} aria-hidden="true" />
            <span>{t(isDelete ? 'action.deleteConfirm' : 'action.clearConfirm')}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
