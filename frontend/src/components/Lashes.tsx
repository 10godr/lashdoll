const MAX = 40

/** El contador hecho pestañas: una por visita, repartidas sobre un párpado cerrado. */
export function Lashes({ count, className }: { count: number; className?: string }) {
  const total = Math.min(count, MAX)
  const lashes = Array.from({ length: total }, (_, i) => {
    // t recorre el párpado de -1 a 1; con pocas visitas las pestañas crecen desde el centro.
    const spread = Math.min(1, 0.25 + total / 14)
    const t = total === 1 ? 0 : (-1 + (2 * i) / (total - 1)) * spread
    const x = 120 + t * 96
    const y = 14 + (1 - t * t) * 30
    const length = 24 + Math.abs(t) * 12
    const tipX = x + t * length * 1.1
    const tipY = y + length * (1 - Math.abs(t) * 0.35)
    return `M${x} ${y} Q${x + t * 4} ${y + length * 0.7} ${tipX} ${tipY}`
  })
  return (
    <svg viewBox="0 0 240 78" fill="none" strokeLinecap="round" aria-hidden className={className}>
      <path d="M20 12 Q120 76 220 12" stroke="currentColor" strokeWidth="4" />
      {lashes.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength={1}
          className="lash"
          stroke="currentColor"
          strokeWidth="3.5"
          style={{ animationDelay: `${Math.min(i * 35, 500)}ms` }}
        />
      ))}
    </svg>
  )
}
