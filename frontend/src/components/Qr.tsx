import { QRCodeSVG } from 'qrcode.react'

/** Negro sobre blanco y con margen, para que cualquier cámara lo lea a la primera. */
export function Qr({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <QRCodeSVG
      value={value}
      title={label}
      level="M"
      marginSize={2}
      bgColor="#ffffff"
      fgColor="#1a0c0f"
      className={`h-auto w-full ${className ?? ''}`}
    />
  )
}
