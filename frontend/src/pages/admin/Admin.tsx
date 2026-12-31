import { type ReactNode, useEffect } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router'
import { useLoad } from '../../lib/useLoad'
import { Clients } from './Clients'
import { ClientDetail } from './ClientDetail'
import { Home } from './Home'
import { SignIn } from './SignIn'
import { errorMessage } from './messages'
import { PaymentMethods } from './PaymentMethods'
import { QrCodes, QrFull } from './QrCodes'
import { Scan } from './Scan'

export type Session = { nombre: string; email: string }

export function AdminPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <Link to="/admin" className="link">
        Back to start
      </Link>
      <main>
        <h1 className="mt-2 mb-5 text-3xl font-semibold tracking-tight">{title}</h1>
        {children}
      </main>
    </div>
  )
}

export function Problem({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-4 py-6">
      <p className="text-lg">{errorMessage(error)}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  )
}

export default function Admin() {
  const { data: session, error, reload } = useLoad<Session>('/auth/me')

  // El panel está siempre en inglés, aunque la parte pública esté en español.
  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = 'en'
    // Instalada desde el panel, la app abre el panel; desde una tarjeta, abre esa tarjeta.
    const manifest = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
    manifest?.setAttribute('href', '/admin.webmanifest')
    return () => {
      document.documentElement.lang = previous
      manifest?.setAttribute('href', '/manifest.webmanifest')
    }
  }, [])

  if (error?.status === 401) return <SignIn onDone={reload} />
  if (error && !session) {
    return (
      <div className="mx-auto max-w-xl p-5">
        <Problem error={error} onRetry={reload} />
      </div>
    )
  }
  if (!session) return null
  return (
    <Routes>
      <Route index element={<Home session={session} onSignOut={reload} />} />
      <Route path="scan" element={<Scan />} />
      <Route path="clients" element={<Clients />} />
      <Route path="clients/:id" element={<ClientDetail />} />
      <Route path="payments" element={<PaymentMethods />} />
      <Route path="qr" element={<QrCodes />} />
      <Route path="qr/pay" element={<QrFull kind="pay" />} />
      <Route path="qr/join" element={<QrFull kind="join" />} />
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  )
}
