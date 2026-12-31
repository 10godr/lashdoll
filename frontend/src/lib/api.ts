export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly data: Record<string, unknown> = {},
  ) {
    super(code)
  }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network')
  }
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(response.status, data.code ?? 'unknown', data)
  return data as T
}

export const errorCode = (error: unknown) => (error instanceof ApiError ? error.code : 'unknown')

export type Card = { id: string; nombre: string; visitas: number }
export type Customer = {
  id: string
  nombre: string
  telefono: string | null
  email: string | null
  visitas_actuales: number
  created_at: string
}
export type Visit = {
  id: number
  metodo: 'qr_scan' | 'manual'
  timestamp: string
  anulada_at: string | null
}
export type VisitResult = { visit_id: number; customer: Customer }
export type PaymentType = 'cash_app' | 'venmo' | 'paypal' | 'zelle' | 'stripe' | 'other'
export type PaymentMethod = {
  id: number
  nombre: string
  tipo: PaymentType
  valor_o_url: string
}
export type AdminPaymentMethod = PaymentMethod & { orden: number; activo: boolean }

export const addVisit = (customer_id: string, metodo: Visit['metodo']) =>
  api<VisitResult>('/visits', 'POST', { customer_id, metodo })
