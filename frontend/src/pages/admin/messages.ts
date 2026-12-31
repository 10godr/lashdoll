import { ApiError } from '../../lib/api'

const MESSAGES: Record<string, string> = {
  network: 'No connection. Check your internet and try again.',
  invalid_credentials: 'That email or password isn’t right.',
  too_many_attempts: 'Too many tries. Wait 15 minutes and try again.',
  invalid_contact: 'Check the phone or email. A US number has 10 digits.',
  already_registered: 'This phone or email already has a card. Search for it in Clients.',
  customer_not_found: 'This card doesn’t exist.',
  invalid_payment_link: 'That needs to be a link starting with https://',
  invalid_email: 'Check the email address.',
  wrong_code: 'That code isn’t right. Check the 6 numbers.',
  code_expired: 'That code no longer works. Go back and ask for a new one.',
  email_failed: 'We couldn’t send the code. Try again in a few minutes.',
  not_authenticated: 'You’re signed out. Reload the page to sign in.',
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'visit_too_soon') {
      const minutes = Math.ceil(Number(error.data.retry_after_seconds) / 60)
      const unit = minutes === 1 ? 'minute' : 'minutes'
      return `${error.data.nombre} already got this visit. You can add another in ${minutes} ${unit}.`
    }
    if (MESSAGES[error.code]) return MESSAGES[error.code]
  }
  return 'Something went wrong. Try again in a moment.'
}
