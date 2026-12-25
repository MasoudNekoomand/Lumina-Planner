import { useMemo } from 'react';
import { Clock3, Flame, ListChecks } from 'lucide-react';
import type { Translator } from '../lib/i18n';
import {
  formatDuration,
  formatHoursDecimal,
  formatNumber,
  formatWeekRange,
  getDayName,
  summarizeWeek,
  type DayInfo,
} from '../lib/time';
import type { Lang, Task } from '../types';

interface HeroProps {
  t: Translator;
  lang: Lang;
  tasks: Task[];
  days: DayInfo[];
}

export function Hero({ t, lang, days, tasks }: HeroProps) {
  const summary = useMemo(() => summarizeWeek(tasks, lang), [tasks, lang]);
  const weekRange = useMemo(() => formatWeekRange(lang, days), [lang, days]);
  const busiestName = summary.busiestDay ? getDayName(summary.busiestDay, lang) : '—';

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="eyebrow">
          <span className="eyebrow-dot" aria-hidden="true" />
          <span>{t('thisWeek')}</span>
          <span className="eyebrow-sep" aria-hidden="true" />
          <span className="eyebrow-range">{weekRange}</span>
        </div>
        <h1 id="hero-title" className="hero-title">
          {t('hero.title')}
        </h1>
        <p className="hero-subtitle">{t('hero.subtitle')}</p>
      </div>

      <div className="stats-grid" role="group" aria-label={t('hero.eyebrow')}>
        <article className="stat-card glass-soft stat-card--violet">
          <div className="stat-top">
            <span className="stat-icon" aria-hidden="true">
              <Clock3 size={16} strokeWidth={2.1} />
            </span>
            <span className="stat-label">{t('stat.hours')}</span>
          </div>
          <div className="stat-value">
            <span>{formatHoursDecimal(summary.totalMinutes, lang)}</span>
            <span className="stat-unit">{t('stat.hoursUnit')}</span>
          </div>
          <div className="stat-sub">{formatDuration(summary.totalMinutes, lang)}</div>
        </article>

        <article className="stat-card glass-soft stat-card--teal">
          <div className="stat-top">
            <span className="stat-icon" aria-hidden="true">
              <ListChecks size={16} strokeWidth={2.1} />
            </span>
            <span className="stat-label">{t('stat.tasks')}</span>
          </div>
          <div className="stat-value">
            <span>{formatNumber(summary.taskCount, lang)}</span>
          </div>
          <div className="stat-sub">{t('stat.tasksSub')}</div>
        </article>

        <article className="stat-card glass-soft stat-card--amber">
          <div className="stat-top">
            <span className="stat-icon" aria-hidden="true">
              <Flame size={16} strokeWidth={2.1} />
            </span>
            <span className="stat-label">{t('stat.busiest')}</span>
          </div>
          <div className="stat-value stat-value--day">{busiestName}</div>
          <div className="stat-sub">
            {summary.busiestDay
              ? formatDuration(summary.busiestMinutes, lang)
              : t('stat.busiestEmpty')}
          </div>
        </article>
      </div>

      <span className="sr-only" aria-live="polite">
        {t('thisWeek')} {weekRange} — {formatNumber(summary.taskCount, lang)} {t('stat.tasks')}
      </span>
    </section>
  );
}
