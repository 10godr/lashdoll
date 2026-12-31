import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { setLanguage } from '../lib/i18n'

export function PublicPage({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const spanish = i18n.language === 'es'
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        lang={spanish ? 'en' : 'es'}
        onClick={() => setLanguage(spanish ? 'en' : 'es')}
        className="link self-end px-1"
      >
        {spanish ? 'English' : 'Español'}
      </button>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  )
}

export function LoadError({ code, onRetry }: { code: string; onRetry?: () => void }) {
  const { t, i18n } = useTranslation()
  const key = i18n.exists(`error.${code}`) ? `error.${code}` : 'error.unknown'
  return (
    <div role="alert" className="my-auto flex flex-col items-center gap-5 py-12 text-center">
      <p className="max-w-xs text-xl">{t(key as 'error.unknown')}</p>
      {onRetry && (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          {t('retry')}
        </button>
      )}
    </div>
  )
}
