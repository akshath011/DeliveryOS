import { useEffect, useState } from "react"
import { api, errorMessage } from "@/services/api"

// Loads data from the API and reloads it whenever the path or the filters change.
export function useApi<T>(path: string, params?: Record<string, string | number | undefined>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(params ?? {})

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .get<T>(path, { params })
      .then((res) => {
        if (!cancelled) {
          setData(res.data)
          setError("")
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, key])

  return { data, error, loading }
}
