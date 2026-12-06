import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { api } from '../services/api'
import { useWebSocket } from '../hooks/useWebSocket'

const MonitoringContext = createContext(null)

export function MonitoringProvider({ children }) {
  const [health, setHealth] = useState(null)
  const [settings, setSettings] = useState(null)
  const [dataSourceMode, setDataSourceModeState] = useState('hardware')
  const [sensors, setSensors] = useState([])
  const [pipelines, setPipelines] = useState([])
  const [readings, setReadings] = useState([])
  const [alerts, setAlerts] = useState([])
  const [latestByDevice, setLatestByDevice] = useState({})
  const [selectedDeviceId, setSelectedDeviceId] = useState('')
  const [activityLog, setActivityLog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastSyncAt, setLastSyncAt] = useState(null)

  const modeRef = useRef(dataSourceMode)
  useEffect(() => {
    modeRef.current = dataSourceMode
  }, [dataSourceMode])

  const appendActivity = useCallback((entry) => {
    setActivityLog((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      },
      ...prev.slice(0, 29),
    ])
  }, [])

  const fetchAll = useCallback(
    async (explicitMode) => {
      setError(null)
      try {
        const [healthRes, settingsRes] = await Promise.all([
          api.getHealth(),
          api.getSettings(),
        ])
        setHealth(healthRes)
        setSettings(settingsRes)

        const activeMode =
          explicitMode || settingsRes?.data_source_mode || healthRes?.data_source_mode || 'hardware'
        setDataSourceModeState(activeMode)
        modeRef.current = activeMode

        const [sensorsRes, pipelinesRes, readingsRes, alertsRes] =
          await Promise.all([
            api.getSensors({ data_source: activeMode }),
            api.getPipelines({ data_source: activeMode }),
            api.getReadings({ data_source: activeMode, limit: 60 }),
            api.getAlerts({ data_source: activeMode, limit: 50 }),
          ])

        const sensorList = sensorsRes?.items || sensorsRes || []
        const pipelineList = pipelinesRes?.items || pipelinesRes || []
        const readingList = readingsRes?.items || readingsRes || []
        const alertList = alertsRes?.items || alertsRes || []

        setSensors(sensorList)
        setPipelines(pipelineList)
        setReadings(readingList)
        setAlerts(alertList)

        setLatestByDevice((prev) => {
          const next = { ...prev }
          for (const r of readingList) {
            if (!next[r.device_id] || new Date(r.timestamp) > new Date(next[r.device_id].timestamp)) {
              next[r.device_id] = r
            }
          }
          return next
        })

        setSelectedDeviceId((prev) => {
          if (prev && sensorList.some((s) => s.device_id === prev)) return prev
          return sensorList[0]?.device_id || ''
        })

        setLastSyncAt(new Date().toISOString())
      } catch (err) {
        setError(err.message || 'Failed to synchronize with AquaSentinel backend')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  // Periodic heartbeat/stale refresh every 10s so disconnected devices are detected accurately
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const sensorsRes = await api.getSensors({ data_source: modeRef.current })
        setSensors(sensorsRes?.items || sensorsRes || [])
      } catch {
        // Handled by main fetch / WS indicators
      }
    }, 10000)
    return () => clearInterval(interval)
  }, [])

  const handleWsMessage = useCallback(
    (payload) => {
      if (!payload || !payload.event) return

      if (payload.event === 'reading_processed' && payload.data) {
        const packet = payload.data
        // Never mix demo and real sensor readings
        if (packet.data_source && packet.data_source !== modeRef.current) {
          return
        }

        setReadings((prev) => [packet, ...prev].slice(0, 100))
        setLatestByDevice((prev) => ({
          ...prev,
          [packet.device_id]: packet,
        }))

        setSensors((prev) =>
          prev.map((s) =>
            s.device_id === packet.device_id
              ? {
                  ...s,
                  is_online: true,
                  is_stale: false,
                  last_seen_at: packet.received_at || packet.timestamp,
                  last_classification: packet.classification,
                  last_rms: packet.features?.rms ?? s.last_rms,
                }
              : s
          )
        )

        if (payload.alert) {
          setAlerts((prev) => {
            const exists = prev.some((a) => a.id === payload.alert.id)
            return exists ? prev : [payload.alert, ...prev]
          })
          appendActivity({
            type: 'alert',
            label: `${payload.alert.classification} event on ${packet.device_id}`,
            detail: payload.alert.reason,
            data_source: packet.data_source,
          })
        } else {
          appendActivity({
            type: 'reading',
            label: `Batch ingested from ${packet.device_id}`,
            detail: `RMS ${Number(packet.features?.rms || 0).toFixed(4)} • ${packet.classification}`,
            data_source: packet.data_source,
          })
        }
        setLastSyncAt(new Date().toISOString())
      } else if (payload.event === 'alert_updated' && payload.data) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === payload.data.id ? payload.data : a))
        )
        appendActivity({
          type: 'alert_update',
          label: `Alert #${payload.data.id} updated`,
          detail: `Status: ${payload.data.investigation_status}`,
          data_source: payload.data.data_source,
        })
      } else if (payload.event === 'mode_changed' && payload.data) {
        const nextMode = payload.data.data_source_mode
        if (nextMode && nextMode !== modeRef.current) {
          fetchAll(nextMode)
        }
      }
    },
    [appendActivity, fetchAll]
  )

  const ws = useWebSocket({
    onMessage: handleWsMessage,
    enabled: true,
  })

  const switchDataSourceMode = useCallback(
    async (mode) => {
      setLoading(true)
      try {
        await api.updateSettings({ data_source_mode: mode })
        setLatestByDevice({})
        setReadings([])
        setAlerts([])
        setSensors([])
        await fetchAll(mode)
        appendActivity({
          type: 'system',
          label: `Switched data source to ${mode.toUpperCase()}`,
          detail:
            mode === 'demo'
              ? 'Simulated readings enabled (labelled DEMO DATA)'
              : 'Hardware mode active — awaiting ESP32 REST ingestion',
        })
      } catch (err) {
        setError(err.message)
        setLoading(false)
      }
    },
    [appendActivity, fetchAll]
  )

  const triggerDemoBatch = useCallback(
    async (scenario = 'normal') => {
      try {
        const res = await api.triggerDemoTick(scenario)
        await fetchAll('demo')
        appendActivity({
          type: 'demo',
          label: `Demo batch simulated (${scenario})`,
          detail: res?.summary || 'Simulated vibration batch processed',
          data_source: 'demo',
        })
        return res
      } catch (err) {
        setError(err.message)
        throw err
      }
    },
    [appendActivity, fetchAll]
  )

  const clearDemo = useCallback(async () => {
    try {
      await api.clearDemoData()
      setLatestByDevice({})
      await fetchAll(modeRef.current)
      appendActivity({
        type: 'system',
        label: 'Demo telemetry cleared',
        detail: 'Simulated readings and demo alerts removed',
      })
    } catch (err) {
      setError(err.message)
      throw err
    }
  }, [appendActivity, fetchAll])

  const acknowledgeAlert = useCallback(
    async (alertId, payload) => {
      const updated = await api.updateAlertStatus(alertId, payload)
      setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)))
      appendActivity({
        type: 'alert_update',
        label: `Alert #${alertId} marked ${updated.investigation_status}`,
        detail: updated.investigation_notes || 'Updated by operator',
      })
      return updated
    },
    [appendActivity]
  )

  const updateSystemSettings = useCallback(
    async (payload) => {
      const updated = await api.updateSettings(payload)
      setSettings(updated)
      await fetchAll(updated.data_source_mode)
      return updated
    },
    [fetchAll]
  )

  const registerNewSensor = useCallback(
    async (payload) => {
      const created = await api.registerSensor(payload)
      await fetchAll(modeRef.current)
      appendActivity({
        type: 'sensor',
        label: `Registered sensor ${created.device_id}`,
        detail: `Pipeline ${created.pipeline_id}`,
      })
      return created
    },
    [appendActivity, fetchAll]
  )

  // Derived overall system state
  const summary = useMemo(() => {
    const connectedCount = sensors.filter((s) => s.is_online).length
    const disconnectedCount = sensors.length - connectedCount
    const activeAlerts = alerts.filter(
      (a) => a.investigation_status !== 'Resolved after investigation'
    )
    const suspiciousAlerts = activeAlerts.filter(
      (a) => a.classification === 'SUSPICIOUS'
    )
    const uncertainAlerts = activeAlerts.filter(
      (a) => a.classification === 'UNCERTAIN'
    )

    let overallCondition = 'UNCERTAIN'
    if (sensors.length === 0 || readings.length === 0) {
      overallCondition = 'UNCERTAIN'
    } else if (
      suspiciousAlerts.length > 0 ||
      readings.slice(0, 5).some((r) => r.classification === 'SUSPICIOUS')
    ) {
      overallCondition = 'SUSPICIOUS'
    } else if (connectedCount === 0) {
      overallCondition = 'UNCERTAIN'
    } else if (
      readings[0]?.classification === 'NORMAL' &&
      uncertainAlerts.length === 0
    ) {
      overallCondition = 'NORMAL'
    }

    return {
      connectedCount,
      disconnectedCount,
      totalSensors: sensors.length,
      suspiciousCount: suspiciousAlerts.length,
      uncertainCount: uncertainAlerts.length,
      activeAlertCount: activeAlerts.length,
      latestReading: readings[0] || null,
      overallCondition,
    }
  }, [alerts, readings, sensors])

  const value = {
    health,
    settings,
    dataSourceMode,
    isDemoMode: dataSourceMode === 'demo',
    sensors,
    pipelines,
    readings,
    alerts,
    latestByDevice,
    selectedDeviceId,
    setSelectedDeviceId,
    activityLog,
    summary,
    loading,
    error,
    lastSyncAt,
    wsStatus: ws.status,
    wsReconnectAttempt: ws.reconnectAttempt,
    wsLastMessageAt: ws.lastMessageAt,
    reconnectWs: ws.reconnect,
    refreshAll: fetchAll,
    switchDataSourceMode,
    triggerDemoBatch,
    clearDemo,
    acknowledgeAlert,
    updateSystemSettings,
    registerNewSensor,
  }

  return (
    <MonitoringContext.Provider value={value}>
      {children}
    </MonitoringContext.Provider>
  )
}

export function useMonitoring() {
  const ctx = useContext(MonitoringContext)
  if (!ctx) {
    throw new Error('useMonitoring must be used inside a MonitoringProvider')
  }
  return ctx
}
