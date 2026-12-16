import { Tooltip } from 'antd'
import { useLanguage } from '../lib/i18n'

export function LanguageToggle() {
  const { lang, toggleLang } = useLanguage()

  return (
    <Tooltip title={lang === 'en' ? 'Chuyển sang Tiếng Việt' : 'Switch to English'}>
      <button
        type="button"
        className="bm-lang-toggle"
        onClick={toggleLang}
        aria-label={lang === 'en' ? 'Switch to Vietnamese' : 'Switch to English'}
        data-no-i18n="true"
      >
        <span className={lang === 'vi' ? 'is-active' : ''}>VI</span>
        <span className={lang === 'en' ? 'is-active' : ''}>EN</span>
      </button>
    </Tooltip>
  )
}
