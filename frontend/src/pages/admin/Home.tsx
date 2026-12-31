import { useState } from 'react'
import { Link } from 'react-router'
import { Lashes } from '../../components/Lashes'
import { api } from '../../lib/api'
import { unlockSound } from '../../lib/feedback'
import type { Session } from './Admin'
import { errorMessage } from './messages'

export function Home({ session, onSignOut }: { session: Session; onSignOut: () => void }) {
  const [error, setError] = useState('')

  async function signOut() {
    try {
      await api('/auth/logout', 'POST')
      onSignOut()
    } catch (reason) {
      setError(errorMessage(reason))
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center gap-3">
        <img src="/logo.webp" alt="LashDoll 101" className="size-14 rounded-full" />
        <h1 className="text-2xl font-semibold">Hi, {session.nombre}</h1>
      </header>

      <Link
        to="/admin/scan"
        onClick={unlockSound}
        className="btn btn-primary mt-6 min-h-64 flex-col gap-4 rounded-card"
      >
        <Lashes count={9} className="w-44" />
        <span className="text-4xl font-semibold tracking-tight">SCAN CLIENT</span>
        <span className="text-lg font-normal">Adds 1 visit to their card</span>
      </Link>

      <Link to="/admin/clients" className="btn btn-quiet mt-3 min-h-20 text-xl">
        Add visit or client by hand
      </Link>
      <Link to="/admin/qr/pay" className="btn btn-quiet mt-3 min-h-20 text-xl">
        Show payment QR
      </Link>

      <nav className="mt-auto flex flex-wrap items-center justify-between gap-x-5 pt-8">
        <Link to="/admin/payments" className="link">
          Payment methods
        </Link>
        <Link to="/admin/qr" className="link">
          Your 3 QR codes
        </Link>
        <button type="button" onClick={signOut} className="link">
          Sign out
        </button>
      </nav>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
