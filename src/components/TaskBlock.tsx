import type { CSSProperties, MouseEvent } from 'react';
import { COLOR_MAP, SLOTS_PER_DAY, SLOT_MINUTES } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import { formatTimeRange, getDayName } from '../lib/time';
import type { Lang, Task } from '../types';

interface TaskBlockProps {
  task: Task;
  lang: Lang;
  t: Translator;
  exiting: boolean;
  onSelect: (task: Task, element: HTMLElement) => void;
  onHoverStart: (task: Task, element: HTMLElement) => void;
  onHoverEnd: () => void;
}

export function TaskBlock({
  task,
  lang,
  t,
  exiting,
  onSelect,
  onHoverStart,
  onHoverEnd,
}: TaskBlockProps) {
  const color = COLOR_MAP[task.color];
  const startSlot = task.start / SLOT_MINUTES;
  const slotCount = Math.max(1, (task.end - task.start) / SLOT_MINUTES);
  const isMicro = slotCount === 1;
  const isCompact = slotCount >= 2 && slotCount <= 3;
  const range = formatTimeRange(task.start, task.end, lang);

  const style = {
    ['--task-base' as string]: color.base,
    ['--task-soft' as string]: color.soft,
    ['--task-deep' as string]: color.deep,
    insetInlineStart: `calc(${(startSlot / SLOTS_PER_DAY) * 100}% + 2px)`,
    width: `calc(${(slotCount / SLOTS_PER_DAY) * 100}% - 4px)`,
  } as CSSProperties;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSelect(task, event.currentTarget);
  };

  return (
    <button
      type="button"
      className={[
        'task-block',
        isMicro ? 'is-micro' : '',
        isCompact ? 'is-compact' : '',
        exiting ? 'is-exiting' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      disabled={exiting}
      aria-label={t('grid.editTaskAria', {
        title: task.title,
        day: getDayName(task.day, lang),
        time: range,
      })}
      onClick={handleClick}
      onMouseEnter={(event) => onHoverStart(task, event.currentTarget)}
      onMouseLeave={onHoverEnd}
    >
      <span className="task-title">{task.title}</span>
      {!isMicro && !isCompact && (
        <span className="task-meta">
          <span className="task-time">{range}</span>
          {task.category && <span className="task-category">{task.category}</span>}
        </span>
      )}
    </button>
  );
}
