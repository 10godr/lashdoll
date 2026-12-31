import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { addVisit, type VisitResult } from '../../lib/api'
import { errorMessage } from './messages'
import { VisitAdded } from './VisitAdded'

const CARD = /\/c\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})/i

export function Scan() {
  const [result, setResult] = useState<VisitResult>()
  const [message, setMessage] = useState('')
  const [cameraError, setCameraError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // El lector avisa varias veces por segundo: solo se atiende un código a la vez.
  const busy = useRef(false)
  const camera = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Cada lector tiene su propio elemento: así, apagar uno no interfiere con el siguiente.
    const reader = document.createElement('div')
    reader.id = `reader-${crypto.randomUUID()}`
    reader.className = 'w-full'
    camera.current?.append(reader)
    const scanner = new Html5Qrcode(reader.id, {
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      verbose: false,
    })

    async function read(text: string) {
      if (busy.current) return
      busy.current = true
      try {
        const id = CARD.exec(text)?.[1]
        if (!id) {
          setMessage('That isn’t a client’s card. Ask them to open their LashDoll link.')
          return
        }
        setMessage('')
        setResult(await addVisit(id, 'qr_scan'))
      } catch (error) {
        setMessage(errorMessage(error))
      }
    }

    let closed = false
    async function start() {
      // Se cede el turno para no encender la cámara si la pantalla se cierra al instante.
      await Promise.resolve()
      if (closed) return false
      try {
        await scanner.start({ facingMode: 'environment' }, { fps: 12 }, read, undefined)
        return true
      } catch {
        setCameraError(true)
        return false
      }
    }
    const started = start()
    return () => {
      closed = true
      void started.then((running) => {
        if (running) return scanner.stop()
      }).finally(() => reader.remove())
    }
  }, [attempt])

  function scanNext() {
    setResult(undefined)
    setMessage('')
    busy.current = false
  }

  return (
    <main className="fixed inset-0 flex flex-col bg-ink text-white">
      <h1 className="sr-only">Scan client</h1>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {/* El vídeo conserva su proporción: si se estira o recorta, el lector no lee el código. */}
        <div
          ref={camera}
          className="absolute inset-0 flex flex-col justify-center"
        />
        {!cameraError && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-64 -translate-1/2 rounded-card border-4 border-white"
          />
        )}
      </div>
      <div className="flex flex-col items-center gap-3 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
        <p aria-live="assertive" className="max-w-sm text-xl">
          {cameraError
            ? 'The camera is off. Allow camera access for this site in your phone settings, then try again.'
            : message || 'Point at the code on the client’s phone'}
        </p>
        {cameraError && (
          <button
            type="button"
            className="btn w-full max-w-sm bg-white text-rose-deep"
            onClick={() => {
              setCameraError(false)
              setAttempt((n) => n + 1)
            }}
          >
            Try again
          </button>
        )}
        {message && !cameraError && (
          <button type="button" className="btn w-full max-w-sm bg-white text-rose-deep" onClick={scanNext}>
            Scan again
          </button>
        )}
        <div className="flex gap-6">
          <Link to="/admin/clients" className="link text-white focus-visible:outline-white">
            Add by hand
          </Link>
          <Link to="/admin" className="link text-white focus-visible:outline-white">
            Close
          </Link>
        </div>
      </div>
      {result && <VisitAdded result={result} next="Scan next client" onClose={scanNext} />}
    </main>
  )
}
