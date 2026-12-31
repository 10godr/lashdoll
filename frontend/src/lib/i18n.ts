import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'

const en = {
  join: {
    title: 'Your visits, on one card',
    text: 'Show it to Karla each time you get your lashes done.',
    name: 'Your name',
    contact: 'Phone or email',
    submit: 'Get my card',
    sending: 'Creating your card…',
    pay: 'Here to pay? See payment options',
  },
  card: {
    greeting: 'Hi, {{name}}',
    visits_one: 'visit',
    visits_other: 'visits',
    show: 'Show this code to Karla to add your visit',
    qr: 'Your personal code',
    pay: 'Pay Karla',
    keep: 'This link is yours and never expires. Bookmark it or send it to yourself.',
    share: 'Save my link',
    copied: 'Link copied',
  },
  pay: {
    title: 'Pay Karla',
    text: 'Choose how you want to pay.',
    copy: 'Copy',
    copied: 'Copied',
    open: 'Open {{name}}',
    card: 'Pay with card',
    empty: 'No payment options here yet. Ask Karla how to pay.',
  },
  retry: 'Try again',
  notFound: 'This page doesn’t exist',
  home: 'Go to the start',
  error: {
    invalid_contact: 'Check the phone or email. A US number has 10 digits.',
    already_registered: 'You already have a card. Ask Karla to send you your link.',
    too_many_attempts: 'Too many tries. Ask Karla to create your card.',
    customer_not_found: 'We can’t find this card. Ask Karla to send you your link.',
    network: 'No connection. Check your internet and try again.',
    unknown: 'Something went wrong. Try again in a moment.',
  },
}

const es: typeof en = {
  join: {
    title: 'Tus visitas, en una tarjeta',
    text: 'Muéstrasela a Karla cada vez que te hagas las pestañas.',
    name: 'Tu nombre',
    contact: 'Teléfono o correo',
    submit: 'Obtener mi tarjeta',
    sending: 'Creando tu tarjeta…',
    pay: '¿Vienes a pagar? Ver formas de pago',
  },
  card: {
    greeting: 'Hola, {{name}}',
    visits_one: 'visita',
    visits_other: 'visitas',
    show: 'Muéstrale este código a Karla para sumar tu visita',
    qr: 'Tu código personal',
    pay: 'Pagar a Karla',
    keep: 'Este enlace es tuyo y nunca caduca. Guárdalo en favoritos o envíatelo.',
    share: 'Guardar mi enlace',
    copied: 'Enlace copiado',
  },
  pay: {
    title: 'Pagar a Karla',
    text: 'Elige cómo quieres pagar.',
    copy: 'Copiar',
    copied: 'Copiado',
    open: 'Abrir {{name}}',
    card: 'Pagar con tarjeta',
    empty: 'Aún no hay formas de pago aquí. Pregúntale a Karla.',
  },
  retry: 'Intentar de nuevo',
  notFound: 'Esta página no existe',
  home: 'Ir al inicio',
  error: {
    invalid_contact: 'Revisa el teléfono o correo. Un número de EE. UU. tiene 10 dígitos.',
    already_registered: 'Ya tienes una tarjeta. Pídele tu enlace a Karla.',
    too_many_attempts: 'Demasiados intentos. Pídele a Karla que cree tu tarjeta.',
    customer_not_found: 'No encontramos esta tarjeta. Pídele tu enlace a Karla.',
    network: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.',
    unknown: 'Algo salió mal. Inténtalo en un momento.',
  },
}

const KEY = 'ld_lang'

function savedLanguage() {
  try {
    return localStorage.getItem(KEY) === 'es' ? 'es' : 'en'
  } catch {
    return 'en'
  }
}

export function setLanguage(language: 'en' | 'es') {
  try {
    localStorage.setItem(KEY, language)
  } catch {
    // Navegación privada: el idioma vale solo para esta visita.
  }
  void i18next.changeLanguage(language)
}

i18next.on('languageChanged', (language) => {
  document.documentElement.lang = language
})

void i18next.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: savedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})
