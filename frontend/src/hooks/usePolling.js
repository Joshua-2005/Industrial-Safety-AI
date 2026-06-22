import { useState, useEffect, useCallback, useRef } from 'react'
import api from '../lib/api'

/**
 * Polls an API endpoint at a fixed interval.
 * @param {string} url - endpoint path
 * @param {number} intervalMs - polling interval in ms
 * @param {boolean} enabled - whether to poll
 */
export function usePolling(url, intervalMs = 3000, enabled = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const timerRef = useRef(null)

  const fetch = useCallback(async () => {
    try {
      const res = await api.get(url)
      setData(res.data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => {
    if (!enabled) return
    fetch()
    timerRef.current = setInterval(fetch, intervalMs)
    return () => clearInterval(timerRef.current)
  }, [fetch, intervalMs, enabled])

  return { data, loading, error, refetch: fetch }
}

/**
 * Simple one-time data fetch hook.
 */
export function useFetch(url) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get(url)
      setData(res.data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => { fetch() }, [fetch])

  return { data, loading, error, refetch: fetch }
}

/**
 * Tracks the previous value of a variable.
 */
export function usePrevious(value) {
  const ref = useRef()
  useEffect(() => { ref.current = value })
  return ref.current
}
