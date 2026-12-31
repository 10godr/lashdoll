import { type FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { addVisit, api, type Customer, type VisitResult } from '../../lib/api'
import { unlockSound } from '../../lib/feedback'
import { useLoad } from '../../lib/useLoad'
import { AdminPage, Problem } from './Admin'
import { errorMessage } from './messages'
import { VisitAdded } from './VisitAdded'

function NewClient({ onAdded, onCancel }: { onAdded: (r: VisitResult) => void; onCancel: () => void }) {
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    unlockSound()
    setSending(true)
    setError('')
    try {
      const customer = await api<Customer>('/admin/customers', 'POST', {
        nombre: form.get('nombre'),
        contacto: form.get('contacto'),
      })
      onAdded(await addVisit(customer.id, 'manual'))
    } catch (reason) {
      setError(errorMessage(reason))
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="card mb-6 flex flex-col gap-4 p-5">
      <h2 className="text-xl font-semibold">New client</h2>
      <label className="flex flex-col gap-1.5 font-medium">
        Name
        <input
          name="nombre"
          required
          pattern=".*\S.*"
          maxLength={80}
          autoFocus
          autoComplete="off"
          className="field font-normal"
        />
      </label>
      <label className="flex flex-col gap-1.5 font-medium">
        Phone or email
        <input
          name="contacto"
          required
          maxLength={254}
          autoComplete="off"
          autoCapitalize="none"
          className="field font-normal"
        />
      </label>
      {error && (
        <p role="alert" className="text-rose-deep">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={sending}>
        {sending ? 'Saving…' : 'Save and add 1 visit'}
      </button>
      <button type="button" className="link self-center" onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}

export function Clients() {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [sending, setSending] = useState('')
  const [result, setResult] = useState<VisitResult>()
  const [failed, setFailed] = useState({ id: '', message: '' })
  const { data, error, reload } = useLoad<Customer[]>(
    `/admin/customers?q=${encodeURIComponent(query)}`,
  )

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250)
    return () => clearTimeout(timer)
  }, [text])

  async function add(id: string) {
    unlockSound()
    setSending(id)
    setFailed({ id: '', message: '' })
    try {
      setResult(await addVisit(id, 'manual'))
    } catch (reason) {
      setFailed({ id, message: errorMessage(reason) })
    }
    setSending('')
  }

  return (
    <AdminPage title="Clients">
      {creating ? (
        <NewClient
          onCancel={() => setCreating(false)}
          onAdded={(added) => {
            setCreating(false)
            setResult(added)
          }}
        />
      ) : (
        <button type="button" className="btn btn-primary w-full" onClick={() => setCreating(true)}>
          New client
        </button>
      )}
      <label className="mt-5 flex flex-col gap-1.5 font-medium">
        Find by name, phone or email
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoComplete="off"
          className="field font-normal"
        />
      </label>

      {error ? (
        <Problem error={error} onRetry={reload} />
      ) : data?.length === 0 ? (
        <p className="py-8 text-lg text-ink-soft">
          {query ? `No client matches “${query}”.` : 'No clients yet. The first one will show here.'}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-petal" aria-busy={!data}>
          {data?.map((customer) => (
            <li key={customer.id} className="py-3">
              <div className="flex items-center gap-3">
                <Link
                  to={`/admin/clients/${customer.id}`}
                 
                  className="min-w-0 flex-1 rounded-field py-1"
                >
                  <span className="block truncate text-xl font-medium">{customer.nombre}</span>
                  <span className="block truncate text-ink-soft">
                    {customer.visitas_actuales}{' '}
                    {customer.visitas_actuales === 1 ? 'visit' : 'visits'},{' '}
                    {customer.telefono ?? customer.email}
                  </span>
                </Link>
                <button
                  type="button"
                  className="btn btn-quiet btn-small shrink-0"
                  disabled={sending === customer.id}
                  aria-label={`Add 1 visit to ${customer.nombre}`}
                  onClick={() => add(customer.id)}
                >
                  Add visit
                </button>
              </div>
              {failed.id === customer.id && (
                <p role="alert" className="mt-1 text-rose-deep">
                  {failed.message}
                </p>
              )}
            </li>
          )) ?? [0, 1, 2].map((n) => <li key={n} className="skeleton my-3 h-14" />)}
        </ul>
      )}
      {data?.length === 50 && (
        <p className="py-3 text-ink-soft">Showing the 50 most recent. Search to find the rest.</p>
      )}
      {result && (
        <VisitAdded
          result={result}
          next="Done"
          onClose={() => {
            setResult(undefined)
            reload()
          }}
        />
      )}
    </AdminPage>
  )
}
