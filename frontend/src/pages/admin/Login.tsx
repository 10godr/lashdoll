import { type FormEvent, useState } from 'react'
import { api } from '../../lib/api'
import { errorMessage } from './messages'

export function Login({ onDone }: { onDone: () => void }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError('')
    try {
      await api('/auth/login', 'POST', {
        email: form.get('email'),
        password: form.get('password'),
      })
      onDone()
    } catch (reason) {
      setError(errorMessage(reason))
      setSending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-8">
      <img src="/logo.webp" alt="LashDoll 101" className="mx-auto size-36 rounded-full" />
      <h1 className="mt-5 text-center text-3xl font-semibold tracking-tight">Sign in</h1>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 font-medium">
          Email
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            className="field font-normal"
          />
        </label>
        <label className="flex flex-col gap-1.5 font-medium">
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="field font-normal"
          />
        </label>
        {error && (
          <p role="alert" className="text-rose-deep">
            {error}
          </p>
        )}
        <button className="btn btn-primary mt-2" disabled={sending}>
          {sending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
