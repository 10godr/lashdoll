import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { Lashes } from '../components/Lashes'
import { LoadError, PublicPage } from '../components/PublicPage'
import { Qr } from '../components/Qr'
import type { Card } from '../lib/api'
import { cardUrl, shareLink } from '../lib/share'
import { useLoad } from '../lib/useLoad'

export function CardPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { data: card, error, reload } = useLoad<Card>(`/cards/${id}`)
  const [copied, setCopied] = useState(false)

  // Al volver a la pestaña después de que Karla escanee, el contador se pone al día.
  useEffect(() => {
    const refresh = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', refresh)
    const timer = setInterval(refresh, 8000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(timer)
    }
  }, [reload])

  if (!card && error) {
    const missing = error.status === 404 || error.status === 422
    return (
      <PublicPage>
        <LoadError
          code={missing ? 'customer_not_found' : error.code}
          onRetry={missing ? undefined : reload}
        />
      </PublicPage>
    )
  }

  return (
    <PublicPage>
      <article className="card mt-2 overflow-hidden" aria-busy={!card}>
        <header className="bg-rose px-6 pt-6 pb-5 text-white">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 text-2xl font-medium break-words">
              {card ? t('card.greeting', { name: card.nombre }) : '\u00a0'}
            </h1>
            <img src="/logo.webp" alt="LashDoll 101" className="size-16 shrink-0 rounded-full" />
          </div>
          <p className="mt-1 flex items-baseline gap-2" aria-live="polite">
            <span className="text-7xl leading-none font-semibold tabular-nums">
              {card?.visitas ?? '\u00a0'}
            </span>
            <span className="text-xl">
              {card && t('card.visits', { count: card.visitas })}
            </span>
          </p>
          <Lashes key={card?.visitas} count={card?.visitas ?? 0} className="mx-auto mt-3 w-full max-w-64" />
        </header>
        <div className="px-6 pt-4 pb-6 text-center">
          <div className="mx-auto aspect-square max-w-60">
            {card ? (
              <Qr value={cardUrl(card.id)} label={t('card.qr')} />
            ) : (
              <div className="skeleton size-full" />
            )}
          </div>
          <p className="mx-auto mt-2 max-w-60 text-lg">{t('card.show')}</p>
        </div>
      </article>

      <Link to="/pagar" className="btn btn-primary mt-5">
        {t('card.pay')}
      </Link>
      <p className="mt-7 text-center text-ink-soft">{t('card.keep')}</p>
      <button
        type="button"
        className="link self-center"
        onClick={async () => setCopied(await shareLink(cardUrl(id), 'LashDoll'))}
      >
        {copied ? t('card.copied') : t('card.share')}
      </button>
    </PublicPage>
  )
}
