import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, PublicPage } from '../components/PublicPage'
import type { PaymentMethod } from '../lib/api'
import { paymentLink } from '../lib/payments'
import { copyText } from '../lib/share'
import { useLoad } from '../lib/useLoad'

function Method({ method }: { method: PaymentMethod }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const link = paymentLink(method)
  const isUrl = method.valor_o_url === link

  async function copy() {
    if (!(await copyText(method.valor_o_url))) return
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <li className="card p-5">
      <h2 className="text-xl font-semibold">{method.nombre}</h2>
      {!isUrl && <p className="mt-0.5 text-lg break-words select-all">{method.valor_o_url}</p>}
      <div className="mt-4 flex gap-2">
        {link && (
          <a href={link} target="_blank" rel="noreferrer" className="btn btn-primary min-w-0 flex-1">
            {method.tipo === 'stripe' ? t('pay.card') : t('pay.open', { name: method.nombre })}
          </a>
        )}
        {!isUrl && (
          <button
            type="button"
            onClick={copy}
            className={`btn ${link ? 'btn-quiet min-w-28' : 'btn-primary flex-1'}`}
          >
            <span aria-live="polite">{copied ? t('pay.copied') : t('pay.copy')}</span>
          </button>
        )}
      </div>
    </li>
  )
}

export function Pay() {
  const { t } = useTranslation()
  const { data: methods, error, reload } = useLoad<PaymentMethod[]>('/payment-methods')
  return (
    <PublicPage>
      <img src="/logo.webp" alt="LashDoll 101" className="size-24 rounded-full" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">{t('pay.title')}</h1>
      {error && !methods ? (
        <LoadError code={error.code} onRetry={reload} />
      ) : methods?.length === 0 ? (
        <p className="mt-2 text-lg">{t('pay.empty')}</p>
      ) : (
        <>
          <p className="mt-1 text-lg text-ink-soft">{t('pay.text')}</p>
          <ul className="mt-6 flex flex-col gap-3" aria-busy={!methods}>
            {methods?.map((method) => <Method key={method.id} method={method} />) ??
              [0, 1].map((n) => <li key={n} className="skeleton h-36" />)}
          </ul>
        </>
      )}
    </PublicPage>
  )
}
