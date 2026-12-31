import { useEffect, useRef, useState } from 'react'
import { Lashes } from '../../components/Lashes'
import { api, type Customer, type VisitResult } from '../../lib/api'
import { celebrate } from '../../lib/feedback'
import { errorMessage } from './messages'

/** Confirmación a pantalla completa después de sumar una visita. */
export function VisitAdded(props: { result: VisitResult; next: string; onClose: () => void }) {
  const { result, next, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [undone, setUndone] = useState<Customer>()
  const [error, setError] = useState('')
  const customer = undone ?? result.customer
  const count = customer.visitas_actuales

  useEffect(() => {
    dialog.current?.showModal()
    celebrate()
  }, [])

  async function undo() {
    setError('')
    try {
      setUndone(await api<Customer>(`/visits/${result.visit_id}/undo`, 'POST'))
    } catch (reason) {
      setError(errorMessage(reason))
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="visit-title"
      className="celebrate m-0 size-full max-h-none max-w-none bg-rose text-white"
    >
      <div className="mx-auto flex min-h-full max-w-md flex-col items-center px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <div className="my-auto flex w-full flex-col items-center py-6">
          <h2 id="visit-title" className="text-3xl font-semibold break-words" aria-live="polite">
            {undone ? 'Visit removed' : 'Visit added'}
          </h2>
          <p className="mt-1 max-w-full text-2xl break-words">{customer.nombre}</p>
          <p key={count} className="count-pop mt-6 text-9xl leading-none font-semibold tabular-nums">
            {count}
          </p>
          <p className="mt-1 text-xl">{count === 1 ? 'visit' : 'visits'}</p>
          <Lashes key={`l${count}`} count={count} className="mt-5 w-72 max-w-full" />
        </div>
        {error && (
          <p role="alert" className="mb-3">
            {error}
          </p>
        )}
        <button
          type="button"
          autoFocus
          onClick={() => dialog.current?.close()}
          className="btn w-full bg-white text-rose-deep focus-visible:outline-white"
        >
          {next}
        </button>
        {!undone && (
          <button
            type="button"
            onClick={undo}
            className="mt-2 min-h-12 px-4 underline underline-offset-4 focus-visible:outline-white"
          >
            Undo this visit
          </button>
        )}
      </div>
    </dialog>
  )
}
