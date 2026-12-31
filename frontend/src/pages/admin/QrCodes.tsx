import { Link } from 'react-router'
import { Qr } from '../../components/Qr'
import { AdminPage } from './Admin'

const CODES = {
  join: {
    path: '/',
    label: 'Counter QR',
    title: 'Get your LashDoll card',
    text: 'Scan with your phone camera',
  },
  pay: { path: '/pagar', label: 'Payment QR', title: 'Pay Karla', text: 'Scan to see how to pay' },
}

/** Un QR a pantalla completa, para enseñarlo o imprimirlo. */
export function QrFull({ kind }: { kind: keyof typeof CODES }) {
  const code = CODES[kind]
  return (
    <main className="flex min-h-dvh flex-col items-center bg-white px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
      <div className="my-auto flex w-full max-w-md flex-col items-center">
        <img src="/logo.webp" alt="LashDoll 101" className="size-28 rounded-full" />
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">{code.title}</h1>
        <p className="mt-1 text-xl">{code.text}</p>
        <Qr value={window.location.origin + code.path} label={code.label} className="mt-4" />
      </div>
      <div className="flex gap-3 print:hidden">
        <button type="button" className="btn btn-quiet" onClick={() => window.print()}>
          Print
        </button>
        <Link to="/admin" className="btn btn-primary">
          Close
        </Link>
      </div>
    </main>
  )
}

export function QrCodes() {
  return (
    <AdminPage title="Your 3 QR codes">
      <section className="card p-5">
        <h2 className="text-xl font-semibold">Counter QR</h2>
        <p className="mt-1 text-lg">
          For new clients. Print it and leave it where they can see it. They scan it, type their
          name, and get their card.
        </p>
        <Link to="/admin/qr/join" className="btn btn-quiet mt-4">
          Open counter QR
        </Link>
      </section>
      <section className="card mt-3 p-5">
        <h2 className="text-xl font-semibold">Payment QR</h2>
        <p className="mt-1 text-lg">
          For getting paid. The client scans it and sees all the ways to pay you.
        </p>
        <Link to="/admin/qr/pay" className="btn btn-quiet mt-4">
          Open payment QR
        </Link>
      </section>
      <section className="mt-6 px-1">
        <h2 className="text-xl font-semibold">Each client’s own QR</h2>
        <p className="mt-1 text-lg">
          It’s on their phone, on their card. You scan it with the big Scan client button to add a
          visit. If anyone else scans it, they only see the card. Nothing is added.
        </p>
      </section>
    </AdminPage>
  )
}
