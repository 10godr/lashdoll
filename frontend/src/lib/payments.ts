import type { PaymentMethod, PaymentType } from './api'

/** Ejemplos y ayuda para el formulario de Karla. */
export const PAYMENT_TYPES: Record<PaymentType, { label: string; field: string; hint: string }> = {
  cash_app: { label: 'Cash App', field: 'Your $cashtag', hint: 'Example: $yourname' },
  venmo: { label: 'Venmo', field: 'Your Venmo username', hint: 'Example: @yourname' },
  paypal: {
    label: 'PayPal',
    field: 'Your PayPal.Me name or email',
    hint: 'With a PayPal.Me name, clients get a button that opens PayPal.',
  },
  zelle: {
    label: 'Zelle',
    field: 'The phone or email you use with Zelle',
    hint: 'Zelle has no link to open. Clients copy this into their bank app.',
  },
  stripe: {
    label: 'Stripe',
    field: 'Your Stripe payment link',
    hint: 'It starts with https://',
  },
  other: { label: 'Other', field: 'What the client needs', hint: 'A username, a note or a link.' },
}

/** Enlace que abre la app de pago, o undefined si solo se puede copiar. */
export function paymentLink({ tipo, valor_o_url: value }: PaymentMethod): string | undefined {
  if (value.toLowerCase().startsWith('https://')) return value
  if (tipo === 'cash_app') return `https://cash.app/$${encodeURIComponent(value.slice(1))}`
  if (tipo === 'venmo') return `https://venmo.com/u/${encodeURIComponent(value.replace(/^@/, ''))}`
  if (tipo === 'paypal' && !value.includes('@')) {
    return `https://paypal.me/${encodeURIComponent(value)}`
  }
  return undefined
}
