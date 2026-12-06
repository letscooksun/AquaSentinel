import { AlertTriangle, FlaskConical, Radio, WifiOff, RefreshCw } from 'lucide-react'
import { useMonitoring } from '../context/MonitoringContext'

export function DataStateBanner() {
  const {
    isDemoMode,
    wsStatus,
    wsReconnectAttempt,
    reconnectWs,
    error,
    refreshAll,
  } = useMonitoring()

  return (
    <div className="space-y-2 mb-4">
      {isDemoMode ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/40 bg-sky-950/35 px-4 py-2.5 text-xs text-sky-200">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <span className="font-mono font-semibold uppercase tracking-wider text-sky-300 mr-2">
                DEMO DATA MODE
              </span>
              <span className="text-sky-200/90">
                Displaying simulated vibration streams for engineering evaluation. Simulated records are strictly isolated from ESP32 hardware telemetry.
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1e2d44] bg-[#0f1724] px-4 py-2 text-xs text-slate-300">
          <div className="flex items-center gap-2.5">
            <Radio className="h-4 w-4 text-cyan-400 shrink-0" />
            <div>
              <span className="font-mono font-semibold uppercase tracking-wider text-cyan-300 mr-2">
                HARDWARE TELEMETRY MODE
              </span>
              <span className="text-slate-400">
                Awaiting or processing real ESP32 HTTP REST payloads. Anomaly flags indicate unusual vibration patterns requiring independent validation — not confirmed leaks.
              </span>
            </div>
          </div>
        </div>
      )}

      {wsStatus !== 'connected' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-950/25 px-4 py-2 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              WebSocket stream is <span className="font-mono font-semibold">{wsStatus}</span>
              {wsReconnectAttempt > 0 ? ` (reconnect attempt #${wsReconnectAttempt})` : ''}.
              Real-time pushes paused until stream reconnects.
            </span>
          </div>
          <button
            type="button"
            onClick={reconnectWs}
            className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] text-amber-200 hover:bg-amber-500/20 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Reconnect
          </button>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Backend error: {error}</span>
          </div>
          <button
            type="button"
            onClick={() => refreshAll()}
            className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 font-mono text-[11px] text-rose-200 hover:bg-rose-500/20 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            Retry
          </button>
        </div>
      )}
    </div>
  )
}
