import { useCallback, useEffect, useRef, useState } from 'react'

const DEFAULT_WS_URL =
  import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/monitoring'

export function useWebSocket({ url = DEFAULT_WS_URL, onMessage, enabled = true } = {}) {
  const [status, setStatus] = useState('disconnected') // connecting | connected | disconnected | error
  const [lastMessageAt, setLastMessageAt] = useState(null)
  const [reconnectAttempt, setReconnectAttempt] = useState(0)

  const wsRef = useRef(null)
  const reconnectTimerRef = useRef(null)
  const attemptRef = useRef(0)
  const onMessageRef = useRef(onMessage)
  const mountedRef = useRef(true)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  const clearReconnectTimer = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }, [])

  const connect = useCallback(() => {
    if (!enabled || !mountedRef.current) return
    clearReconnectTimer()

    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return
    }

    setStatus('connecting')
    try {
      const ws = new WebSocket(url)
      wsRef.current = ws

      ws.onopen = () => {
        if (!mountedRef.current) return
        attemptRef.current = 0
        setReconnectAttempt(0)
        setStatus('connected')
      }

      ws.onmessage = (event) => {
        if (!mountedRef.current) return
        setLastMessageAt(new Date().toISOString())
        try {
          const parsed = JSON.parse(event.data)
          onMessageRef.current?.(parsed)
        } catch {
          // Ignore malformed non-JSON frames safely
        }
      }

      ws.onerror = () => {
        if (!mountedRef.current) return
        setStatus('error')
      }

      ws.onclose = () => {
        if (!mountedRef.current) return
        setStatus('disconnected')
        wsRef.current = null

        const nextAttempt = attemptRef.current + 1
        attemptRef.current = nextAttempt
        setReconnectAttempt(nextAttempt)
        const delayMs = Math.min(15000, 1000 * Math.pow(1.6, Math.min(nextAttempt, 6)))
        reconnectTimerRef.current = setTimeout(() => {
          connect()
        }, delayMs)
      }
    } catch {
      setStatus('error')
    }
  }, [clearReconnectTimer, enabled, url])

  useEffect(() => {
    mountedRef.current = true
    if (enabled) {
      connect()
    }
    return () => {
      mountedRef.current = false
      clearReconnectTimer()
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [clearReconnectTimer, connect, enabled])

  const sendJson = useCallback((payload) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload))
      return true
    }
    return false
  }, [])

  return {
    status,
    lastMessageAt,
    reconnectAttempt,
    reconnect: connect,
    sendJson,
  }
}
