import { type FormEvent, useState } from 'react'
import { type AdminPaymentMethod, api, type PaymentType } from '../../lib/api'
import { PAYMENT_TYPES } from '../../lib/payments'
import { useLoad } from '../../lib/useLoad'
import { AdminPage, Problem } from './Admin'
import { errorMessage } from './messages'

const PATH = '/admin/payment-methods'

function MethodForm(props: {
  method?: AdminPaymentMethod
  order: number
  onDone: () => void
  onCancel: () => void
}) {
  const { method, order, onDone, onCancel } = props
  const [type, setType] = useState<PaymentType>(method?.tipo ?? 'cash_app')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const help = PAYMENT_TYPES[type]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSending(true)
    setError('')
    try {
      await api(method ? `${PATH}/${method.id}` : PATH, method ? 'PUT' : 'POST', {
        nombre: type === 'other' ? form.get('nombre') : help.label,
        tipo: type,
        valor_o_url: form.get('valor'),
        orden: method?.orden ?? order,
        activo: method?.activo ?? true,
      })
      onDone()
    } catch (reason) {
      setError(errorMessage(reason))
      setSending(false)
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 p-5">
      <label className="flex flex-col gap-1.5 font-medium">
        How they pay
        <select
          value={type}
          onChange={(event) => setType(event.target.value as PaymentType)}
          className="field font-normal"
        >
          {Object.entries(PAYMENT_TYPES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {type === 'other' && (
        <label className="flex flex-col gap-1.5 font-medium">
          Name clients will see
          <input
            name="nombre"
            required
            maxLength={60}
            defaultValue={method?.tipo === 'other' ? method.nombre : ''}
            className="field font-normal"
          />
        </label>
      )}
      <label className="flex flex-col gap-1.5 font-medium">
        {help.field}
        <input
          name="valor"
          required
          maxLength={300}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          defaultValue={method?.valor_o_url}
          aria-describedby="valor-help"
          className="field font-normal"
        />
        <span id="valor-help" className="font-normal text-ink-soft">
          {help.hint}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-rose-deep">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={sending}>
        {sending ? 'Saving…' : 'Save'}
      </button>
      <button type="button" className="link self-center" onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}

export function PaymentMethods() {
  const { data, error, reload } = useLoad<AdminPaymentMethod[]>(PATH)
  const [editing, setEditing] = useState<number | 'new'>()
  const [failed, setFailed] = useState('')

  const done = () => {
    setEditing(undefined)
    reload()
  }

  async function toggle({ id, ...method }: AdminPaymentMethod) {
    setFailed('')
    try {
      await api(`${PATH}/${id}`, 'PUT', { ...method, activo: !method.activo })
      reload()
    } catch (reason) {
      setFailed(errorMessage(reason))
    }
  }

  return (
    <AdminPage title="Payment methods">
      <p className="mb-5 text-lg text-ink-soft">
        Clients see the visible ones when they scan your payment QR.
      </p>
      {error && !data && <Problem error={error} onRetry={reload} />}
      {data?.length === 0 && editing !== 'new' && (
        <p className="mb-5 text-lg">None yet. Add the first one so clients can pay you.</p>
      )}
      {failed && (
        <p role="alert" className="mb-3 text-rose-deep">
          {failed}
        </p>
      )}
      <ul className="flex flex-col gap-3" aria-busy={!data}>
        {data?.map((method) => (
          <li key={method.id}>
            {editing === method.id ? (
              <MethodForm
                method={method}
                order={method.orden}
                onDone={done}
                onCancel={() => setEditing(undefined)}
              />
            ) : (
              <div className="card p-5">
                <h2 className="text-xl font-semibold">{method.nombre}</h2>
                <p className="break-words text-ink-soft">{method.valor_o_url}</p>
                <p className="mt-1">{method.activo ? 'Visible to clients' : 'Hidden from clients'}</p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    className="btn btn-quiet btn-small"
                    aria-label={`Edit ${method.nombre}`}
                    onClick={() => setEditing(method.id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet btn-small"
                    aria-label={`${method.activo ? 'Hide' : 'Show'} ${method.nombre}`}
                    onClick={() => toggle(method)}
                  >
                    {method.activo ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            )}
          </li>
        )) ?? (!error && <li className="skeleton h-36" />)}
      </ul>
      {data &&
        (editing === 'new' ? (
          <div className="mt-3">
            <MethodForm order={data.length} onDone={done} onCancel={() => setEditing(undefined)} />
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary mt-5 w-full"
            onClick={() => setEditing('new')}
          >
            Add payment method
          </button>
        ))}
    </AdminPage>
  )
}
