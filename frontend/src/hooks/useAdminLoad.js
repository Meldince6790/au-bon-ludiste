import { useCallback, useEffect, useRef, useState } from 'react'

// Le chargement initial démarre avec loading=true. Les suivants sont déclenchés
// par les actions de l'utilisateur, avec le filtre choisi au moment de l'action.
export function useAdminLoad(fetchData, applyData) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestId = useRef(0)

  const load = useCallback(async (filter) => {
    const id = ++requestId.current
    try {
      const data = await fetchData(filter)
      if (id === requestId.current) {
        applyData(data)
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(err.message)
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false)
      }
    }
  }, [fetchData, applyData])

  useEffect(() => {
    load()
    return () => {
      // Invalide aussi les réponses en attente au démontage de la section.
      requestId.current += 1
    }
  }, [load])

  function reload(filter) {
    setLoading(true)
    setError('')
    return load(filter)
  }

  return { loading, error, setError, reload }
}
