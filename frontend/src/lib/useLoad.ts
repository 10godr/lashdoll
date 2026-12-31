import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from './api'

type State<T> = { path: string; data?: T; error?: ApiError }

/** Carga una ruta de la API y expone sus tres estados: cargando, error y datos. */
export function useLoad<T>(path: string) {
  const [state, setState] = useState<State<T>>({ path })
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    api<T>(path).then(
      (data) => current && setState({ path, data }),
      // Si falla una recarga, se siguen mostrando los datos que ya había.
      (error) => current && setState((old) => ({ path, error, data: old.data })),
    )
    return () => {
      current = false
    }
  }, [path, round])

  const reload = useCallback(() => setRound((n) => n + 1), [])
  return { data: state.data, error: state.error, reload }
}
