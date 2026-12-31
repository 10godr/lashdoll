import { type FormEvent, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { PublicPage } from '../components/PublicPage'
import { api, errorCode } from '../lib/api'

export function Join() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  // Si este teléfono ya tiene tarjeta, el QR del mostrador la abre directamente.
  useEffect(() => {
    api<{ id: string }>('/cards/me').then(
      ({ id }) => navigate(`/c/${id}`, { replace: true }),
      () => setChecking(false),
    )
  }, [navigate])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError('')
    try {
      const { id } = await api<{ id: string }>('/customers', 'POST', {
        nombre: form.get('nombre'),
        contacto: form.get('contacto'),
      })
      navigate(`/c/${id}`, { replace: true })
    } catch (reason) {
      const code = errorCode(reason)
      setError(i18n.exists(`error.${code}`) ? code : 'unknown')
      setSending(false)
    }
  }

  return (
    <PublicPage>
      <img
        src="/logo.webp"
        alt="LashDoll 101"
        width={574}
        height={574}
        className="mx-auto w-56 rounded-full"
      />
      {!checking && (
        <>
          <h1 className="mt-6 text-center text-3xl font-semibold tracking-tight">
            {t('join.title')}
          </h1>
          <p className="mx-auto mt-2 max-w-xs text-center text-lg text-ink-soft">
            {t('join.text')}
          </p>
          <form onSubmit={submit} className="mt-7 flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 font-medium">
              {t('join.name')}
              <input
                name="nombre"
                required
                pattern=".*\S.*"
                maxLength={80}
                autoComplete="given-name"
                className="field font-normal"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-medium">
              {t('join.contact')}
              <input
                name="contacto"
                required
                maxLength={254}
                autoComplete="tel"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-invalid={error === 'invalid_contact'}
                aria-describedby={error ? 'join-error' : undefined}
                className="field font-normal"
              />
            </label>
            {error && (
              <p id="join-error" role="alert" className="text-rose-deep">
                {t(`error.${error}` as 'error.unknown')}
              </p>
            )}
            <button className="btn btn-primary mt-2" disabled={sending}>
              {sending ? t('join.sending') : t('join.submit')}
            </button>
          </form>
          <Link to="/pagar" className="link mt-5 self-center">
            {t('join.pay')}
          </Link>
        </>
      )}
    </PublicPage>
  )
}
