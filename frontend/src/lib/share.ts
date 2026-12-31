export const cardUrl = (id: string) => `${window.location.origin}/c/${id}`

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/** Abre el menú de compartir del teléfono; si no existe, copia. Devuelve true si copió. */
export async function shareLink(url: string, text: string): Promise<boolean> {
  if (navigator.share) {
    try {
      await navigator.share({ url, text })
      return false
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
    }
  }
  return copyText(url)
}
