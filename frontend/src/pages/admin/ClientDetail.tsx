import { useState } from 'react'
import { useParams } from 'react-router'
import type { Customer, Visit } from '../../lib/api'
import { cardUrl, shareLink } from '../../lib/share'
import { useLoad } from '../../lib/useLoad'
import { AdminPage, Problem } from './Admin'

const formatDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' })

export function ClientDetail() {
  const { id = '' } = useParams()
  const customer = useLoad<Customer>(`/admin/customers/${id}`)
  const visits = useLoad<Visit[]>(`/admin/customers/${id}/visits`)
  const [copied, setCopied] = useState(false)
  const error = customer.error ?? visits.error
  const client = customer.data

  if (error) {
    return (
      <AdminPage title="Client">
        <Problem
          error={error}
          onRetry={() => {
            customer.reload()
            visits.reload()
          }}
        />
      </AdminPage>
    )
  }

  return (
    <AdminPage title={client?.nombre ?? 'Client'}>
      <p className="text-lg break-words">{client?.telefono ?? client?.email ?? '\u00a0'}</p>
      <button
        type="button"
        className="btn btn-primary mt-5 w-full"
        onClick={async () =>
          setCopied(await shareLink(cardUrl(id), 'Here is your LashDoll card:'))
        }
      >
        {copied ? 'Link copied' : 'Send them their card link'}
      </button>
      <a href={`/c/${id}`} target="_blank" rel="noreferrer" className="link mt-1">
        See their card (new tab)
      </a>

      <h2 className="mt-8 text-xl font-semibold">
        Visits{client && `: ${client.visitas_actuales}`}
      </h2>
      {visits.data?.length === 0 ? (
        <p className="py-4 text-ink-soft">No visits yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-petal" aria-busy={!visits.data}>
          {visits.data?.map((visit) => (
            <li key={visit.id} className="flex justify-between gap-4 py-3">
              <span className={visit.anulada_at ? 'text-ink-soft line-through' : ''}>
                {formatDate.format(new Date(visit.timestamp))}
              </span>
              <span className="text-ink-soft">
                {visit.anulada_at ? 'Undone' : visit.metodo === 'qr_scan' ? 'Scanned' : 'By hand'}
              </span>
            </li>
          )) ?? <li className="skeleton my-3 h-10" />}
        </ul>
      )}
    </AdminPage>
  )
}
