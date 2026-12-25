import { Download, LoaderCircle, Monitor, Moon, Sun } from 'lucide-react';
import { THEME_OPTIONS } from '../lib/constants';
import type { Translator } from '../lib/i18n';
import type { Lang, ThemeMode } from '../types';
import { BrandMark } from './BrandMark';
import { IranFlag, UsFlag } from './Flags';

interface HeaderProps {
  t: Translator;
  lang: Lang;
  themeMode: ThemeMode;
  exporting: boolean;
  onLangChange: (lang: Lang) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onExport: () => void;
}

const THEME_META: Record<
  ThemeMode,
  { icon: typeof Sun; labelKey: 'theme.light' | 'theme.dark' | 'theme.system'; tipKey: 'theme.lightTip' | 'theme.darkTip' | 'theme.systemTip' }
> = {
  light: { icon: Sun, labelKey: 'theme.light', tipKey: 'theme.lightTip' },
  dark: { icon: Moon, labelKey: 'theme.dark', tipKey: 'theme.darkTip' },
  system: { icon: Monitor, labelKey: 'theme.system', tipKey: 'theme.systemTip' },
};

export function Header({
  t,
  lang,
  themeMode,
  exporting,
  onLangChange,
  onThemeChange,
  onExport,
}: HeaderProps) {
  return (
    <header className="topbar glass">
      <a
        className="brand"
        href="#top"
        aria-label={t('brand.home')}
        onClick={(event) => {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        <BrandMark size="md" />
        <span className="brand-copy">
          <span className="brand-name">{t('brand.name')}</span>
          <span className="brand-tagline">{t('brand.tagline')}</span>
        </span>
      </a>

      <div className="topbar-tools">
        <div className="seg lang-switch" role="group" aria-label={t('lang.group')}>
          <button
            type="button"
            className={`seg-btn lang-btn ${lang === 'fa' ? 'is-active' : ''}`}
            aria-pressed={lang === 'fa'}
            aria-label={t('lang.toFa')}
            onClick={() => onLangChange('fa')}
          >
            <IranFlag />
            <span>{t('lang.fa')}</span>
          </button>
          <button
            type="button"
            className={`seg-btn lang-btn ${lang === 'en' ? 'is-active' : ''}`}
            aria-pressed={lang === 'en'}
            aria-label={t('lang.toEn')}
            onClick={() => onLangChange('en')}
          >
            <UsFlag />
            <span>{t('lang.en')}</span>
          </button>
        </div>

        <div className="seg theme-switch" role="group" aria-label={t('theme.group')}>
          {THEME_OPTIONS.map((mode) => {
            const meta = THEME_META[mode];
            const Icon = meta.icon;
            const active = themeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                className={`seg-btn theme-btn has-tip ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                aria-label={t(meta.tipKey)}
                data-tip={t(meta.tipKey)}
                onClick={() => onThemeChange(mode)}
              >
                <Icon size={17} strokeWidth={2} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        className={`btn btn-primary export-btn has-tip ${exporting ? 'is-busy' : ''}`}
        onClick={onExport}
        disabled={exporting}
        aria-label={t('export.tip')}
        data-tip={t('export.tip')}
      >
        {exporting ? (
          <LoaderCircle size={18} className="spin" aria-hidden="true" />
        ) : (
          <Download size={18} aria-hidden="true" />
        )}
        <span>{exporting ? t('export.busy') : t('export.button')}</span>
      </button>
    </header>
  );
}
