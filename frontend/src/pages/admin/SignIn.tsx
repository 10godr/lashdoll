import { type FormEvent, type ReactNode, useState } from 'react'
import { api } from '../../lib/api'
import { errorMessage } from './messages'

const MIN_PASSWORD = 10

/** Formulario con envío, estado de espera y error. */
function AuthForm(props: {
  title: string
  text?: string
  submit: string
  sending: string
  onSubmit: (form: FormData) => Promise<void>
  children: ReactNode
}) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      await props.onSubmit(new FormData(event.currentTarget))
    } catch (reason) {
      setError(errorMessage(reason))
      setSending(false)
    }
  }

  return (
    <>
      <h1 className="mt-5 text-center text-3xl font-semibold tracking-tight">{props.title}</h1>
      {props.text && <p className="mt-2 text-center text-lg text-ink-soft">{props.text}</p>}
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {props.children}
        {error && (
          <p role="alert" className="text-rose-deep">
            {error}
          </p>
        )}
        <button className="btn btn-primary mt-2" disabled={sending}>
          {sending ? props.sending : props.submit}
        </button>
      </form>
    </>
  )
}

const label = 'flex flex-col gap-1.5 font-medium'

function Email() {
  return (
    <label className={label}>
      Email
      <input
        name="email"
        type="email"
        required
        maxLength={254}
        autoComplete="username"
        className="field font-normal"
      />
    </label>
  )
}

export function SignIn({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<'login' | 'signup' | 'code'>('login')
  const [signupId, setSignupId] = useState('')

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-8">
      <img src="/logo.webp" alt="LashDoll 101" className="mx-auto size-36 rounded-full" />

      {step === 'login' && (
        <AuthForm
          key="login"
          title="Sign in"
          submit="Sign in"
          sending="Signing in…"
          onSubmit={async (form) => {
            await api('/auth/login', 'POST', Object.fromEntries(form))
            onDone()
          }}
        >
          <Email />
          <label className={label}>
            Password
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="field font-normal"
            />
          </label>
        </AuthForm>
      )}

      {step === 'signup' && (
        <AuthForm
          key="signup"
          title="Create account or reset password"
          text="We email a code to the site manager. You’ll need it in the next step."
          submit="Send code"
          sending="Sending code…"
          onSubmit={async (form) => {
            const { signup_id } = await api<{ signup_id: string }>(
              '/auth/signup',
              'POST',
              Object.fromEntries(form),
            )
            setSignupId(signup_id)
            setStep('code')
          }}
        >
          <label className={label}>
            Your name
            <input
              name="nombre"
              required
              pattern=".*\S.*"
              maxLength={80}
              autoComplete="given-name"
              className="field font-normal"
            />
          </label>
          <Email />
          <label className={label}>
            New password
            <input
              name="password"
              type="password"
              required
              minLength={MIN_PASSWORD}
              maxLength={200}
              autoComplete="new-password"
              aria-describedby="password-help"
              className="field font-normal"
            />
            <span id="password-help" className="font-normal text-ink-soft">
              At least {MIN_PASSWORD} characters
            </span>
          </label>
        </AuthForm>
      )}

      {step === 'code' && (
        <AuthForm
          key="code"
          title="Enter the code"
          text="Ask the site manager for the 6 numbers we just emailed. They work for 15 minutes."
          submit="Confirm"
          sending="Checking…"
          onSubmit={async (form) => {
            await api('/auth/signup/confirm', 'POST', {
              signup_id: signupId,
              code: form.get('code'),
            })
            onDone()
          }}
        >
          <label className={label}>
            Code
            <input
              name="code"
              required
              autoFocus
              inputMode="numeric"
              pattern="\s*[0-9]{6}\s*"
              title="6 numbers"
              autoComplete="one-time-code"
              className="field text-center text-2xl font-medium tracking-[0.3em] tabular-nums"
            />
          </label>
        </AuthForm>
      )}

      <button
        type="button"
        className="link mt-4 self-center"
        onClick={() => setStep(step === 'login' || step === 'code' ? 'signup' : 'login')}
      >
        {step === 'login'
          ? 'Create account or reset password'
          : step === 'code'
            ? 'Get a new code'
            : 'Back to sign in'}
      </button>
    </main>
  )
}
